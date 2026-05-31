<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Plan;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class PlanController extends Controller
{
    /**
     * Get all plans
     */
    public function index(): JsonResponse
    {
        $plans = Plan::where('is_active', true)->get();
        return response()->json([
            'plans' => $plans
        ]);
    }

    /**
     * Get a specific plan by ID
     */
    public function show($id): JsonResponse
    {
        $plan = Plan::findOrFail($id);
        return response()->json([
            'plan' => $plan
        ]);
    }

    /**
     * Create a new plan (admin only)
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'price' => 'required|numeric|min:0',
            'duration_days' => 'required|integer|min:1',
            'description' => 'nullable|string',
            'is_active' => 'boolean',
        ]);

        $plan = Plan::create($validated);

        return response()->json([
            'plan' => $plan,
            'message' => 'Plan created successfully'
        ], 201);
    }

    /**
     * Update a plan (admin only)
     */
    public function update(Request $request, $id): JsonResponse
    {
        $plan = Plan::findOrFail($id);

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'price' => 'sometimes|required|numeric|min:0',
            'duration_days' => 'sometimes|required|integer|min:1',
            'description' => 'nullable|string',
            'is_active' => 'sometimes|boolean',
        ]);

        $plan->update($validated);

        return response()->json([
            'plan' => $plan,
            'message' => 'Plan updated successfully'
        ]);
    }

    /**
     * Delete a plan (admin only)
     */
    public function destroy($id): JsonResponse
    {
        $plan = Plan::findOrFail($id);
        $plan->delete();

        return response()->json([
            'message' => 'Plan deleted successfully'
        ]);
    }
}
