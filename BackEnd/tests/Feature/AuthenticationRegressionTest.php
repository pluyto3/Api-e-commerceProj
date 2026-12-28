<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\AccountName;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Bootstrap\RegisterProviders;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use RuntimeException;
use Tests\TestCase;

class AuthenticationRegressionTest extends TestCase
{
    private User $user;

    public function createApplication(): Application
    {
        $app = require __DIR__.'/../../bootstrap/app.php';
        if ($app->configurationIsCached()) {
            throw new RuntimeException('Authentication tests require uncached configuration.');
        }
        // This guard is not proof of isolation or permission to run database tests.
        $app->beforeBootstrapping(RegisterProviders::class, function (Application $app) {
            $config = $app['config'];
            $connection = $config->get('database.connections.mysql', []);
            $database = env('AUTH001_TEST_DATABASE');
            if (!$app->environment('testing') || $config->get('database.default') !== 'mysql'
                || !is_string($database) || !preg_match('/\Ahanzgo_auth001_test_[a-z0-9_]+\z/', $database)
                || ($connection['driver'] ?? null) !== 'mysql' || ($connection['database'] ?? null) !== $database
                || !in_array($connection['host'] ?? null, ['127.0.0.1', '::1'], true)
                || !str_starts_with($connection['username'] ?? '', 'hanzgo_auth001_test')
                || !empty($connection['url']) || !empty(env('DATABASE_URL'))
                || !empty($connection['unix_socket']) || !empty($connection['read'])
                || !empty($connection['write']) || !empty($connection['prefix'])
                || $config->get('cache.default') !== 'array' || $config->get('session.driver') !== 'array'
                || $config->get('mail.default') !== 'array' || $config->get('queue.default') !== 'sync') {
                throw new RuntimeException('Authentication tests require a separately approved isolated local database.');
            }
        });
        $app->make(Kernel::class)->bootstrap();
        return $app;
    }

    protected function setUp(): void
    {
        parent::setUp();
        $database = DB::connection();
        $this->assertSame(env('AUTH001_TEST_DATABASE'), $database->selectOne('SELECT DATABASE() AS name')->name);
        foreach (['users', 'password_histories'] as $table) {
            $metadata = $database->selectOne(
                'SELECT ENGINE AS engine FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?',
                [env('AUTH001_TEST_DATABASE'), $table]
            );
            $this->assertSame('InnoDB', $metadata->engine ?? null);
            $this->assertFalse($database->table($table)->exists());
        }
        $database->beginTransaction();
        $this->beforeApplicationDestroyed(function () use ($database) {
            $database->rollBack();
            $database->disconnect();
        });
        $this->assertTrue($database->getSchemaBuilder()->hasColumns('users', AccountName::COMPONENTS));
        $this->user = User::create([
            'username' => 'synthetic_auth_user', 'email' => 'synthetic@example.test',
            'phone_number' => '000000001', 'fullname' => 'Synthetic Account', 'role' => 'user',
            'password' => Hash::make('synthetic-password-0'), 'token' => 'synthetic-auth-token',
            'email_verified_at' => now(), 'is_active' => true,
        ]);
    }

    private function profileFields(): array
    {
        return $this->user->only(['username', 'phone_number']);
    }

    private function registrationFields(): array
    {
        return [
            'username' => 'synthetic_named', 'email' => 'named@example.invalid',
            'phone_number' => '00000000991', 'role' => 'seller',
            'password' => 'synthetic-password-1', 'password_confirmation' => 'synthetic-password-1',
        ];
    }

    private function nameFields(): array
    {
        return ['first_name' => 'Ana María', 'middle_name' => '李', 'last_name' => "O'Neill de la Cruz"];
    }

    private function issueReset(?int $ageMinutes = 0): string
    {
        $token = Str::random(64);
        $this->user->reset_token = $token;
        $this->user->reset_token_created_at = $ageMinutes === null ? null : now()->subMinutes($ageMinutes);
        $this->user->save();
        return $token;
    }

    private function reset(string $token, string $password)
    {
        return $this->postJson('/api/reset-password/'.$token, [
            'password' => $password, 'password_confirmation' => $password,
        ]);
    }

    private function profile(string $current, string $next)
    {
        return $this->withToken('synthetic-auth-token')->putJson('/api/account/profile', [
            'username' => 'synthetic_auth_user', 'phone_number' => '000000001',
            'fullname' => 'Synthetic Account', 'current_password' => $current,
            'password' => $next, 'password_confirmation' => $next,
        ]);
    }

