<?php

namespace App\Http\Controllers;

use App\Models\CategoryRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

class CategoryRequestController extends Controller
{
    private function seller(Request $request): ?User
    {
        $token = $request->bearerToken();

        return $token ? User::where('token', $token)->first() : null;
    }

    private function authorizationError(?User $user): ?JsonResponse
    {
        if (!$user) {
            return response()->json(['msg' => 'Missing or invalid token.'], 401);
        }

        if (!$user->is_active || $user->role !== 'seller') {
            return response()->json(['msg' => 'Active seller access required.'], 403);
        }

        return null;
    }

    private function formatRequest(CategoryRequest $categoryRequest): array
    {
        return [
            'category_request_id' => $categoryRequest->category_request_id,
            'proposed_name' => $categoryRequest->proposed_name,
            'description' => $categoryRequest->description,
            'status' => $categoryRequest->status,
            'created_at' => $categoryRequest->created_at?->toISOString(),
            'updated_at' => $categoryRequest->updated_at?->toISOString(),
        ];
    }

    public function store(Request $request): JsonResponse
    {
        $seller = $this->seller($request);
        if ($error = $this->authorizationError($seller)) {
            return $error;
        }

        // Reject unexpected fields, including ownership and review metadata, even if null.
        $unexpected = array_diff(array_keys($request->all()), ['name', 'description']);
        if ($unexpected) {
            throw ValidationException::withMessages([
                'fields' => ['Only name and description may be submitted.'],
            ]);
        }

        $input = $request->all();
        if (isset($input['name']) && is_string($input['name'])) {
            $normalized = preg_replace('/\s+/u', ' ', $input['name']);
            $input['name'] = $normalized === null ? null : trim($normalized);
        }

        $validated = Validator::make($input, [
            'name' => 'required|string|max:120',
            'description' => 'nullable|string|max:1000',
        ])->validate();

        $categoryRequest = new CategoryRequest();
        $categoryRequest->proposed_name = $validated['name'];
        $categoryRequest->description = $validated['description'] ?? null;
        $categoryRequest->seller_id = $seller->user_id;
        $categoryRequest->status = 'pending';
        $categoryRequest->save();

        return response()->json(['data' => $this->formatRequest($categoryRequest)], 201);
    }

    public function mine(Request $request): JsonResponse
    {
        $seller = $this->seller($request);
        if ($error = $this->authorizationError($seller)) {
            return $error;
        }

        $requests = CategoryRequest::where('seller_id', $seller->user_id)
            ->orderByDesc('created_at')
            ->orderByDesc('category_request_id')
            ->paginate(15);
        $requests->through(fn (CategoryRequest $item) => $this->formatRequest($item));

        return response()->json($requests);
    }
}
