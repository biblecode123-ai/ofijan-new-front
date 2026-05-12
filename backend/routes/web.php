<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Admin\AnalyticsController;

// Admin Analytics Routes
Route::middleware(['auth:sanctum', 'role:admin'])->prefix('admin')->group(function () {
    Route::get('/analytics/exam-categories', [AnalyticsController::class, 'getCategoryAnalytics']);
    Route::get('/analytics/exams', [AnalyticsController::class, 'getExamAnalytics']);
    Route::get('/analytics/dashboard/stats', [AnalyticsController::class, 'getGlobalStats']);
    Route::get('/analytics/detailed', [AnalyticsController::class, 'getDetailedAnalytics']);
});
