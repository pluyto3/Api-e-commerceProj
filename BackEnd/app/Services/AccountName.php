<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Http\JsonResponse;

final class AccountName
{
    public const COMPONENTS = ['first_name', 'middle_name', 'last_name'];

    /**
     * Return only the name columns to write. On update, pass the freshly locked user.
     * An empty result leaves even an irregular legacy fullname byte-for-byte intact.
     */
    public static function resolve(array $input, ?User $account = null): array
    {
        $combined = array_intersect_key($input, ['fullname' => true, 'editFullname' => true]);
        if (!array_intersect(self::COMPONENTS, array_keys($input))) {
            if ($account !== null) {
                self::checkCombined($combined, self::trim($account->fullname));
                return [];
            }

            // Older registration clients supply a single name. Never infer boundaries.
            if (array_key_exists('fullname', $combined)) {
                $fullname = is_string($combined['fullname']) ? self::trim($combined['fullname']) : '';
                if ($fullname === '' || !mb_check_encoding($fullname, 'UTF-8') || mb_strlen($fullname, 'UTF-8') > 255) {
                    self::reject(['fullname' => ['Enter a full name of up to 255 characters.']]);
                }
                self::checkCombined($combined, $fullname);
                return ['fullname' => $fullname, 'first_name' => null, 'middle_name' => null, 'last_name' => null];
            }
        }

        $errors = [];
        $parts = [];
        foreach (self::COMPONENTS as $key) {
            $value = $input[$key] ?? null;
            if ($key === 'middle_name' && !array_key_exists($key, $input)) {
                $value = $account?->middle_name;
            }
            $label = str_replace('_', ' ', $key);
            if ($value !== null && (!is_string($value) || !mb_check_encoding($value, 'UTF-8'))) {
                $errors[$key][] = "The {$label} must be text.";
                continue;
            }
            $value = self::trim($value ?? '');
            if ($key !== 'middle_name' && $value === '') {
                $errors[$key][] = "Please enter a {$label}.";
            }
            $parts[$key] = $value === '' ? null : $value;
        }
        if ($errors) {
            self::reject($errors);
        }

        $fullname = implode(' ', array_filter($parts, static fn ($part) => $part !== null));
        if (mb_strlen($fullname, 'UTF-8') > 255) {
            self::reject(['fullname' => ['Full name must not exceed 255 characters.']]);
        }
        self::checkCombined($combined, $fullname);
        return $parts + ['fullname' => $fullname];
    }

    private static function checkCombined(array $submitted, string $expected): void
    {
        foreach ($submitted as $key => $value) {
            // ConvertEmptyStringsToNull can turn an unchanged all-space legacy name into null.
            if ($value === null && $expected === '') {
                continue;
            }
            if (!is_string($value) || self::trim($value) !== $expected) {
                self::reject([$key => [
                    'Refresh the account and submit first_name and last_name separately, without a conflicting full name.',
                ]]);
            }
        }
    }

    private static function trim(string $value): string
    {
        // Match Laravel TrimStrings on both sides of a legacy comparison.
        return preg_replace('~^[\s\x{FEFF}\x{200B}]+|[\s\x{FEFF}\x{200B}]+$~u', '', $value) ?? trim($value);
    }

    private static function reject(array $errors): never
    {
        // Keep both JSON and multipart API requests on the same 422 contract.
        throw new HttpResponseException(new JsonResponse(['errors' => $errors], 422));
    }
}
