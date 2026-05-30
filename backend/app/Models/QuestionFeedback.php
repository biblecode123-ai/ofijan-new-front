<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class QuestionFeedback extends Model
{
    use HasFactory;

    protected $fillable = [
        'question_id',
        'student_id',
        'exam_attempt_id',
        'feedback_type',
        'comment',
    ];

    /**
     * Get the question that owns the feedback.
     */
    public function question()
    {
        return $this->belongsTo(Question::class);
    }

    /**
     * Get the student that owns the feedback.
     */
    public function student()
    {
        return $this->belongsTo(Student::class);
    }

    /**
     * Get the exam attempt that owns the feedback.
     */
    public function examAttempt()
    {
        return $this->belongsTo(ExamAttempt::class);
    }
}
