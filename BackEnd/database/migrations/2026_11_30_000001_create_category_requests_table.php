<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('category_requests', function (Blueprint $table) {
            $table->id('category_request_id');
            // Retention policy is provisional and needs owner review before execution.
            $table->foreignId('seller_id')->nullable()->constrained('users', 'user_id')->nullOnDelete();
            $table->string('proposed_name', 120);
            $table->text('description')->nullable();
            $table->string('status', 20)->default('pending');
            $table->timestamps();
            $table->index(['seller_id', 'created_at', 'category_request_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('category_requests');
    }
};
