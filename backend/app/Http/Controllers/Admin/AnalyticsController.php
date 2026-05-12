<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ExamCategory;
use App\Models\Exam;
use App\Models\Question;
use App\Models\ExamAttempt;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class AnalyticsController extends Controller
{
    /**
     * Get exam category analytics with aggregated counts
     */
    public function getCategoryAnalytics(): JsonResponse
    {
        try {
            $categories = ExamCategory::withCount([
                'exams as exams_count',
                'questions as questions_count',
                'attempts as attempts_count'
            ])
            ->get()
            ->map(function ($category) {
                $examCount = $category->exams_count ?? 0;
                $questionCount = $category->questions_count ?? 0;
                $attemptCount = $category->attempts_count ?? 0;
                
                // Calculate average questions per exam
                $avgQuestionsPerExam = $examCount > 0 ? round($questionCount / $examCount, 2) : 0;
                
                // Calculate average attempts per exam
                $avgAttemptsPerExam = $examCount > 0 ? round($attemptCount / $examCount, 2) : 0;
                
                return [
                    'category_name' => $category->name,
                    'exams_count' => $examCount,
                    'questions_count' => $questionCount,
                    'attempts_count' => $attemptCount,
                    'avg_questions_per_exam' => $avgQuestionsPerExam,
                    'avg_attempts_per_exam' => $avgAttemptsPerExam,
                ];
            })
            ->values();

            return response()->json([
                'success' => true,
                'data' => $categories
            ]);
        } catch (\Exception $e) {
            Log::error('Error fetching category analytics: ' . $e->getMessage());
            
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch category analytics',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get individual exam analytics
     */
    public function getExamAnalytics(): JsonResponse
    {
        try {
            $exams = Exam::withCount(['questions as questions_count'])
                ->withCount(['attempts as attempts_count'])
                ->get()
                ->map(function ($exam) {
                    $questionCount = $exam->questions_count ?? 0;
                    $attemptCount = $exam->attempts_count ?? 0;
                    
                    // Calculate average attempts per question
                    $avgAttemptsPerQuestion = $questionCount > 0 ? round($attemptCount / $questionCount, 2) : 0;
                    
                    return [
                        'exam_id' => $exam->id,
                        'exam_title' => $exam->name,
                        'exam_category_id' => $exam->category_id,
                        'questions_count' => $questionCount,
                        'attempts_count' => $attemptCount,
                        'avg_attempts_per_question' => $avgAttemptsPerQuestion,
                        'created_at' => $exam->created_at->format('Y-m-d H:i:s'),
                    ];
                })
                ->values();

            return response()->json([
                'success' => true,
                'data' => $exams
            ]);
        } catch (\Exception $e) {
            Log::error('Error fetching exam analytics: ' . $e->getMessage());
            
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch exam analytics',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get global dashboard statistics
     */
    public function getGlobalStats(): JsonResponse
    {
        try {
            $totalCategories = ExamCategory::count();
            $totalExams = Exam::count();
            $totalQuestions = Question::count();
            $totalAttempts = ExamAttempt::count();
            
            // Calculate performance metrics
            $avgQuestionsPerExam = $totalExams > 0 ? round($totalQuestions / $totalExams, 2) : 0;
            $avgAttemptsPerExam = $totalExams > 0 ? round($totalAttempts / $totalExams, 2) : 0;
            
            // Get recent activity (last 30 days)
            $recentAttempts = ExamAttempt::where('created_at', '>=', now()->subDays(30))
                ->count();
            
            $stats = [
                'total_categories' => $totalCategories,
                'total_exams' => $totalExams,
                'total_questions' => $totalQuestions,
                'total_attempts' => $totalAttempts,
                'avg_questions_per_exam' => $avgQuestionsPerExam,
                'avg_attempts_per_exam' => $avgAttemptsPerExam,
                'recent_attempts_30_days' => $recentAttempts,
            ];
            
            return response()->json([
                'success' => true,
                'data' => $stats
            ]);
        } catch (\Exception $e) {
            Log::error('Error fetching global stats: ' . $e->getMessage());
            
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch global statistics',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get detailed analytics with performance metrics
     */
    public function getDetailedAnalytics(): JsonResponse
    {
        try {
            // Category performance
            $categoryPerformance = DB::table('exam_categories')
                ->select('exam_categories.name', 
                       DB::raw('COUNT(exams.id) as exams_count'),
                       DB::raw('COUNT(questions.id) as questions_count'),
                       DB::raw('COUNT(exam_attempts.id) as attempts_count'))
                ->leftJoin('exams', 'exam_categories.id', '=', 'exams.category_id')
                ->leftJoin('questions', 'exams.id', '=', 'questions.exam_id')
                ->leftJoin('exam_attempts', 'exams.id', '=', 'exam_attempts.exam_id')
                ->groupBy('exam_categories.id')
                ->orderBy('exams_count', 'desc')
                ->get()
                ->map(function ($row) {
                    return [
                        'category_name' => $row->name,
                        'exams_count' => (int)$row->exams_count,
                        'questions_count' => (int)$row->questions_count,
                        'attempts_count' => (int)$row->attempts_count,
                    ];
                });

            // Top performing exams
            $topExams = Exam::withCount(['attempts as attempts_count'])
                ->orderBy('attempts_count', 'desc')
                ->limit(10)
                ->get()
                ->map(function ($exam) {
                    return [
                        'exam_id' => $exam->id,
                        'exam_title' => $exam->name,
                        'attempts_count' => $exam->attempts_count ?? 0,
                        'completion_rate' => $this->calculateCompletionRate($exam->id),
                    ];
                });

            // Recent activity trends
            $dailyAttempts = ExamAttempt::select(
                    DB::raw('DATE(created_at) as date'),
                    DB::raw('COUNT(*) as count')
                )
                ->where('created_at', '>=', now()->subDays(30))
                ->groupBy('date')
                ->orderBy('date', 'desc')
                ->limit(30)
                ->get()
                ->map(function ($row) {
                    return [
                        'date' => $row->date,
                        'attempts' => (int)$row->count,
                    ];
                });

            return response()->json([
                'success' => true,
                'data' => [
                    'category_performance' => $categoryPerformance,
                    'top_exams' => $topExams,
                    'daily_attempts' => $dailyAttempts,
                ]
            ]);
        } catch (\Exception $e) {
            Log::error('Error fetching detailed analytics: ' . $e->getMessage());
            
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch detailed analytics',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Calculate completion rate for an exam
     */
    private function calculateCompletionRate(int $examId): float
    {
        $totalAttempts = ExamAttempt::where('exam_id', $examId)->count();
        $completedAttempts = ExamAttempt::where('exam_id', $examId)
            ->whereNotNull('completed_at')
            ->count();
            
        return $totalAttempts > 0 ? round(($completedAttempts / $totalAttempts) * 100, 2) : 0;
    }
}
