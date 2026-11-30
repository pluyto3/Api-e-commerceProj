<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\CategoryRequestController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\BrandsController;
use App\Http\Controllers\LocationController;
use App\Http\Controllers\AddToCartController;
use App\Http\Controllers\CheckoutController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FcmTokenController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\SupportTicketController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "api" middleware group. Make something great!
|
*/

// Route::middleware('auth:sanctum')->get('/user', function (Request $request) {
//     return $request->user();
// });

// Authentication Routes
Route::controller(AuthController::class)->group(function () {
  Route::post('/register', 'register'); // Register a new user
  Route::post('/login', 'login'); // Login an existing user 
  Route::post('/logout', 'logout'); // Logout the authenticated user
  Route::get('/admins', 'getAdmins')->middleware('admin.token'); // Get all admins
  Route::get('/sellers', 'getSellers')->middleware('admin.token'); // Get all sellers
  Route::get('/users', 'getUsers')->middleware('admin.token'); // Get all users
  Route::get('/accountsSummary', 'accountsSummary')->middleware('admin.token'); // Get account tables and counts
  Route::get('/countedAccounts', 'countAccounts'); // Count all users
  Route::get('/countedAdmins', 'countAdmins'); // Count all admins
  Route::get('/countedSellers', 'countSellers'); // Count all sellers
  Route::get('/countedUsers', 'countUsers'); // Count all users
  Route::get('/countedCategories', 'countCategories'); // Count all categories
  Route::get('/countedBrands', 'countBrands'); // Count all brands
  Route::get('/countedCheckout', 'countCheckout'); // Count all checkout
  Route::get('/counts', 'counts'); // Get Counts
  Route::get('/getAccount_id/{id}', 'getAccount_id'); // Get a specific user by ID
  Route::put('/updateAccount/{id}', 'updateAccount'); // Update Account
  Route::delete('/deleteAccount/{id}', 'deleteAccount'); // Deleteing Accounts
  Route::get('/verify-email/{token}', 'verifyEmail'); // Verify Email
  Route::post('/forgot-password', 'forgotPassword'); // Forgot Password
  Route::post('/reset-password/{token}', 'resetPassword'); // Reset Password
  Route::get('/getAccount_username/{username}', 'getAccount_username'); // Get a specific user by username
  Route::put('/updateImageAccount/{id}', 'updateImageAccount'); // Update Account Image
  Route::post('/contact/send-email', 'sendContactEmail')->middleware('throttle:5,1'); // Send Contact Message
  Route::post('/resend-verification', 'resendVerificationEmail'); // Resend Verification Email
  Route::post('/admin/create-account', 'adminCreateAccount'); // Admin Create Account
  Route::put('/account/profile', 'updateOwnAccount'); // Update logged-in user's own profile
  Route::put('/account/{id}/deactivate', 'deactivateAccount'); // Deactivate Api
  Route::put('/account/{id}/reactivate', 'reactivateAccount'); // Reactivate Api
});

// Support Ticket Routes
Route::group(['prefix' => 'support-tickets'], function($router) {
    Route::controller(SupportTicketController::class)->group(function () {
        Route::get('/summary', 'summary')->middleware('admin.token'); // Dashboard counts
        Route::get('/', 'index')->middleware('admin.token'); // Get all support tickets for the Admin Support Inbox
        Route::post('/{id}/replies', 'reply')->middleware('admin.token'); // Reply to a specific support ticket by ID
        Route::get('/{id}', 'show')->middleware('admin.token'); // Get a specific support ticket by ID
        Route::put('/{id}', 'update')->middleware('admin.token'); // Update a specific support ticket by ID
    });
});

// Product Routes
Route::group(['prefix' => 'products'], function($router) {
    Route::controller(ProductController::class)->group(function () {
        Route::get('/', 'index'); // Get all products
        Route::post('/', 'createProduct'); // Create a new product
        Route::get('/{id}/related', 'getRelatedProducts');
        Route::get('/{id}', 'getProduct_id'); // Get a specific product
        Route::put('/{id}', 'updateProduct'); // Update a specific product
        Route::put('/{id}/approve', 'approveProduct')->middleware('admin.token'); // Approve a product (admin)
        Route::put('/{id}/reject', 'rejectProduct')->middleware('admin.token'); // Reject a product (admin)
        Route::delete('/{id}', 'deleteProduct'); // Delete a specific product
        Route::put('/{id}/stock', 'updateStock'); // Update product stock
        Route::put('/{id}/availability', 'updateAvailability'); // Deactivate a specific product
    });
});

// Seller Category Request Routes
Route::post('/category-requests', [CategoryRequestController::class, 'store'])
    ->middleware('throttle:category-request-submissions');
Route::get('/category-requests/mine', [CategoryRequestController::class, 'mine']);

