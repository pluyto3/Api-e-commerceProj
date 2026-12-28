<?php

namespace Tests\Feature;

use App\Models\CategoryRequest;
use App\Models\User;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Bootstrap\RegisterProviders;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use PHPUnit\Framework\Attributes\DataProvider;
use RuntimeException;
use Tests\TestCase;

class CategoryRequestTest extends TestCase
{
    private User $seller;
    private User $otherSeller;

    public function createApplication(): Application
    {
        $app = require __DIR__.'/../../bootstrap/app.php';
        if ($app->configurationIsCached()) {
            throw new RuntimeException('CAT-REQ-001 tests require uncached configuration.');
        }

        // These guards do not establish isolation: independent verification and
        // separate owner authorization are required before any database test.
        $app->beforeBootstrapping(RegisterProviders::class, function (Application $app) {
            $config = $app['config'];
            $connection = $config->get('database.connections.mysql', []);
            $database = env('CATREQ001_TEST_DATABASE');
            if (
                realpath($app->basePath()) !== realpath(__DIR__.'/../..')
                || !$app->environment('testing')
                || $config->get('database.default') !== 'mysql'
                || !is_string($database)
                || !preg_match('/\Ahanzgo_catreq001_test_[a-z0-9_]+\z/', $database)
                || ($connection['driver'] ?? null) !== 'mysql'
                || ($connection['database'] ?? null) !== $database
                || !in_array($connection['host'] ?? null, ['127.0.0.1', '::1'], true)
                || !str_starts_with($connection['username'] ?? '', 'hanzgo_catreq001_test')
                || !empty($connection['url']) || !empty(env('DATABASE_URL'))
                || !empty($connection['unix_socket']) || !empty($connection['read'])
                || !empty($connection['write']) || !empty($connection['prefix'])
                || $config->get('cache.default') !== 'array'
                || $config->get('session.driver') !== 'array'
                || $config->get('mail.default') !== 'array'
                || $config->get('queue.default') !== 'sync'
            ) {
                throw new RuntimeException('CAT-REQ-001 requires a separately authorized, isolated local test database.');
            }
        });

        $app->make(Kernel::class)->bootstrap();
        return $app;
    }

    protected function setUp(): void
    {
        parent::setUp();
        $database = DB::connection();
        $this->assertSame(env('CATREQ001_TEST_DATABASE'), $database->getConfig('database'));
        $this->assertSame(env('CATREQ001_TEST_DATABASE'), $database->selectOne('SELECT DATABASE() AS database_name')->database_name);
        foreach (['users', 'categories', 'products', 'category_requests'] as $table) {
            $metadata = $database->selectOne(
                'SELECT ENGINE AS table_engine FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?',
                [env('CATREQ001_TEST_DATABASE'), $table]
            );
            $this->assertSame('InnoDB', $metadata->table_engine ?? null);
            $this->assertFalse($database->table($table)->exists(), "{$table} must be empty.");
        }

        // No migrations or seeders: the separately approved schema must already exist.
        $database->beginTransaction();
        $this->beforeApplicationDestroyed(function () use ($database) {
            $database->rollBack();
            $database->disconnect();
        });
        $this->seller = $this->user('seller');
        $this->otherSeller = $this->user('seller');
    }

    public function test_submission_saves_normalized_name_and_server_owned_pending_request_without_catalog_changes(): void
    {
        $response = $this->withToken($this->seller->token)->postJson('/api/category-requests', [
            'name' => "  Synthetic\t  Category  ", 'description' => 'Synthetic explanation',
        ]);
        $response->assertCreated()->assertJsonPath('data.proposed_name', 'Synthetic Category')
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonStructure(['data' => ['category_request_id', 'description', 'created_at', 'updated_at']])
            ->assertJsonMissingPath('data.seller_id');
        $this->assertDatabaseHas('category_requests', [
            'category_request_id' => $response->json('data.category_request_id'),
            'seller_id' => $this->seller->user_id, 'status' => 'pending',
            'proposed_name' => 'Synthetic Category', 'description' => 'Synthetic explanation',
        ]);
        $this->assertSame(0, DB::table('categories')->count());
        $this->assertSame(0, DB::table('products')->count());
    }

    #[DataProvider('forbiddenFields')]
    public function test_client_cannot_submit_server_controlled_fields(string $field, mixed $value): void
    {
        $this->withToken($this->seller->token)->postJson('/api/category-requests', [
            'name' => 'Synthetic', $field => $value,
        ])->assertUnprocessable()->assertJsonValidationErrors(['fields']);
        $this->assertSame(0, DB::table('category_requests')->count());
    }

    public static function forbiddenFields(): array
    {
        return [
            ['seller_id', 999], ['user_id', 999], ['status', 'approved'],
            ['approved_by', 999], ['reviewed_by', 999], ['category_id', 999],
            ['approval_reason', null],
        ];
    }

