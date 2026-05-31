<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Admin\AnalyticsController;
use App\Http\Controllers\Api\QuestionFeedbackController;
use App\Http\Controllers\Api\PlanController;

// Public Plan Routes
Route::get('/plans', [PlanController::class, 'index']);
Route::get('/plans/{id}', [PlanController::class, 'show']);

// Admin Plan Routes
Route::middleware(['auth:sanctum', 'role:admin'])->prefix('admin')->group(function () {
    Route::post('/plans', [PlanController::class, 'store']);
    Route::put('/plans/{id}', [PlanController::class, 'update']);
    Route::delete('/plans/{id}', [PlanController::class, 'destroy']);

    // Admin Analytics Routes
    Route::get('/analytics/exam-categories', [AnalyticsController::class, 'getCategoryAnalytics']);
    Route::get('/analytics/exams', [AnalyticsController::class, 'getExamAnalytics']);
    Route::get('/analytics/dashboard/stats', [AnalyticsController::class, 'getGlobalStats']);
    Route::get('/analytics/detailed', [AnalyticsController::class, 'getDetailedAnalytics']);
});

// Student Question Feedback Route
Route::middleware(['auth:sanctum'])->post('/student/questions/feedback', [QuestionFeedbackController::class, 'store']);

// Public Testimonials Routes
Route::get('/testimonials/published', [TestimonialController::class, 'published']);

// Student Testimonial Submission
Route::middleware(['auth:sanctum'])->post('/testimonials', [TestimonialController::class, 'store']);