    public function test_reset_requires_a_recent_timestamp_and_consumes_the_token(): void
    {
        foreach ([null, 60, 61] as $age) {
            $this->reset($this->issueReset($age), 'synthetic-password-1')->assertStatus(400);
        }
        $token = $this->issueReset(59);
        $this->reset($token, 'synthetic-password-1')->assertOk();
        $this->reset($token, 'synthetic-password-2')->assertStatus(400);
        $this->assertNull($this->user->fresh()->reset_token_created_at);
    }

    public function test_forgot_generates_a_long_token_and_replaces_the_old_one(): void
    {
        $old = $this->issueReset();
        Mail::shouldReceive('html')->once()->andReturnNull();
        $this->postJson('/api/forgot-password', ['email' => 'synthetic@example.test'])->assertOk();
        $updated = $this->user->fresh();
        $this->assertSame(64, strlen($updated->reset_token));
        $this->assertNotSame($old, $updated->reset_token);
        $this->assertNotNull($updated->reset_token_created_at);
        $this->reset($old, 'synthetic-password-1')->assertStatus(400);
    }

    public function test_unverified_accounts_cannot_request_a_reset(): void
    {
        $this->user->email_verified_at = null;
        $this->user->save();
        Mail::shouldReceive('html')->never();
        $this->postJson('/api/forgot-password', ['email' => 'synthetic@example.test'])->assertStatus(403);
        $this->assertNull($this->user->fresh()->reset_token);
    }

    public function test_current_and_five_previous_passwords_are_shared_across_both_paths(): void
    {
        $this->profile('wrong-synthetic-password', 'synthetic-password-1')->assertStatus(422);
        $this->profile('synthetic-password-0', 'synthetic-password-0')->assertStatus(422);
        for ($i = 1; $i <= 6; $i++) {
            $this->profile('synthetic-password-'.($i - 1), 'synthetic-password-'.$i)->assertOk();
        }
        $token = $this->issueReset();
        for ($i = 1; $i <= 6; $i++) {
            $this->reset($token, 'synthetic-password-'.$i)->assertStatus(422);
        }
        $this->reset($token, 'synthetic-password-0')->assertOk();
        $this->profile('synthetic-password-0', 'synthetic-password-6')->assertStatus(422);
        $this->assertSame(5, DB::table('password_histories')->where('user_id', $this->user->user_id)->count());
    }

    public function test_validation_and_failed_profile_change_do_not_update_the_account(): void
    {
        $token = $this->issueReset();
        $this->postJson('/api/reset-password/'.$token, ['password' => 'short', 'password_confirmation' => 'short'])
            ->assertStatus(422)->assertJsonValidationErrors('password');
        $this->postJson('/api/reset-password/'.$token, ['password' => 'synthetic-password-1', 'password_confirmation' => 'different'])
            ->assertStatus(422)->assertJsonValidationErrors('password');
        $this->profile('wrong-synthetic-password', 'synthetic-password-1')->assertStatus(422);
        $this->assertTrue(Hash::check('synthetic-password-0', $this->user->fresh()->password));
        $this->assertSame(0, DB::table('password_histories')->count());
    }

    public function test_profile_validation_and_ordinary_edits(): void
    {
        $base = $this->profileFields() + ['first_name' => 'Updated', 'last_name' => 'Name'];
        $this->withToken('synthetic-auth-token')->putJson('/api/account/profile', $base + [
            'current_password' => 'synthetic-password-0', 'password' => 'short', 'password_confirmation' => 'short',
        ])->assertStatus(422)->assertJsonValidationErrors('password');
        $this->withToken('synthetic-auth-token')->putJson('/api/account/profile', $base + [
            'current_password' => 'synthetic-password-0', 'password' => 'synthetic-password-1', 'password_confirmation' => 'different',
        ])->assertStatus(422)->assertJsonValidationErrors('password');
        $this->withToken('synthetic-auth-token')->putJson('/api/account/profile', $base + [
            'current_password' => 'wrong-synthetic-password', 'password' => 'synthetic-password-1', 'password_confirmation' => 'synthetic-password-1',
        ])->assertStatus(422)->assertJsonValidationErrors('current_password');
        $this->assertSame('Synthetic Account', $this->user->fresh()->fullname);
        $this->withToken('synthetic-auth-token')->putJson('/api/account/profile', $base)->assertOk();
        $this->assertSame('Updated Name', $this->user->fresh()->fullname);
    }