    #[DataProvider('invalidPayloads')]
    public function test_invalid_input_is_rejected(array $payload, string $field): void
    {
        $this->withToken($this->seller->token)->postJson('/api/category-requests', $payload)
            ->assertUnprocessable()->assertJsonValidationErrors([$field]);
        $this->assertSame(0, DB::table('category_requests')->count());
    }

    public static function invalidPayloads(): array
    {
        return [
            [[], 'name'], [['name' => " \t\n "], 'name'],
            [['name' => ['invalid']], 'name'], [['name' => str_repeat('a', 121)], 'name'],
            [['name' => 'Valid', 'description' => str_repeat('a', 1001)], 'description'],
            [['name' => 'Valid', 'description' => ['invalid']], 'description'],
        ];
    }

    #[DataProvider('deniedAccounts')]
    public function test_both_endpoints_enforce_seller_authentication(string $account, int $status): void
    {
        if ($account === 'invalid') {
            $this->withToken('synthetic-invalid-token');
        } elseif ($account !== 'anonymous') {
            $user = $this->user($account === 'inactive' ? 'seller' : $account, $account !== 'inactive');
            $this->withToken($user->token);
        }
        $this->postJson('/api/category-requests', ['name' => 'Synthetic'])->assertStatus($status);
        $this->getJson('/api/category-requests/mine')->assertStatus($status);
        $this->assertSame(0, DB::table('category_requests')->count());
    }

    public static function deniedAccounts(): array
    {
        return [['anonymous', 401], ['invalid', 401], ['inactive', 403], ['user', 403], ['admin', 403]];
    }

    public function test_history_is_scoped_paginated_and_ordered_with_a_stable_tiebreaker(): void
    {
        $ids = [];
        for ($i = 0; $i < 17; $i++) {
            $item = new CategoryRequest(['proposed_name' => 'Same synthetic name']);
            $item->seller_id = $this->seller->user_id;
            $item->status = 'pending';
            $item->created_at = $i === 0 ? '2026-01-02 00:00:00' : '2026-01-01 00:00:00';
            $item->save();
            $ids[] = $item->category_request_id;
        }
        $foreign = new CategoryRequest(['proposed_name' => 'Foreign request']);
        $foreign->seller_id = $this->otherSeller->user_id;
        $foreign->status = 'pending';
        $foreign->save();

        $page1 = $this->withToken($this->seller->token)->getJson('/api/category-requests/mine?seller_id='.$this->otherSeller->user_id);
        $page2 = $this->withToken($this->seller->token)->getJson('/api/category-requests/mine?page=2');
        $page1->assertOk()->assertJsonPath('total', 17)->assertJsonPath('per_page', 15)->assertJsonCount(15, 'data');
        $page2->assertOk()->assertJsonCount(2, 'data');
        $actual = array_merge(array_column($page1->json('data'), 'category_request_id'), array_column($page2->json('data'), 'category_request_id'));
        $this->assertSame(array_merge([$ids[0]], array_reverse(array_slice($ids, 1))), $actual);
        $this->assertNotContains($foreign->category_request_id, $actual);
        $page1->assertJsonMissingPath('data.0.seller_id')->assertJsonMissingPath('data.0.token');
    }

    public function test_seller_still_cannot_create_categories_and_submission_allows_duplicate_names(): void
    {
        $this->withToken($this->seller->token)->postJson('/api/category', ['name' => 'Synthetic'])->assertForbidden();
        $this->withToken($this->seller->token)->postJson('/api/category-requests', ['name' => 'Synthetic'])->assertCreated();
        $this->withToken($this->seller->token)->postJson('/api/category-requests', ['name' => 'Synthetic'])->assertCreated();
        $this->withToken($this->otherSeller->token)->postJson('/api/category-requests', ['name' => 'Synthetic'])->assertCreated();
        $this->assertSame(3, DB::table('category_requests')->count());
        $this->assertSame(0, DB::table('categories')->count());
    }

    public function test_maximum_lengths_are_accepted(): void
    {
        $this->withToken($this->seller->token)->postJson('/api/category-requests', [
            'name' => str_repeat('n', 120), 'description' => str_repeat('d', 1000),
        ])->assertCreated();
    }

    public function test_submission_rate_limit_rejects_sixth_request(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->withToken($this->seller->token)->postJson('/api/category-requests', ['name' => 'Synthetic'])->assertCreated();
        }
        $this->withToken($this->seller->token)->postJson('/api/category-requests', ['name' => 'Synthetic'])->assertStatus(429);
        $this->assertSame(5, DB::table('category_requests')->count());
    }

    private function user(string $role, bool $active = true): User
    {
        $suffix = Str::lower(Str::random(12));
        return User::create([
            'username' => 'catreq_'.$suffix, 'email' => $suffix.'@example.invalid',
            'password' => 'synthetic-test-password', 'fullname' => 'Synthetic user',
            'phone_number' => 'synthetic-'.$suffix, 'role' => $role,
            'token' => Str::random(60), 'is_active' => $active,
        ]);
    }
}
