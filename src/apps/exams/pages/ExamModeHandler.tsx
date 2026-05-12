"use client";

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Clock, BookOpen, CheckCircle, XCircle, AlertCircle, Play, RotateCcw, Flag } from 'lucide-react';
import { StartAttemptRequest, StartAttemptResponse, ExamAttempt } from "@shared/lib/apiTypes";
import { apiClient } from "@shared/lib/apiClient";
import StudentLayout from '@shared/components/StudentLayout';
import Loader from '@shared/components/Loader';

interface Question {
  id: number;
  question_text: string;
  question_type: string;
  options?: Option[];
  correct_answer?: number | string;
  explanation?: string;
}

interface Option {
  id: number;
  option_text: string;
  is_correct: boolean;
}

interface Exam {
  id: number;
  name: string;
  category: string;
  topic: string;
  totalQuestions: number;
  duration: number;
  hasGamingMode: boolean;
  isPremium: boolean;
  description?: string;
}

interface ExamModeHandlerProps {
  examId: string;
  mode: string;
}

const ExamModeHandler: React.FC<ExamModeHandlerProps> = ({ examId, mode }) => {
  const router = useRouter();
  
  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Exam state
  const [examState, setExamState] = useState<'loading' | 'instructions' | 'active' | 'paused' | 'completed'>('loading');
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<{ [key: number]: number | string }>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [flagged, setFlagged] = useState<{ [key: number]: boolean }>({});
  const [showResults, setShowResults] = useState(false);
  const [attemptId, setAttemptId] = useState<string | null>(null);

  useEffect(() => {
    const fetchExamData = async () => {
      try {
        setLoading(true);
        
        // Fetch exam details
        const examRes = await apiClient.student.getExam(examId);
        if (!examRes.data) {
          setError(`Exam with ID ${examId} not found`);
          return;
        }
        
        const examData = examRes.data as Exam;
        setExam(examData);
        
        // Fetch questions for this exam
        const questionsRes = await apiClient.student.getExamQuestions(examId);
        if (questionsRes.data) {
          setQuestions(questionsRes.data as Question[]);
        }
        
        // Start exam attempt
        const attemptRes = await apiClient.student.startExamAttempt(examId, { mode: mode as 'study' | 'test' | 'gaming' });
        if ((attemptRes as any).success && (attemptRes as any).data) {
          setAttemptId(String((attemptRes as any).data));
        }
        
        setExamState('instructions');
        
      } catch (err) {
        console.error('Error fetching exam data:', err);
        setError('Failed to load exam data');
      } finally {
        setLoading(false);
      }
    };

    if (examId && mode) {
      fetchExamData();
    }
  }, [examId, mode]);

  // Timer logic for timed modes
  useEffect(() => {
    if (examState !== 'active' || !exam) return;
    
    const totalSeconds = exam.duration * 60; // Convert minutes to seconds
    setTimeLeft(totalSeconds);
    
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    
    return () => clearInterval(timer);
  }, [examState, exam]);

  const handleStartExam = () => {
    setExamState('active');
  };

  const handleAnswerSelect = (questionId: number, answer: number | string) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }));

    // For study mode, move to next question immediately
    if (mode === 'study') {
      setTimeout(() => {
        if (currentQuestionIndex < questions.length - 1) {
          setCurrentQuestionIndex(prev => prev + 1);
        }
      }, 2000); // Show feedback for 2 seconds
    }
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const handleFlagQuestion = () => {
    const questionId = questions[currentQuestionIndex]?.id;
    if (questionId) {
      setFlagged(prev => ({
        ...prev,
        [questionId]: !prev[questionId]
      }));
    }
  };

  const handleSubmitExam = async () => {
    if (!attemptId) return;
    
    try {
      setExamState('completed');
      
      // Submit answers
      const submitRes = await apiClient.student.submitAnswers(attemptId, answers);
      
      if (submitRes.success) {
        setShowResults(true);
      } else {
        setError('Failed to submit exam');
      }
    } catch (err) {
      console.error('Error submitting exam:', err);
      setError('Failed to submit exam');
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const calculateScore = () => {
    let correct = 0;
    questions.forEach(question => {
      const userAnswer = answers[question.id];
      const correctAnswer = question.correct_answer;
      
      if (userAnswer === correctAnswer) {
        correct++;
      }
    });
    
    return {
      correct,
      total: questions.length,
      percentage: Math.round((correct / questions.length) * 100)
    };
  };

  const renderInstructions = () => (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-xl shadow-sm p-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Exam Instructions</h2>
        
        <div className="space-y-4 text-gray-700 mb-8">
          <div>
            <strong>Mode:</strong> {mode === 'test' ? 'Test Mode' : mode === 'study' ? 'Study Mode' : mode === 'gaming' ? 'Gaming Mode' : 'Real Exam Mode'}
          </div>
          <div>
            <strong>Total Questions:</strong> {questions.length}
          </div>
          <div>
            <strong>Duration:</strong> {exam?.duration} minutes
          </div>
          {mode !== 'study' && (
            <div>
              <strong>Time Limit:</strong> Strict timing enforced
            </div>
          )}
          <div>
            <strong>Navigation:</strong> You can navigate between questions
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-8">
          <h3 className="font-semibold text-blue-900 mb-2">Mode Specific Instructions:</h3>
          {mode === 'test' && (
            <p className="text-blue-800">
              Complete all questions within the time limit. You'll see your results immediately after submission.
            </p>
          )}
          {mode === 'study' && (
            <p className="text-blue-800">
              Learn at your own pace without time pressure. You'll get immediate feedback after each answer.
            </p>
          )}
          {mode === 'gaming' && (
            <p className="text-blue-800">
              Enjoy a gamified experience with points and achievements. Have fun while learning!
            </p>
          )}
          {mode === 'real-exam' && (
            <p className="text-blue-800">
              This is an official exam simulation. Strict conditions apply, and you'll only see your score at the end.
            </p>
          )}
        </div>

        <button
          onClick={handleStartExam}
          className="w-full bg-primary text-white py-4 rounded-lg font-semibold hover:bg-primary/90 transition-colors"
        >
          Start Exam
        </button>
      </div>
    </div>
  );

  const renderQuestion = () => {
    const question = questions[currentQuestionIndex];
    if (!question) return null;

    const userAnswer = answers[question.id];
    const isAnswered = userAnswer !== undefined;

    return (
      <div className="max-w-4xl mx-auto">
        {/* Question Header */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-500">
                Question {currentQuestionIndex + 1} of {questions.length}
              </span>
              {flagged[question.id] && (
                <div className="flex items-center gap-1 text-orange-600">
                  <Flag className="w-4 h-4" />
                  <span className="text-sm">Flagged</span>
                </div>
              )}
            </div>
            
            {mode !== 'study' && (
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-gray-500" />
                <span className={`font-mono font-semibold ${timeLeft < 300 ? 'text-red-600' : 'text-gray-700'}`}>
                  {formatTime(timeLeft)}
                </span>
              </div>
            )}
          </div>
          
          <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
            <div 
              className="bg-primary h-2 rounded-full transition-all duration-300"
              style={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Question Content */}
        <div className="bg-white rounded-xl shadow-sm p-8 mb-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-6">
            {question.question_text}
          </h3>

          {question.options && question.options.length > 0 && (
            <div className="space-y-3">
              {question.options.map((option, index) => (
                <button
                  key={option.id}
                  onClick={() => handleAnswerSelect(question.id, option.id)}
                  className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                    userAnswer === option.id
                      ? 'border-primary bg-primary/10'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                      userAnswer === option.id
                        ? 'border-primary bg-primary'
                        : 'border-gray-300'
                    }`}>
                      {userAnswer === option.id && (
                        <div className="w-2 h-2 bg-white rounded-full" />
                      )}
                    </div>
                    <span className="text-gray-800">{option.option_text}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between">
            <div className="flex gap-3">
              <button
                onClick={handlePreviousQuestion}
                disabled={currentQuestionIndex === 0}
                className="px-4 py-2 border border-gray-200 rounded-lg disabled:opacity-50 hover:bg-gray-50 transition"
              >
                Previous
              </button>
              <button
                onClick={handleNextQuestion}
                disabled={currentQuestionIndex === questions.length - 1}
                className="px-4 py-2 border border-gray-200 rounded-lg disabled:opacity-50 hover:bg-gray-50 transition"
              >
                Next
              </button>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleFlagQuestion}
                className={`px-4 py-2 rounded-lg transition ${
                  flagged[question.id]
                    ? 'bg-orange-100 text-orange-700 border-orange-200'
                    : 'bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200'
                }`}
              >
                <Flag className="w-4 h-4 mr-2" />
                {flagged[question.id] ? 'Unflag' : 'Flag'}
              </button>
              
              {mode === 'study' && isAnswered && (
                <div className="px-4 py-2 bg-green-100 text-green-700 rounded-lg">
                  <CheckCircle className="w-4 h-4 mr-2 inline" />
                  Answer Recorded
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderResults = () => {
    const score = calculateScore();
    
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-xl shadow-sm p-8">
          <div className="text-center mb-8">
            <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 ${
              score.percentage >= 70 ? 'bg-green-100' : score.percentage >= 50 ? 'bg-yellow-100' : 'bg-red-100'
            }`}>
              {score.percentage >= 70 ? (
                <CheckCircle className="w-10 h-10 text-green-600" />
              ) : score.percentage >= 50 ? (
                <AlertCircle className="w-10 h-10 text-yellow-600" />
              ) : (
                <XCircle className="w-10 h-10 text-red-600" />
              )}
            </div>
            
            <h2 className="text-3xl font-bold text-gray-900 mb-2">
              {score.percentage >= 70 ? 'Excellent!' : score.percentage >= 50 ? 'Good Effort!' : 'Keep Practicing!'}
            </h2>
            
            <div className="text-5xl font-bold text-primary mb-2">
              {score.percentage}%
            </div>
            
            <p className="text-gray-600">
              You got {score.correct} out of {score.total} questions correct
            </p>
          </div>

          {/* Question Review */}
          <div className="border-t pt-6">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Question Review</h3>
            <div className="space-y-4">
              {questions.map((question, index) => {
                const userAnswer = answers[question.id];
                const isCorrect = userAnswer === question.correct_answer;
                
                return (
                  <div key={question.id} className="border rounded-lg p-4">
                    <div className="flex items-start gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                        isCorrect ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                      }`}>
                        {isCorrect ? (
                          <CheckCircle className="w-4 h-4" />
                        ) : (
                          <XCircle className="w-4 h-4" />
                        )}
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="font-medium">Question {index + 1}:</span>
                          {flagged[question.id] && (
                            <Flag className="w-4 h-4 text-orange-600" />
                          )}
                        </div>
                        
                        <p className="text-gray-800 mb-2">{question.question_text}</p>
                        
                        {!isCorrect && (
                          <div className="bg-red-50 border border-red-200 rounded p-3 mb-2">
                            <p className="text-red-800 text-sm">
                              <strong>Your answer:</strong> {userAnswer}
                            </p>
                          </div>
                        )}
                        
                        <div className="bg-green-50 border border-green-200 rounded p-3">
                          <p className="text-green-800 text-sm">
                            <strong>Correct answer:</strong> {question.correct_answer}
                          </p>
                          {question.explanation && (
                            <p className="text-green-700 text-sm mt-2">
                              <strong>Explanation:</strong> {question.explanation}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 mt-8">
            <button
              onClick={() => router.push('/student/exam')}
              className="flex-1 px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              Back to Exams
            </button>
            <button
              onClick={() => window.location.reload()}
              className="flex-1 px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <StudentLayout>
        <div className="flex justify-center items-center min-h-96">
          <Loader />
        </div>
      </StudentLayout>
    );
  }

  if (error) {
    return (
      <StudentLayout>
        <div className="text-center py-12">
          <div className="max-w-md mx-auto">
            <h2 className="text-2xl font-bold text-red-600 mb-4">Error</h2>
            <p className="text-gray-600 mb-6">{error}</p>
            <button
              onClick={() => router.push('/student/exam')}
              className="px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              Back to Exams
            </button>
          </div>
        </div>
      </StudentLayout>
    );
  }

  return (
    <StudentLayout>
      <div className="min-h-screen bg-gray-50 py-8">
        {examState === 'instructions' && renderInstructions()}
        {examState === 'active' && renderQuestion()}
        {examState === 'completed' && showResults && renderResults()}
      </div>
    </StudentLayout>
  );
};

export default ExamModeHandler;
