<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */

    protected $table = 'users';

    protected $fillable = [
        'username',
        'email',
        'phone_number',
        'password',
        'fullname',
        'first_name',
        'middle_name',
        'last_name',
        'role',
        'token',
        'image',
        'verification_token',
        'email_verified_at',
        'is_active',
    ];

    protected $primaryKey = 'user_id';

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var array<int, string>
     */
    protected $hidden = [
        'first_name',
        'middle_name',
        'last_name',
        'password',
        'token',
        'reset_token',
        'verification_token',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'email_verified_at' => 'datetime',
        'is_active' => 'boolean',
    ];

    public function cartItems()
    {
        return $this->hasMany(addToCart::class, 'user_id', 'user_id');
    }

    public function checkouts()
    {
        return $this->hasMany(Checkout::class, 'user_id', 'user_id');
    }

    public function locations()
    {
        return $this->hasMany(Location::class, 'user_id', 'user_id');
    }
}
