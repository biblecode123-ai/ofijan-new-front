<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Admin\AnalyticsController;
use App\Http\Controllers\Api\QuestionFeedbackController;

// Admin Analytics Routes
Route::middleware(['auth:sanctum', 'role:admin'])->prefix('admin')->group(function () {
    Route::get('/analytics/exam-categories', [AnalyticsController::class, 'getCategoryAnalytics']);
    Route::get('/analytics/exams', [AnalyticsController::class, 'getExamAnalytics']);
    Route::get('/analytics/dashboard/stats', [AnalyticsController::class, 'getGlobalStats']);
    Route::get('/analytics/detailed', [AnalyticsController::class, 'getDetailedAnalytics']);
});

// Student Question Feedback Route
Route::middleware(['auth:sanctum'])->post('/student/questions/feedback', [QuestionFeedbackController::class, 'store']);