    public function test_structured_registration_persists_compounds_and_returns_only_combined_name(): void
    {
        Mail::shouldReceive('html')->once()->andReturnNull();
        $names = $this->nameFields();
        $fullname = implode(' ', $names);
        $response = $this->postJson('/api/register', $this->registrationFields() + [
            'first_name' => '  Ana María ', 'middle_name' => ' 李 ', 'last_name' => " O'Neill de la Cruz ",
        ])->assertCreated()->assertJsonPath('user.fullname', $fullname)
            ->assertJsonPath('verification_email_sent', true);
        foreach (AccountName::COMPONENTS as $key) {
            $response->assertJsonMissingPath('user.'.$key);
        }
        $this->assertDatabaseHas('users', $names + [
            'username' => 'synthetic_named', 'fullname' => $fullname, 'email_verified_at' => null,
        ]);
    }

    public function test_structured_registration_validates_both_required_fields_and_unicode_length(): void
    {
        Mail::shouldReceive('html')->once()->andReturnNull();
        $base = $this->registrationFields();
        $this->postJson('/api/register', $base + ['first_name' => ' ', 'last_name' => null])
            ->assertStatus(422)->assertJsonValidationErrors(['first_name', 'last_name']);
        $this->postJson('/api/register', $base + ['last_name' => 'X', 'fullname' => 'Legacy'])
            ->assertStatus(422)->assertJsonValidationErrors('first_name');
        $this->postJson('/api/register', $base + $this->nameFields() + ['fullname' => 'Wrong'])
            ->assertStatus(422)->assertJsonValidationErrors('fullname');
        $first = str_repeat('𐐀', 253);
        $this->postJson('/api/register', $base + ['first_name' => $first.'李', 'last_name' => 'X'])
            ->assertStatus(422)->assertJsonValidationErrors('fullname');
        $this->assertDatabaseMissing('users', ['username' => 'synthetic_named']);
        $this->postJson('/api/register', $base + ['first_name' => $first, 'last_name' => 'X'])
            ->assertCreated()->assertJsonPath('user.fullname', $first.' X');
        $this->assertDatabaseHas('users', ['username' => 'synthetic_named', 'middle_name' => null]);
    }

    public function test_legacy_name_is_untouched_until_confirmation_and_components_round_trip(): void
    {
        $legacy = "  Ana María  李 O'Neill de la Cruz  ";
        $this->user->update(['fullname' => $legacy]);
        $this->withToken($this->user->token);
        $path = '/api/account/profile';
        $base = $this->profileFields();
        foreach ([[], ['fullname' => trim($legacy)], ['editFullname' => $legacy]] as $input) {
            $this->putJson($path, $base + $input)->assertOk()->assertJsonPath('user.fullname', $legacy);
            $this->assertSame($legacy, $this->user->fresh()->fullname);
            $this->assertNull($this->user->fresh()->first_name);
        }
        $names = $this->nameFields();
        $this->putJson($path, $base + $names)->assertOk()
            ->assertJsonPath('user.fullname', implode(' ', $names))->assertJson(['user' => $names]);
        $this->getJson('/api/getAccount_username/'.$this->user->username)->assertOk()->assertJson($names);
        $this->assertSame($names, $this->user->fresh()->only(AccountName::COMPONENTS));

        $this->putJson($path, $base + ['first_name' => 'Ana', 'last_name' => 'Cruz'])
            ->assertOk()->assertJsonPath('user.fullname', 'Ana 李 Cruz');
        $this->assertSame('李', $this->user->fresh()->middle_name);
        foreach (['', null] as $clear) {
            $this->putJson($path, $base + $names)->assertOk();
            $this->putJson($path, $base + ['first_name' => 'Ana', 'middle_name' => $clear, 'last_name' => 'Cruz'])
                ->assertOk()->assertJsonPath('user.fullname', 'Ana Cruz');
            $this->assertNull($this->user->fresh()->middle_name);
        }
    }

    public function test_single_word_legacy_name_allows_password_change_without_confirmation(): void
    {
        $this->user->update(['fullname' => ' Mononym ']);
        $this->withToken($this->user->token)->putJson('/api/account/profile', $this->profileFields() + [
            'current_password' => 'synthetic-password-0',
            'password' => 'synthetic-password-1', 'password_confirmation' => 'synthetic-password-1',
        ])->assertOk();
        $saved = $this->user->fresh();
        $this->assertSame(' Mononym ', $saved->fullname);
        $this->assertNull($saved->first_name);
        $this->assertTrue(Hash::check('synthetic-password-1', $saved->password));
        $this->assertSame(1, DB::table('password_histories')->count());
    }

