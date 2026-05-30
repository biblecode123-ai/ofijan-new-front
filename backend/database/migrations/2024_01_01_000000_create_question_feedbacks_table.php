<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('question_feedbacks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('question_id')->constrained()->onDelete('cascade');
            $table->foreignId('student_id')->constrained()->onDelete('cascade');
            $table->foreignId('exam_attempt_id')->nullable()->constrained()->onDelete('cascade');
            $table->enum('feedback_type', ['wrong_answer', 'unclear', 'typo', 'difficult', 'easy', 'other']);
            $table->text('comment')->nullable();
            $table->timestamps();
            
            $table->index(['question_id', 'student_id']);
            $table->index('feedback_type');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('question_feedbacks');
    }
};
