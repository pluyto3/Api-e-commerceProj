<?php

namespace Tests\Unit;

use App\Models\CategoryRequest;
use Illuminate\Database\Connection;
use Illuminate\Database\ConnectionResolver;
use Illuminate\Database\Eloquent\Model;
use PHPUnit\Framework\TestCase;

class CategoryRequestModelTest extends TestCase
{
    public function test_only_request_content_is_mass_assignable(): void
    {
        $request = new CategoryRequest([
            'proposed_name' => 'Synthetic',
            'description' => 'Explanation',
            'seller_id' => 123,
            'status' => 'approved',
            'category_request_id' => 456,
        ]);

        $this->assertSame(['proposed_name' => 'Synthetic', 'description' => 'Explanation'], $request->getAttributes());
        $this->assertSame('category_requests', $request->getTable());
        $this->assertSame('category_request_id', $request->getKeyName());
    }

    public function test_seller_relationship_uses_the_existing_user_key(): void
    {
        // A query builder needs a resolver; a null PDO cannot contact a database.
        $previousResolver = Model::getConnectionResolver();
        $resolver = new ConnectionResolver(['offline' => new Connection(null)]);
        $resolver->setDefaultConnection('offline');
        Model::setConnectionResolver($resolver);
        try {
            $relation = (new CategoryRequest())->seller();
            $this->assertSame('seller_id', $relation->getForeignKeyName());
            $this->assertSame('user_id', $relation->getOwnerKeyName());
        } finally {
            if ($previousResolver) {
                Model::setConnectionResolver($previousResolver);
            } else {
                Model::unsetConnectionResolver();
            }
        }
    }
}