    public function test_rejected_password_history_cannot_commit_an_accompanying_name_edit(): void
    {
        $this->profile('synthetic-password-0', 'synthetic-password-1')->assertOk();
        $before = $this->user->fresh()->getAttributes();
        $history = DB::table('password_histories')->pluck('password_hash', 'id')->all();
        $this->assertCount(1, $history);
        $this->withToken($this->user->token)->putJson('/api/account/profile',
            $this->profileFields() + $this->nameFields() + [
                'current_password' => 'synthetic-password-1',
                'password' => 'synthetic-password-0', 'password_confirmation' => 'synthetic-password-0',
            ])->assertStatus(422)->assertJsonValidationErrors('password');
        $this->assertSame($before, $this->user->fresh()->getAttributes());
        $this->assertSame($history, DB::table('password_histories')->pluck('password_hash', 'id')->all());
    }

    public function test_invalid_or_stale_names_cannot_change_any_profile_or_password_history(): void
    {
        $this->withToken($this->user->token);
        $path = '/api/account/profile';
        $original = $this->user->fullname;
        $this->putJson($path, $this->profileFields() + ['fullname' => 'Changed Only'])
            ->assertStatus(422)->assertJsonValidationErrors('fullname');
        $this->putJson($path, $this->profileFields() + $this->nameFields())->assertOk();
        $current = $this->user->fresh();
        $this->putJson($path, $this->profileFields() + ['fullname' => $current->fullname])->assertOk();
        $before = $this->user->fresh()->getAttributes();
        foreach ([
            [['first_name' => 'Only'], 'last_name'],
            [['middle_name' => null], 'first_name'],
            [['middle_name' => []] + $this->nameFields(), 'middle_name'],
            [['fullname' => $original], 'fullname'],
            [['editFullname' => $original], 'editFullname'],
            [['fullname' => $original] + $this->nameFields(), 'fullname'],
            [['first_name' => str_repeat('李', 253), 'last_name' => 'X'], 'fullname'],
        ] as [$invalid, $field]) {
            $this->putJson($path, $invalid + [
                'username' => 'synthetic_changed', 'phone_number' => $this->user->phone_number,
                'current_password' => 'synthetic-password-0',
                'password' => 'synthetic-password-1', 'password_confirmation' => 'synthetic-password-1',
            ])->assertStatus(422)->assertJsonValidationErrors($field);
            $this->assertSame($before, $this->user->fresh()->getAttributes());
            $this->assertSame(0, DB::table('password_histories')->count());
        }
    }

    public function test_admin_creation_editing_and_component_disclosure_are_scoped(): void
    {
        $this->withToken($this->user->token);
        $create = '/api/admin/create-account';
        $input = $this->registrationFields() + $this->nameFields();
        $this->postJson($create, $input)->assertForbidden();
        $this->putJson('/api/updateAccount/'.$this->user->user_id, $this->nameFields())->assertForbidden();
        $this->user->update(['role' => 'admin']);
        $this->postJson($create, $input)->assertCreated()->assertJsonPath('user.fullname', implode(' ', $this->nameFields()));
        $seller = User::where('username', $input['username'])->firstOrFail();
        $this->assertNotNull($seller->email_verified_at);
        $this->assertSame($this->nameFields(), $seller->only(AccountName::COMPONENTS));
        $id = $seller->getKey();
        $this->getJson('/api/getAccount_id/'.$id)->assertOk()->assertJson($this->nameFields());
        $lookup = $this->getJson('/api/getAccount_username/'.$seller->username)->assertOk()
            ->assertJsonPath('fullname', $seller->fullname);
        $summary = $this->getJson('/api/accountsSummary')->assertOk()
            ->assertJsonPath('sellers.0.fullname', $seller->fullname);
        foreach (AccountName::COMPONENTS as $key) {
            $this->assertArrayNotHasKey($key, $seller->toArray());
            $lookup->assertJsonMissingPath($key);
            $summary->assertJsonMissingPath('sellers.0.'.$key);
        }
        $path = '/api/updateAccount/'.$id;
        $this->putJson($path, ['editFullname' => $seller->fullname])->assertOk();
        $this->putJson($path, ['editRole' => 'seller'])->assertOk();
        $this->assertSame($this->nameFields(), $seller->fresh()->only(AccountName::COMPONENTS));
        $this->putJson($path, ['first_name' => 'New', 'last_name' => 'Family'])
            ->assertOk()->assertJsonPath('user.fullname', 'New 李 Family');
        $this->putJson($path, ['editFullname' => $seller->fullname, 'editRole' => 'admin'])
            ->assertStatus(422)->assertJsonValidationErrors('editFullname');
        $this->putJson($path, ['first_name' => 'Only', 'editRole' => 'admin'])
            ->assertStatus(422)->assertJsonValidationErrors('last_name');
        $this->assertSame('seller', $seller->fresh()->role);
        $this->assertSame('New 李 Family', $seller->fresh()->fullname);
        $this->withHeader('Accept', 'application/json')->post($path, [
            '_method' => 'PUT', 'first_name' => 'New', 'middle_name' => '', 'last_name' => 'Family',
        ])->assertOk()->assertJsonPath('user.fullname', 'New Family');
        $this->assertNull($seller->fresh()->middle_name);
    }

