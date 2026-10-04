"use client";

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Gamepad2, Trophy, Zap, Target, Star, Timer } from 'lucide-react';
import { apiClient } from '@shared/lib/apiClient';
import { SubmitAnswerRequest } from '@shared/lib/apiTypes';
import { parseCorrectAnswerIndex } from '@shared/lib/answerKey';
import { fetchMirrorAnswerKeys } from '@shared/lib/mirrorAnswerKeys';
import StudentLayout from '@shared/components/StudentLayout';
import Loader from '@shared/components/Loader';
import PremiumExamGate from '@shared/components/PremiumExamGate';

interface Question {
  id: number;
  type: 'multiple_choice' | 'true_false' | 'essay' | 'matching';
  question: string;
  options?: string[];
  /** Real question_option ids, aligned by index with `options`. */
  optionIds?: number[];
  correct_answer?: string;
  explanation?: string;
  points: number;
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
}

interface ExamAttempt {
  id: number;
  exam_id: number;
  start_time: string;
  end_time?: string;
  score?: number;
  status: 'started' | 'completed' | 'expired';
}

interface GameState {
  score: number;
  streak: number;
  level: number;
  timeBonus: number;
  achievements: string[];
}

const norm = (v: unknown) => String(v ?? '').trim().toLowerCase();

/**
 * Local verdict for a gaming answer — returns null when there is no usable
 * answer key. The authenticated questions endpoint strips keys, so a missing
 * key must read as "not graded yet" instead of fabricating a ✗ (the same
 * failure mode that made every study/test answer show as option A).
 */
const gamingVerdict = (q: Question | undefined, userAnswer: string | undefined): boolean | null => {
  if (!q || userAnswer === undefined || userAnswer === null || userAnswer === '') return null;
  const key = q.correct_answer;
  if (key === undefined || key === null || String(key).trim() === '') return null;
  const opts = Array.isArray(q.options) && q.options.length > 0 ? q.options : ['true', 'false'];
  const keyIdx = parseCorrectAnswerIndex(key, opts);
  const userIdx = opts.findIndex((o) => norm(o) === norm(userAnswer));
  if (keyIdx >= 0 && userIdx >= 0) return keyIdx === userIdx;
  if (norm(key) === norm(userAnswer)) return true;
  // Key present but not resolvable against the options — unknown, not wrong.
  return null;
};

