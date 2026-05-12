<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Student extends Model
{
    use HasFactory;

    protected $fillable = [
        'fullName',
        'email',
        'password',
        'phone',
        'telegramUsername',
        'preferredCategories',
        'role',
        'isPremium',
        'avatar'
    ];

    protected $casts = [
        'isPremium' => 'boolean'
    ];

    /**
     * Get the exam attempts for this student
     */
    public function examAttempts(): HasMany
    {
        return $this->hasMany(ExamAttempt::class, 'student_id');
    }
}
