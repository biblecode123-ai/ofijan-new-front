<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ExamCategory extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'description',
        'is_active'
    ];

    protected $casts = [
        'is_active' => 'boolean'
    ];

    /**
     * Get the exams for this category
     */
    public function exams(): HasMany
    {
        return $this->hasMany(Exam::class, 'category_id');
    }

    /**
     * Get the questions for this category (through exams)
     */
    public function questions(): HasMany
    {
        return $this->hasManyThrough(Question::class, Exam::class, 'exam_category_id');
    }

    /**
     * Get the exam attempts for this category (through exams)
     */
    public function examAttempts(): HasMany
    {
        return $this->hasManyThrough(ExamAttempt::class, Exam::class, 'exam_category_id');
    }

    /**
     * Get the count of exams in this category
     */
    public function examsCount(): int
    {
        return $this->exams()->count();
    }

    /**
     * Get the count of questions in this category (through exams)
     */
    public function questionsCount(): int
    {
        return $this->questions()->count();
    }

    /**
     * Get the count of exam attempts in this category (through exams)
     */
    public function attemptsCount(): int
    {
        return $this->examAttempts()->count();
    }
}
