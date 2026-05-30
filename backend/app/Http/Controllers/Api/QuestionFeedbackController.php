<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\QuestionFeedback;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class QuestionFeedbackController extends Controller
{
    /**
     * Store question feedback from student
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'question_id' => 'required|integer',
            'exam_attempt_id' => 'nullable|integer',
            'feedback_type' => 'required|string|in:wrong_answer,unclear,typo,difficult,easy,other',
            'comment' => 'nullable|string|max:500',
        ]);

        try {
            $student = Auth::guard('sanctum')->user();

            if (!$student) {
                return response()->json(['message' => 'Unauthorized'], 401);
            }

            // Store the feedback in the database
            $feedback = QuestionFeedback::create([
                'question_id' => $validated['question_id'],
                'student_id' => $student->id,
                'exam_attempt_id' => $validated['exam_attempt_id'] ?? null,
                'feedback_type' => $validated['feedback_type'],
                'comment' => $validated['comment'] ?? null,
            ]);

            return response()->json([
                'message' => 'Feedback submitted successfully',
                'data' => [
                    'id' => $feedback->id,
                    'question_id' => $feedback->question_id,
                    'exam_attempt_id' => $feedback->exam_attempt_id,
                    'feedback_type' => $feedback->feedback_type,
                    'comment' => $feedback->comment,
                    'student_id' => $feedback->student_id,
                ]
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Failed to submit feedback',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}
