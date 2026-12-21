<?php

namespace Tests\Feature;

use App\Models\User;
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
        $this->user = User::create([
            'username' => 'synthetic_auth_user', 'email' => 'synthetic@example.test',
            'phone_number' => '000000001', 'fullname' => 'Synthetic Account', 'role' => 'user',
            'password' => Hash::make('synthetic-password-0'), 'token' => 'synthetic-auth-token',
            'email_verified_at' => now(), 'is_active' => true,
        ]);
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
        $base = ['username' => 'synthetic_auth_user', 'phone_number' => '000000001', 'fullname' => 'Updated Name'];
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
        $this->assertDatabaseHas('users', ['username' => 'synthetic_new']);
    }
}
