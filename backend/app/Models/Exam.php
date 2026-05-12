<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Exam extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'category_id',
        'topic',
        'totalQuestions',
        'duration',
        'hasGamingMode',
        'isPremium',
        'isActive',
        'startTime',
        'endTime'
    ];

    protected $casts = [
        'hasGamingMode' => 'boolean',
        'isPremium' => 'boolean',
        'isActive' => 'boolean',
        'startTime' => 'datetime',
        'endTime' => 'datetime'
    ];

    /**
     * Get the category that owns this exam
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(ExamCategory::class, 'category_id');
    }

    /**
     * Get the questions for this exam
     */
    public function questions(): HasMany
    {
        return $this->hasMany(Question::class, 'exam_id');
    }

    /**
     * Get the exam attempts for this exam
     */
    public function examAttempts(): HasMany
    {
        return $this->hasMany(ExamAttempt::class, 'exam_id');
    }

    /**
     * Get the count of questions in this exam
     */
    public function questionsCount(): int
    {
        return $this->questions()->count();
    }

    /**
     * Get the count of exam attempts for this exam
     */
    public function attemptsCount(): int
    {
        return $this->examAttempts()->count();
    }
}