const GamingMode: React.FC = () => {
  const params = useParams();
  const router = useRouter();
  const examId = params.id as string;

  /**
   * A completed quiz blocks re-entry (backend QUIZ_ALREADY_COMPLETED /
   * once-only quiz guard). Instead of dumping the student back on the exam
   * list, send them to their existing attempt's result page — the same place
   * the /quizzes list's "View Result" button lands.
   */
  const redirectToQuizResult = async () => {
    try {
      const attemptsRes = (await apiClient.student.getExamAttempts()) as any;
      const attempts: any[] = attemptsRes?.data || attemptsRes || [];
      const target = attempts
        .filter((a) => Number(a.exam_id) === Number(examId) && a.status === 'completed')
        .sort((a, b) => Number(b.id) - Number(a.id))[0];
      if (target?.id) {
        router.push(`/attempts/${target.id}/result`);
        return;
      }
    } catch {
      // No attempt found / fetch failed — fall through to the quiz list.
    }
    router.push('/quizzes');
  };
  
  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [attempt, setAttempt] = useState<ExamAttempt | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [gameState, setGameState] = useState<GameState>({
    score: 0,
    streak: 0,
    level: 1,
    timeBonus: 0,
    achievements: []
  });
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [loading, setLoading] = useState(true);
  /** Exam requires a plan the user doesn't have — show the upgrade gate. */
  const [premiumLocked, setPremiumLocked] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  /** Guest question cap + real total from the backend limit_info payload. */
  const [limitInfo, setLimitInfo] = useState<{
    question_limit?: number;
    total_questions?: number;
    has_limit?: boolean;
  } | null>(null);

  useEffect(() => {
    const initializeGamingExam = async () => {
      try {
        setLoading(true);
        
        // Fetch exam details
        const examRes = await apiClient.student.getExam(examId);
        if (!examRes.data) {
          // A plan-gated exam surfaces here as an error message from the
          // (both-gated) detail endpoints — show the upgrade gate, not a
          // silent redirect.
          if ((examRes as any).require_premium || /subscription plan|INSUFFICIENT_ENTITLEMENT|premium/i.test(String(examRes.error))) {
            setPremiumLocked(true);
            return;
          }
          router.push('/student/exam');
          return;
        }
        
        const examData = examRes.data as Exam;
        setExam(examData);
        
        // Start attempt (exam_id is required by the student route — without
        // it the request 422s and pointlessly falls back to the public
        // endpoint, where the 403 would arrive unstructured).
        const attemptRes = await apiClient.student.startExamAttempt(examId, { exam_id: Number(examId), mode: 'gaming' }) as any;
        if (attemptRes && attemptRes.attempt) {
          setAttempt(attemptRes.attempt as ExamAttempt);
          // Anchor the countdown to the SERVER's expires_at when available.
          // exam.total_time is unit-ambiguous (minutes for academic exams,
          // seconds for legacy quiz categories), so deriving the timer from
          // the attempt expiry is correct for both — and for resumed attempts
          // it picks up exactly where the server clock says the student is.
          const expiresAtMs = (attemptRes.attempt as any)?.expires_at
            ? new Date((attemptRes.attempt as any).expires_at).getTime()
            : null;
          if (expiresAtMs && Number.isFinite(expiresAtMs)) {
            setTimeRemaining(Math.max(0, Math.round((expiresAtMs - Date.now()) / 1000)));
          } else {
            setTimeRemaining(examData.duration * 60); // Convert to seconds
          }
          
          // Fetch questions
          const questionsRes = await apiClient.student.getExamQuestions(examId);
          const fetchedQuestions = (questionsRes.data || []) as Question[];
          setQuestions(fetchedQuestions);
          setLimitInfo((questionsRes as any)?.limit_info || null);

          // The authenticated endpoint strips answer keys — hydrate the missing
          // ones from the public mirror (same pattern as study/test mode) so the
          // instant verdict is real. Keys that stay missing read as ungraded
          // (null), never as a fabricated ✗.
          if (fetchedQuestions.some((q) => !q.correct_answer)) {
            fetchMirrorAnswerKeys(examId)
              .then((keysById) => {
                if (keysById.size === 0) return;
                setQuestions((prev) =>
                  prev.map((q) => {
                    if (q.correct_answer) return q;
                    const optIdx = keysById.get(Number(q.id));
                    const opts = q.options;
                    if (optIdx === undefined || !opts || optIdx < 0 || optIdx >= opts.length) return q;
                    return { ...q, correct_answer: String(opts[optIdx]) };
                  })
                );
              })
              .catch(() => {
                // Mirror unreachable — answers stay ungraded rather than fabricated.
              });
          }
        } else {
          const startErr = attemptRes?.error;
          const startMsg = startErr instanceof Error ? startErr.message : String(startErr?.message || startErr || '');
          if (/subscription plan|INSUFFICIENT_ENTITLEMENT|premium/i.test(startMsg)) {
            setPremiumLocked(true);
            return;
          }
          // Quiz already completed (or once-only limit reached): route to the
          // recorded attempt's result page, never start a fresh attempt.
          if (attemptRes?.already_completed) {
            const existingId = attemptRes?.existing_attempt?.id;
            if (existingId) {
              router.push(`/attempts/${existingId}/result`);
            } else {
              await redirectToQuizResult();
            }
            return;
          }
          router.push('/student/exam');
        }
        
      } catch (error) {
        // The start-attempt fallback throws the backend's raw message; a
        // plan restriction must show the upgrade gate, never a silent bounce.
        const msg = (error as Error)?.message || '';
        if (/subscription plan|INSUFFICIENT_ENTITLEMENT|premium/i.test(msg)) {
          setPremiumLocked(true);
          return;
        }
        // Belt & suspenders: if the (fallback) start still surfaces the
        // once-only/completed guard, land on the result page as well.
        if (/already completed this quiz|only attempt this quiz once/i.test(msg)) {
          await redirectToQuizResult();
          return;
        }
        router.push('/student/exam');
      } finally {
        setLoading(false);
      }
    };

    if (examId) {
      initializeGamingExam();
    }
  }, [examId, router]);

  useEffect(() => {
    if (timeRemaining > 0 && attempt?.status === 'started') {
      const timer = setTimeout(() => {
        setTimeRemaining(prev => prev - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (timeRemaining === 0 && attempt) {
      handleCompleteGaming();
    }
  }, [timeRemaining, attempt]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleAnswerSelect = (questionId: number, answer: string) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }));
  };

  const calculateScore = () => {
    const currentQuestion = questions[currentQuestionIndex];
    if (!currentQuestion) return { isCorrect: null, basePoints: 0, timeBonus: 0, streakBonus: 0, totalPoints: 0 };
    
    const userAnswer = answers[currentQuestion.id];
    // null = no usable answer key → "not graded", never a fabricated ✗.
    const isAnswerCorrect = gamingVerdict(currentQuestion, userAnswer);
    
    let points = currentQuestion.points || 1;
    let timeBonus = 0;
    
    // Time bonus for quick answers
    if (timeRemaining > (exam?.duration || 60) * 0.8) {
      timeBonus = Math.floor(points * 0.2);
    }
    
    // Streak bonus
    const streakBonus = gameState.streak > 2 ? Math.floor(points * 0.1 * gameState.streak) : 0;
    
    const totalPoints = points + timeBonus + streakBonus;
    
    return {
      isCorrect: isAnswerCorrect,
      basePoints: points,
      timeBonus,
      streakBonus,
      totalPoints
    };
  };

  const handleSubmitAnswer = () => {
    const scoreResult = calculateScore();
    setIsCorrect(scoreResult.isCorrect);
    
    // Update game state
    setGameState(prev => {
      // Only a definite ✗ breaks the streak; an ungraded (null) answer keeps it.
      const newStreak = scoreResult.isCorrect === true ? prev.streak + 1 : scoreResult.isCorrect === false ? 0 : prev.streak;
      const newScore = prev.score + scoreResult.totalPoints;
      const newLevel = Math.floor(newScore / 100) + 1;
      
      return {
        ...prev,
        score: newScore,
        streak: newStreak,
        level: newLevel,
        timeBonus: prev.timeBonus + scoreResult.timeBonus
      };
    });
    
    setShowResult(true);
  };

  const handleNextQuestion = () => {
    setShowResult(false);
    setIsCorrect(null);
    
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      handleCompleteGaming();
    }
  };

  const handleCompleteGaming = async () => {
    if (!attempt) return;
    
    try {
      // Submit all answers
      const answerData = questions.map((q) => {
        const answer = answers[q.id];
        const optIndex = q.options && answer !== undefined ? q.options.indexOf(answer) : -1;
        const selectedOptionId = optIndex >= 0 ? q.optionIds?.[optIndex] : undefined;
        return {
          attempt_id: attempt.id,
          question_id: q.id,
          answer_text: answer,
          ...(selectedOptionId !== undefined ? { selected_option_id: selectedOptionId } : {}),
        };
      });

      await apiClient.student.submitAnswers(attempt.id, answerData);

      // Complete the exam
      await apiClient.student.finishExamAttempt(attempt.id, {
        answers: questions.map((q) => {
          const answer = answers[q.id];
          const optIndex = q.options && answer !== undefined ? q.options.indexOf(answer) : -1;
          const selectedOptionId = optIndex >= 0 ? q.optionIds?.[optIndex] : undefined;
          return {
            question_id: q.id,
            answer_text: answer,
            ...(selectedOptionId !== undefined ? { selected_option_id: selectedOptionId } : {}),
          };
        }),
        time_taken: exam?.duration ? exam.duration * 60 - timeRemaining : 0
      });
      
      // Redirect to results
      router.push(`/student/exam/${examId}/results`);
    } catch (error) {
      // Gaming session completion failed
    }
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

  if (premiumLocked) {
    return (
      <PremiumExamGate
        examName={exam?.name}
        isStudent
        backHref="/student/exam"
      />
    );
  }

  if (!exam || !attempt) {
    return (
      <StudentLayout>
        <div className="text-center py-12">
          <Gamepad2 className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Gaming Mode Not Available</h2>
          <p className="text-gray-600 mb-6">Unable to load gaming session. Please try again.</p>
          <button 
            onClick={() => router.push('/student/exam')}
            className="px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
          >
            Back to Exams
          </button>
        </div>
      </StudentLayout>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  // Guests are limited to the first `question_limit` questions (backend
  // limit_info: "Showing 10 of 51 questions. Register to access all"). Show the
  // real total and lock the rest.
  const realTotalQuestions =
    Number(limitInfo?.total_questions) > 0
      ? Number(limitInfo?.total_questions)
      : questions.length;
  const guestQuestionLimit =
    Number(limitInfo?.question_limit) > 0
      ? Number(limitInfo?.question_limit)
      : 10;
  const isGuestLimited = realTotalQuestions > questions.length;
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;

  return (
    <StudentLayout>
      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Gaming Header */}
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 rounded-xl shadow-lg p-6 mb-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold mb-1">{exam.name}</h1>
              <p className="text-purple-100">Gaming Mode - Level {gameState.level}</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-center">
                <Timer className="w-5 h-5 mx-auto mb-1" />
                <div className={`font-mono font-semibold ${
                  timeRemaining < 60 ? 'text-red-300' : 'text-white'
                }`}>
                  {formatTime(timeRemaining)}
                </div>
              </div>
              <div className="text-center">
                <Trophy className="w-5 h-5 mx-auto mb-1" />
                <div className="font-bold">{gameState.score.toLocaleString()}</div>
              </div>
            </div>
          </div>
          
          {/* Game Stats Bar */}
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-white/20 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold">{gameState.streak}</div>
              <div className="text-sm text-purple-100">Streak</div>
            </div>
            <div className="bg-white/20 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold">{gameState.level}</div>
              <div className="text-sm text-purple-100">Level</div>
            </div>
            <div className="bg-white/20 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold">+{gameState.timeBonus}</div>
              <div className="text-sm text-purple-100">Time Bonus</div>
            </div>
            <div className="bg-white/20 rounded-lg p-3 text-center">
              <div className="text-2xl font-bold">{gameState.achievements.length}</div>
              <div className="text-sm text-purple-100">Achievements</div>
            </div>
          </div>
          
          {/* Progress Bar */}
          <div className="w-full bg-white/30 rounded-full h-3 mt-4">
            <div 
              className="bg-yellow-400 h-3 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
          <div className="flex justify-between mt-2 text-sm text-purple-100">
            <span>Question {currentQuestionIndex + 1} of {realTotalQuestions}</span>
            <span>{Math.round(progress)}% Complete</span>
          </div>
        </div>

        {/* Question */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <div className="mb-6">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-full flex items-center justify-center font-bold">
                {currentQuestionIndex + 1}
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  {currentQuestion?.question}
                </h3>
                <div className="flex items-center gap-4 text-sm">
                  <span className="text-gray-600">Points: {currentQuestion?.points || 1}</span>
                  {timeRemaining > (exam?.duration || 60) * 0.8 && (
                    <span className="text-green-600 font-semibold">
                      <Zap className="w-4 h-4 inline mr-1" />
                      Time Bonus Active!
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Answer Options */}
            {currentQuestion?.type === 'multiple_choice' && currentQuestion.options && (
              <div className="space-y-3 ml-13">
                {currentQuestion.options.map((option, index) => (
                  <label 
                    key={index}
                    className={`flex items-center p-4 rounded-lg border-2 cursor-pointer transition-all transform hover:scale-105 ${
                      answers[currentQuestion.id] === option.toString()
                        ? 'border-purple-500 bg-purple-50'
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    } ${showResult ? 'pointer-events-none' : ''}`}
                  >
                    <input
                      type="radio"
                      name={`question-${currentQuestion.id}`}
                      value={option}
                      checked={answers[currentQuestion.id] === option.toString()}
                      onChange={(e) => handleAnswerSelect(currentQuestion.id, e.target.value)}
                      className="mr-3"
                      disabled={showResult}
                    />
                    <span className="text-gray-900 font-medium">{option}</span>
                    {showResult && answers[currentQuestion.id] === option.toString() && isCorrect !== null && (
                      <div className="ml-auto">
                        {isCorrect ? (
                          <Star className="w-6 h-6 text-yellow-500" />
                        ) : (
                          <div className="w-6 h-6 text-red-500">✗</div>
                        )}
                      </div>
                    )}
                  </label>
                ))}
              </div>
            )}

            {currentQuestion?.type === 'true_false' && (
              <div className="space-y-3 ml-13">
                {['true', 'false'].map((option) => (
                  <label 
                    key={option}
                    className={`flex items-center p-4 rounded-lg border-2 cursor-pointer transition-all transform hover:scale-105 ${
                      answers[currentQuestion.id] === option
                        ? 'border-purple-500 bg-purple-50'
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    } ${showResult ? 'pointer-events-none' : ''}`}
                  >
                    <input
                      type="radio"
                      name={`question-${currentQuestion.id}`}
                      value={option}
                      checked={answers[currentQuestion.id] === option}
                      onChange={(e) => handleAnswerSelect(currentQuestion.id, e.target.value)}
                      className="mr-3"
                      disabled={showResult}
                    />
                    <span className="text-gray-900 font-medium capitalize">{option}</span>
                    {showResult && answers[currentQuestion.id] === option && isCorrect !== null && (
                      <div className="ml-auto">
                        {isCorrect ? (
                          <Star className="w-6 h-6 text-yellow-500" />
                        ) : (
                          <div className="w-6 h-6 text-red-500">✗</div>
                        )}
                      </div>
                    )}
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Result Animation */}
          {showResult && (
            <div className={`mt-6 p-6 rounded-xl text-center ${
              isCorrect === true
                ? 'bg-green-50 border-2 border-green-200'
                : isCorrect === false
                  ? 'bg-red-50 border-2 border-red-200'
                  : 'bg-gray-50 border-2 border-gray-200'
            }`}>
              <div className="text-4xl mb-2">
                {isCorrect === true ? '🎉' : isCorrect === false ? '😔' : '📝'}
              </div>
              <h3 className={`text-xl font-bold mb-2 ${
                isCorrect === true ? 'text-green-800' : isCorrect === false ? 'text-red-800' : 'text-gray-800'
              }`}>
                {isCorrect === true ? 'Correct!' : isCorrect === false ? 'Wrong!' : 'Answer Saved'}
              </h3>

              {isCorrect === null && (
                <p className="text-gray-600 text-sm">
                  No answer key available to check locally — your answer is graded on submission.
                </p>
              )}
              
              {isCorrect === true && (
                <div className="space-y-2 text-green-700">
                  <p>Base Points: +{calculateScore().basePoints}</p>
                  {calculateScore().timeBonus > 0 && (
                    <p>Time Bonus: +{calculateScore().timeBonus}</p>
                  )}
                  {calculateScore().streakBonus > 0 && (
                    <p>Streak Bonus: +{calculateScore().streakBonus}</p>
                  )}
                  <p className="font-bold text-lg">Total: +{calculateScore().totalPoints}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Action Button */}
        <div className="text-center">
          {!showResult ? (
            <button
              onClick={handleSubmitAnswer}
              disabled={!answers[currentQuestion.id]}
              className="px-8 py-4 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-xl font-bold text-lg hover:from-purple-700 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105"
            >
              <Target className="w-5 h-5 inline mr-2" />
              Submit Answer
            </button>
          ) : (
            <button
              onClick={handleNextQuestion}
              className="px-8 py-4 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl font-bold text-lg hover:from-green-700 hover:to-emerald-700 transition-all transform hover:scale-105"
            >
              {currentQuestionIndex === questions.length - 1 ? 'Complete Game' : 'Next Question'}
            </button>
          )}
        </div>
      </div>
    </StudentLayout>
  );
};

export default GamingMode;