    public function test_legacy_admin_creation_and_confirmation_keep_seller_lookup_compatible(): void
    {
        $this->user->update(['role' => 'admin']);
        $this->withToken($this->user->token)
            ->postJson('/api/admin/create-account', $this->registrationFields() + ['fullname' => 'Ana Cruz'])
            ->assertCreated()->assertJsonPath('user.fullname', 'Ana Cruz');
        $seller = User::where('username', 'synthetic_named')->firstOrFail();
        $this->assertNull($seller->first_name);
        $this->putJson('/api/updateAccount/'.$seller->getKey(), [
            'first_name' => 'Ana', 'last_name' => 'Cruz', 'editFullname' => 'Ana Cruz',
        ])->assertOk()->assertJsonPath('user.first_name', 'Ana')->assertJsonPath('user.last_name', 'Cruz');
        $this->user->update(['role' => 'user']);
        $this->getJson('/api/getAccount_username/'.$seller->username)->assertOk()
            ->assertJsonPath('fullname', 'Ana Cruz')->assertJsonMissingPath('first_name')
            ->assertJsonMissingPath('middle_name')->assertJsonMissingPath('last_name');
        $this->getJson('/api/getAccount_id/'.$seller->getKey())->assertStatus(400);
        $this->withToken('invalid-synthetic-session')->putJson('/api/account/profile',
            $this->profileFields() + $this->nameFields())->assertUnauthorized();
        $this->assertSame('Synthetic Account', $this->user->fresh()->fullname);
    }

    public function test_reset_mail_failure_clears_only_its_own_token(): void
    {
        Mail::shouldReceive('html')->once()->andThrow(new RuntimeException('simulated mail failure'));
        $this->postJson('/api/forgot-password', ['email' => 'synthetic@example.test'])->assertStatus(503);
        $this->assertNull($this->user->fresh()->reset_token);
        $this->assertNull($this->user->fresh()->reset_token_created_at);
    }

    public function test_reset_mail_failure_preserves_a_superseding_token(): void
    {
        $newer = Str::random(64);
        Mail::shouldReceive('html')->once()->andReturnUsing(function () use ($newer) {
            DB::table('users')->where('user_id', $this->user->user_id)->update([
                'reset_token' => $newer, 'reset_token_created_at' => now(),
            ]);
            throw new RuntimeException('simulated mail failure');
        });
        $this->postJson('/api/forgot-password', ['email' => 'synthetic@example.test'])->assertStatus(503);
        $this->assertSame($newer, $this->user->fresh()->reset_token);
    }

    public function test_registration_failure_reports_account_created_and_mail_failure(): void
    {
        Mail::shouldReceive('html')->once()->andThrow(new RuntimeException('simulated mail failure'));
        $this->postJson('/api/register', [
            'username' => 'synthetic_new', 'email' => 'new@example.test', 'phone_number' => '000000002',
            'fullname' => 'Synthetic New', 'role' => 'user', 'password' => 'synthetic-password-1',
            'password_confirmation' => 'synthetic-password-1',
        ])->assertCreated()->assertJsonPath('verification_email_sent', false);
        $this->assertDatabaseHas('users', [
            'username' => 'synthetic_new', 'fullname' => 'Synthetic New',
            'first_name' => null, 'middle_name' => null, 'last_name' => null,
        ]);
    }
}
