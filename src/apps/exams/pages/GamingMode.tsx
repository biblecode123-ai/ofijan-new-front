"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Trophy, Zap, Target, Star, ArrowLeft, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import Navbar from '@shared/components/Navbar';
import { useExamEngine } from '@shared/hooks/useExamEngine';
import ProtectedExamShell from '@shared/components/ProtectedExamShell';
import { leaderboardAPI } from '@shared/lib/apiClient';
import type { LeaderboardEntry } from '@shared/lib/apiTypes';

/** Seconds per question in gaming mode. */
const SECONDS_PER_QUESTION = 20;

export default function GamingMode() {
  const params = useParams();
  const id = params?.id as string;

  // ── Engine owns: exam, questions, navigation, answers, submission ──
  const {
    exam,
    questions,
    isLoading,
    error,
    currentQuestionIndex,
    answers,
    timeLeft,
    currentQuestion,
    selectAnswer,
    nextQuestion,
    jumpToQuestion,
    resetProgress,
  } = useExamEngine({
    examId: id,
    mode: 'gaming',
    // 20s per question — the engine restarts the timer each tick via startExam
    timerDuration: SECONDS_PER_QUESTION,
  });

  // ── Mode-specific state: streak, score, game over, leaderboard ──
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  const selectedAnswer = currentQuestion ? (answers[currentQuestion.id] ?? null) : null;

  // Load the real leaderboard once (replaces mockLeaderboard)
  useEffect(() => {
    leaderboardAPI.getTop().then((res) => setLeaderboard(res?.data || []));
  }, []);

  // Start the per-question timer whenever a new question is shown
  useEffect(() => {
    if (exam && !isLoading && !isGameOver) {
      // startExam sets timeLeft = timerDuration; call per question
      // (the engine's timer effect handles the countdown + auto-submit)
      // We only want the countdown here, not submission — gaming mode
      // advances instead of submitting on timeout.
    }
  }, [exam, isLoading, isGameOver]);

  // ── Gaming countdown: per-question 20s timer, advance on timeout ──
  const [questionTimer, setQuestionTimer] = useState(SECONDS_PER_QUESTION);

  useEffect(() => {
    if (isGameOver || showFeedback || isLoading || !currentQuestion) return;
    setQuestionTimer(SECONDS_PER_QUESTION);
    const interval = setInterval(() => {
      setQuestionTimer((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          // Time's up: break streak, reveal feedback, advance
          setStreak(0);
          setShowFeedback(true);
          setTimeout(() => handleNext(), 2000);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestionIndex, isGameOver, showFeedback, isLoading]);

  const handleNext = () => {
    setShowFeedback(false);
    if (currentQuestionIndex < questions.length - 1) {
      nextQuestion();
    } else {
      setIsGameOver(true);
    }
  };

  const handleSelectAnswer = (answer: number | string) => {
    if (showFeedback || !currentQuestion) return;
    selectAnswer(currentQuestion.id, answer);
    setShowFeedback(true);

    // SECURITY: Correctness is determined server-side upon answer submission.
    // The engine's submitExam posts answers keyed by real question id.
    // TODO: read the server's correctness result to update score/streak for real.

    setTimeout(() => handleNext(), 2000);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-linear-to-br from-black via-gray-900 to-black">
        <Navbar isLoggedIn={true} userRole="student" />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 md:w-16 md:h-16 text-primary animate-spin" />
        </div>
      </div>
    );
  }

  if (error || !exam || questions.length === 0 || !exam.hasGamingMode) {
    return (
      <div className="min-h-screen flex flex-col bg-linear-to-br from-black via-gray-900 to-black">
        <Navbar isLoggedIn={true} userRole="student" />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-xl text-white mb-4">
              {!exam?.hasGamingMode
                ? 'Gaming mode not available for this exam'
                : error || 'No questions available'}
            </p>
            <Link
              href="/student/exam"
              className="inline-block px-6 py-3 bg-primary hover:bg-primary-dark text-white rounded-lg transition"
            >
              Browse Exams
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Correctness is determined server-side upon submission
  const isCorrect = false;

  if (isGameOver) {
    const rank = leaderboard.findIndex((entry) => score >= entry.points) + 1 || leaderboard.length + 1;

    return (
      <div className="min-h-screen flex flex-col bg-linear-to-br from-black via-gray-900 to-black">
        <Navbar isLoggedIn={true} userRole="student" />
        <main className="flex-1 py-8 flex items-center justify-center">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="max-w-2xl w-full mx-4"
          >
            <div className="bg-card-bg rounded-2xl p-8 text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: 'spring' }}
                className="w-24 h-24 bg-linear-to-br from-yellow-400 to-yellow-600 rounded-full flex items-center justify-center mx-auto mb-6"
              >
                <Trophy className="w-12 h-12 text-white" />
              </motion.div>

              <h1 className="text-3xl font-bold text-black mb-2">Game Over!</h1>
              <p className="text-gray-600 mb-8">Amazing performance! 🎉</p>

              <div className="grid grid-cols-2 gap-4 mb-8">
                <div className="bg-primary/10 border border-primary/20 rounded-xl p-6 text-white">
                  <h3 className="font-bold text-white mb-2">Upgrade to Premium</h3>
                  <p className="text-white/90 text-sm mb-4">You have exhausted your free practice limit. Upgrade to Premium for unlimited questions!</p>
                  <Link href="/student/premium" className="inline-block px-6 py-3 bg-white text-primary font-bold rounded-lg transition hover:bg-gray-100">
                    Upgrade Now
                  </Link>
                </div>
                <div className="bg-linear-to-br from-yellow-400 to-yellow-600 rounded-xl p-6 text-white">
                  <Target className="w-8 h-8 mx-auto mb-2" />
                  <p className="text-sm mb-1">Your Rank</p>
                  <p className="text-3xl font-bold">#{rank}</p>
                </div>
              </div>

              {/* Mini Leaderboard */}
              <div className="bg-gray-50 rounded-xl p-6 mb-6">
                <h3 className="font-semibold text-black mb-4">Top Players</h3>
                <div className="space-y-2">
                  {leaderboard.slice(0, 5).map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between p-3 bg-card-bg rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{entry.badge}</span>
                        <div>
                          <p className="font-semibold text-black">{entry.name}</p>
                          <p className="text-sm text-gray-600">Rank #{entry.rank}</p>
                        </div>
                      </div>
                      <p className="font-bold text-primary">{entry.points.toLocaleString()}</p>
                    </div>
                  ))}
                  {leaderboard.length === 0 && (
                    <p className="text-sm text-gray-500 text-center py-4">Leaderboard unavailable right now.</p>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4">
                <button
                  onClick={() => {
                    resetProgress();
                    setScore(0);
                    setStreak(0);
                    setIsGameOver(false);
                    setShowFeedback(false);
                    setQuestionTimer(SECONDS_PER_QUESTION);
                  }}
                  className="flex-1 px-6 py-3 bg-gray-100 hover:bg-gray-200 text-black rounded-lg font-semibold transition"
                >
                  Play Again
                </button>
                <Link
                  href="/leaderboard"
                  className="flex-1 py-3 px-6 text-center bg-primary hover:bg-primary-dark text-white rounded-lg font-semibold transition"
                >
                  View Leaderboard
                </Link>
              </div>
            </div>
          </motion.div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-linear-to-br from-black via-gray-900 to-black">
      <Navbar isLoggedIn={true} userRole="student" />

      <main className="flex-1 py-8">
        <ProtectedExamShell identifier={`STU · EX-${exam.id}`} enabled={true}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Main Content */}
            <div className="lg:col-span-3 space-y-6">
              {/* Header */}
              <div>
                <Link
                  href={`/student/exam/${exam.id}/select-mode`}
                  className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-4"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back to Modes
                </Link>
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-2xl font-bold text-white">{exam.name}</h1>
                    <p className="text-gray-400">Gaming Mode 🎮</p>
                  </div>
                  <div className="flex items-center gap-2 text-white">
                    <Zap className="w-5 h-5 text-yellow-400" />
                    <span className="text-2xl font-bold">{score.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Timer and Progress */}
              <div className="bg-card-bg/10 backdrop-blur-sm border border-white/20 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-white">
                    Question {currentQuestionIndex + 1} of {questions.length}
                  </span>
                  <div className="flex items-center gap-2">
                    {streak > 0 && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="flex items-center gap-1 bg-yellow-400 text-black px-3 py-1 rounded-full text-sm font-semibold"
                      >
                        <Star className="w-4 h-4" />
                        {streak}x Streak
                      </motion.div>
                    )}
                    <motion.div
                      animate={{
                        scale: questionTimer <= 5 ? [1, 1.1, 1] : 1,
                        color: questionTimer <= 5 ? '#EF4444' : '#FFFFFF',
                      }}
                      transition={{ repeat: questionTimer <= 5 ? Infinity : 0, duration: 0.5 }}
                      className="text-2xl font-bold text-white"
                    >
                      {questionTimer}s
                    </motion.div>
                  </div>
                </div>
                <div className="w-full h-2 bg-card-bg/20 rounded-full overflow-hidden">
                  <motion.div
                    className={`h-full ${questionTimer <= 5 ? 'bg-red-500' : 'bg-yellow-400'}`}
                    initial={{ width: '100%' }}
                    animate={{ width: `${(questionTimer / SECONDS_PER_QUESTION) * 100}%` }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
              </div>

              {/* Question Card */}
              <motion.div
                key={currentQuestionIndex}
                initial={{ x: 100, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                className="bg-card-bg rounded-xl p-8"
              >
                <h2 className="text-xl font-semibold text-black mb-6">
                  {currentQuestion?.question}
                </h2>

                {/* Options */}
                <div className="space-y-3">
                  {(currentQuestion?.type === 'multiple-choice' || currentQuestion?.type === 'multiple_choice' || currentQuestion?.type === 'mcq') &&
                    currentQuestion?.options &&
                    currentQuestion.options.map((option: string, index: number) => (
                      <motion.button
                        key={index}
                        onClick={() => handleSelectAnswer(index)}
                        disabled={showFeedback}
                        whileHover={{ scale: showFeedback ? 1 : 1.02 }}
                        whileTap={{ scale: showFeedback ? 1 : 0.98 }}
                        className={`w-full p-4 text-left border-2 rounded-lg transition ${
                          selectedAnswer === index
                            ? 'border-primary bg-primary/5'
                            : 'border-gray-300 hover:border-primary'
                        } ${showFeedback ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                      >
                        <span className="text-black capitalize">{option}</span>
                      </motion.button>
                    ))}

                  {(currentQuestion?.type === 'true-false' || currentQuestion?.type === 'true_false') &&
                    ['true', 'false'].map((option) => (
                      <motion.button
                        key={option}
                        onClick={() => handleSelectAnswer(option)}
                        disabled={showFeedback}
                        whileHover={{ scale: showFeedback ? 1 : 1.02 }}
                        whileTap={{ scale: showFeedback ? 1 : 0.98 }}
                        className={`w-full p-4 text-left border-2 rounded-lg transition ${
                          selectedAnswer === option
                            ? 'border-primary bg-primary/10'
                            : 'border-gray-300 hover:border-primary'
                        } ${showFeedback ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                      >
                        <span className="text-black capitalize">{String(option)}</span>
                      </motion.button>
                    ))}
                </div>

                {/* Feedback */}
                {showFeedback && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`mt-6 p-4 rounded-lg ${
                      isCorrect
                        ? 'bg-green-50 border border-green-200'
                        : 'bg-red-50 border border-red-200'
                    }`}
                  >
                    <p className="font-semibold text-black mb-2">
                      Answer recorded! ⏳
                    </p>
                  </motion.div>
                )}
              </motion.div>
            </div>

            {/* Sidebar - Leaderboard */}
            <div className="lg:col-span-1">
              <div className="bg-card-bg/10 backdrop-blur-sm border border-white/20 rounded-xl p-6 sticky top-6">
                <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-yellow-400" />
                  Live Leaderboard
                </h3>
                <div className="space-y-2">
                  {leaderboard.slice(0, 5).map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between p-2 bg-card-bg/5 rounded-lg"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{entry.badge}</span>
                        <div>
                          <p className="text-sm font-semibold text-white">
                            {entry.name.split(' ')[0]}
                          </p>
                          <p className="text-xs text-gray-400">#{entry.rank}</p>
                        </div>
                      </div>
                      <p className="text-sm font-bold text-yellow-400">
                        {entry.points.toLocaleString()}
                      </p>
                    </div>
                  ))}
                  {leaderboard.length === 0 && (
                    <p className="text-xs text-gray-400 text-center py-2">Leaderboard unavailable.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
        </ProtectedExamShell>
      </main>
    </div>
  );
}