// Category Routes
Route::group(['prefix' => 'category'], function($router) {
    Route::controller(CategoryController::class)->group(function () {
        Route::get('/', 'index'); // Get all categories
        Route::post('/', 'createCategory')->middleware('admin.token'); // Create a new category Only for Admin
        Route::get('/{id}', 'getCategory_id'); // Get a specific category by ID
        Route::delete('/{id}', 'deleteCategory')->middleware('admin.token'); // Delete a specific category by ID
        Route::put('/{id}', 'updateCategory')->middleware('admin.token'); // Update a specific category
        Route::post('/{id}', 'updateCategory')->middleware('admin.token'); // Update a specific category
        Route::put('/{id}/deactivate', 'deactivateCategory')->middleware('admin.token'); // Deactivate a specific category by ID
        Route::put('/{id}/reactivate', 'reactivateCategory')->middleware('admin.token'); // Reactivate a specific category by ID
    });
});

// Brands Routes
Route::group(['prefix' => 'brands'], function($router) {
    Route::controller(BrandsController::class)->group(function () {
        Route::get('/', 'index'); // Get all brands
        Route::post('/', 'createBrands'); // Create a new brand
        Route::put('/{id}/approve', 'approveBrand')->middleware('admin.token'); // Approve a brand (admin)
        Route::put('/{id}/reject', 'rejectBrand')->middleware('admin.token'); // Reject a brand (admin)
        Route::get('/{id}', 'getBrands_id'); // Get a specific brand by ID
        Route::put('/{id}', 'updateBrands'); // Update a specific brand by ID
        Route::post('/{id}', 'updateBrands'); // Update a specific brand by ID
        Route::delete('/{id}', 'deleteBrands'); // Delete a specific brand by ID
        Route::put('/{id}/deactivate', 'deactivateBrand'); // Authorized in controller
        Route::put('/{id}/reactivate', 'reactivateBrand'); // Authorized in controller
    });
});

// Location Routes
Route::group(['prefix' => 'location'], function($router) {
    Route::controller(LocationController::class)->group(function () {
       // Route::get('/', 'index');  Get all locations
        Route::put('/{id}/setDefaultAddress', 'setDefaultAddress'); // Set a location as default
        Route::get('/', 'getUserLocations'); // Get locations for a specific user
        Route::get('/{id}', 'getLocation_id'); // Get a specific location by ID
        Route::post('/', 'createLocation'); // Create a new location
        Route::put('/{id}', 'updateLocation'); // Update a specific location by ID
        Route::post('/{id}', 'updateLocation'); // Update a specific location by ID
        Route::delete('/{id}', 'deleteLocation'); // Delete a specific location by ID
    });
});

// Add to Cart Routes
Route::group(['prefix' => 'cart'], function($router) {
    Route::controller(AddToCartController::class)->group(function () {
        Route::post('/', 'addToCart'); // Add a product to the cart
        Route::get('/', 'getCart'); // Add a product to the cart
        Route::post('/{id}', 'updateCart'); // Update the cart
        Route::delete('/{id}', 'removeFromCart'); // Remove a product from the cart
    });
});

// Checkout Routes
Route::group(['prefix' => 'checkout'], function($router) {
    Route::controller(CheckoutController::class)->group(function () {
        Route::post('/', 'createCheckout'); // Create a new checkout
        Route::get('/orders', 'getUserOrders'); // Get user orders
        Route::get('/orders/{id}', 'getOrderDetails'); // Get order details by ID
        Route::put('/orders/{id}/status', 'updateStatus'); // Cancel an order by ID
        Route::put('/orders/{orderId}/items/{itemId}/cancel', 'cancelOrderItem'); // Cancel an order item by ID
        Route::put('/orders/{id}/cancel', 'cancelOrder'); // Count all orders
        Route::get('/all', 'getAllOrders'); // Get all orders (admin)
    });

    // Chart Dashboard Routes
    Route::group(['prefix' => 'dashboard'], function($router) {
        Route::controller(CheckoutController::class)->group(function () {
            Route::get('/orders/monthly', 'ordersMonthly'); // Get sales data for dashboard
            Route::get('/orders/status', 'ordersByStatus'); // Get order status counts for dashboard
        });
    });

});

// Seller Dashboard Routes
Route::group(['prefix' => 'seller'], function($router) {
    Route::controller(DashboardController::class)->group(function () {
        Route::get('/dashboard', 'sellerDashboard'); // Get seller dashboard data
    });
});

// FCM Token Routes
Route::controller(FcmTokenController::class)->group(function () {
    Route::post('/fcm-token', 'store');
    Route::delete('/fcm-token', 'destroy');
    Route::post('/test-push/{userId}', 'sendTestNotification');
});

// Notification Routes
Route::group(['prefix' => 'notifications'], function($router) {
    Route::controller(NotificationController::class)->group(function () {
        Route::get('/', 'index');
        Route::get('/unread-count', 'unreadCount');
        Route::post('/{id}/read', 'markAsRead');
        Route::post('/read-all', 'markAllAsRead');
    });
});
    
