"use client";

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Clock, BookOpen, CheckCircle, XCircle, AlertCircle, Play, RotateCcw, Flag } from 'lucide-react';
import { StartAttemptRequest, StartAttemptResponse, ExamAttempt } from "@shared/lib/apiTypes";
import { apiClient } from "@shared/lib/apiClient";
import StudentLayout from '@shared/components/StudentLayout';
import MathText from '@shared/components/MathText';
import Loader from '@shared/components/Loader';

/** Instruction payload — "what the student should do" (student-visible content). */
interface InstructionItem {
  id: number;
  content: string;
  type?: string;
  order_index?: number;
}

interface Question {
  id: number;
  question: string;
  type: string;
  options?: string[];
  /** Real question_option ids, aligned by index with `options`. */
  optionIds?: number[];
  explanation?: string;
  points: number;
  /** Question-scoped instructions (optional). */
  instructions?: InstructionItem[];
  /** Passage this question is derived from (same object for every sibling question). */
  passage?: {
    id: number;
    title?: string | null;
    content: string;
    instructions?: InstructionItem[];
  } | null;
  // SECURITY: Student-facing questions NEVER contain answer keys
  // Correctness is determined server-side upon answer submission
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

/** Universal instruction block — renders only instructions actually defined for this scope. */
const InstructionBlock: React.FC<{ instructions?: InstructionItem[] }> = ({ instructions }) => {
  const items = (instructions ?? []).filter((i) => i && i.content && i.content.trim());
  if (items.length === 0) return null;
  return (
    <div className="mb-5 rounded-lg border border-blue-100 bg-blue-50 p-4 space-y-2">
      {items.map((i) => (
        <div key={i.id} className="flex gap-2 text-sm text-blue-900">
          <BookOpen className="w-4 h-4 mt-0.5 shrink-0" />
          <MathText>{i.content}</MathText>
        </div>
      ))}
    </div>
  );
};

/**
 * Passage panel — rendered ONCE above every question derived from it.
 * The same passage object arrives on each sibling question, so this stays
 * collapsible (default expanded) instead of duplicating full text per question.
 */
const PassagePanel: React.FC<{
  passage: NonNullable<Question['passage']>;
  expanded: boolean;
  onToggle: () => void;
}> = ({ passage, expanded, onToggle }) => (
  <div className="mb-6 bg-amber-50 border border-amber-200 rounded-xl shadow-sm overflow-hidden">
    <button
      onClick={onToggle}
      className="w-full flex items-center justify-between px-6 py-4 text-left"
    >
      <span className="flex items-center gap-2 text-sm font-semibold text-amber-900">
        <BookOpen className="w-4 h-4" />
        {passage.title ? `Passage: ${passage.title}` : 'Passage'}
      </span>
      <span className="text-xs font-medium text-amber-700">{expanded ? 'Hide passage' : 'Show passage'}</span>
    </button>
    {expanded && (
      <div className="px-6 pb-5 space-y-3">
        {(passage.instructions ?? [])
          .filter((i) => i && i.content && i.content.trim())
          .map((i) => (
            <div key={`pi-${i.id}`} className="text-sm font-medium text-amber-900">
              <MathText>{i.content}</MathText>
            </div>
          ))}
        <MathText as="div" className="text-gray-800 leading-relaxed whitespace-pre-wrap">
          {passage.content}
        </MathText>
      </div>
    )}
  </div>
);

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
  // Passage collapse state (undefined = expanded by default)
  const [expandedPassages, setExpandedPassages] = useState<{ [key: number]: boolean }>({});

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
        
        // RESULTS VIEW: /student/exam/{id}/results renders the completed
        // attempt's review. It must NEVER start an attempt — doing so 422s
        // (QUIZ_ALREADY_COMPLETED) and spams the backend. Locate the latest
        // completed attempt for this exam instead.
        if (mode === 'results') {
          const attemptsRes = await apiClient.student.getExamAttempts();
          const attempts = (attemptsRes?.data ?? attemptsRes ?? []) as any[];
          const latestCompleted = attempts
            .filter((a) => String(a.exam_id) === String(examId) && a.status === 'completed')
            .sort((a, b) => new Date(b.end_time ?? 0).getTime() - new Date(a.end_time ?? 0).getTime())[0];
          if (latestCompleted) {
            setAttemptId(String(latestCompleted.id));
            setExamState('completed');
            setShowResults(true);
          } else {
            setError('No completed attempt found for this exam.');
          }
          return;
        }
        
        // Fetch questions for this exam
        const questionsRes = await apiClient.student.getExamQuestions(examId);
        if (questionsRes.data) {
          // apiClient normalizes the wrapped payload into the flat shape
          // (question text, option texts, real optionIds) — cast straight through.
          setQuestions(questionsRes.data as unknown as Question[]);
        }
        
        // Start exam attempt
        const attemptRes = await apiClient.student.startExamAttempt(examId, { mode: mode as 'study' | 'test' | 'gaming' });
        if ((attemptRes as any).success && (attemptRes as any).data) {
          setAttemptId(String((attemptRes as any).data));
        }
        
        setExamState('instructions');
        
      } catch (err) {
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
      
      // Submit answers — one request per answer with the REAL option id
      // (never an index) plus the option text so the backend can score it.
      const payload = questions
        .map((q) => {
          const answer = answers[q.id];
          if (answer === undefined) return null;
          const optIndex = typeof answer === 'number' ? answer : -1;
          const selectedOptionId = optIndex >= 0 ? q.optionIds?.[optIndex] : undefined;
          return {
            attempt_id: Number(attemptId),
            question_id: q.id,
            selected_option: optIndex >= 0 ? (q.options?.[optIndex] ?? undefined) : undefined,
            answer_text: optIndex >= 0 ? undefined : String(answer),
            ...(selectedOptionId !== undefined ? { selected_option_id: selectedOptionId } : {}),
          };
        })
        .filter(Boolean);
      const submitRes = await apiClient.student.submitAnswers(Number(attemptId), payload);
      
      if (submitRes.success) {
        setShowResults(true);
      } else {
        setError('Failed to submit exam');
      }
    } catch (err) {
      setError('Failed to submit exam');
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // SECURITY: Scoring is done server-side. The client does NOT calculate correctness.
  // The server returns the score after submission via the attempt result API.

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
          {/* Passage: rendered once above questions derived from it (collapsible,
              since the same passage object accompanies every sibling question). */}
          {question.passage && question.passage.content && (
            <PassagePanel
              passage={question.passage}
              expanded={expandedPassages[question.passage.id] !== false}
              onToggle={() =>
                setExpandedPassages((prev) => ({
                  ...prev,
                  [question.passage!.id]: prev[question.passage!.id] === false ? true : false,
                }))
              }
            />
          )}

          {/* Universal instructions: only what's actually defined for this
              question (question-scoped; passage-scoped shows inside the passage). */}
          <InstructionBlock instructions={question.instructions} />

          <MathText as="h3" className="text-xl font-semibold text-gray-900 mb-6">
            {question.question}
          </MathText>

          {question.options && question.options.length > 0 && (
            <div className="space-y-3">
              {question.options.map((option, index) => {
                const optionId = question.optionIds?.[index] ?? index;
                return (
                <button
                  key={optionId}
                  onClick={() => handleAnswerSelect(question.id, index)}
                  className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                    userAnswer === index
                      ? 'border-primary bg-primary/10'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                      userAnswer === index
                        ? 'border-primary bg-primary'
                        : 'border-gray-300'
                    }`}>
                      {userAnswer === index && (
                        <div className="w-2 h-2 bg-white rounded-full" />
                      )}
                    </div>
                    <span className="text-gray-800"><MathText>{option}</MathText></span>
                  </div>
                </button>
                );
              })}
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

  // SECURITY: Results are fetched from the server after submission.
  // Client-side scoring and answer key display are REMOVED.
  const [resultData, setResultData] = useState<any>(null);

  /**
   * Human mode label for the results badge. Legacy quiz attempts carry no
   * exam_mode_id — resolve a truthful label instead of rendering a bare
   * empty "mode" suffix.
   */
  const modeLabel = (() => {
    const raw = String(resultData?.attempt?.mode ?? '').trim();
    if (raw && raw !== 'Not Specified') {
      return raw.charAt(0).toUpperCase() + raw.slice(1).replace(/[-_]/g, ' ');
    }
    const category = String(resultData?.attempt?.category ?? '').trim();
    if (category.toLowerCase() === 'quiz' || resultData?.attempt?.source === 'quiz') return 'Gaming';
    return mode ? mode.charAt(0).toUpperCase() + mode.slice(1).replace(/[-_]/g, ' ') : 'Practice';
  })();
  const [loadingResults, setLoadingResults] = useState(false);
  const [resultFilter, setResultFilter] = useState<'all' | 'correct' | 'incorrect' | 'skipped'>('all');

  // Fetch results from server after submission
  const fetchResults = async () => {
    if (!attemptId) return;
    setLoadingResults(true);
    try {
      const res = await apiClient.student.getAttemptResult(attemptId);
      if (res.success && res.data) {
        setResultData(res.data);
      }
    } catch (e) {
      console.error('Failed to fetch results:', e);
    } finally {
      setLoadingResults(false);
    }
  };

  // Fetch results when exam is completed
  useEffect(() => {
    if (examState === 'completed' && attemptId && !resultData) {
      fetchResults();
    }
  }, [examState, attemptId]);

  const renderResults = () => {
    if (loadingResults) {
      return (
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-xl shadow-sm p-8 text-center">
            <Loader />
            <p className="mt-4 text-gray-600">Loading your results...</p>
          </div>
        </div>
      );
    }

    if (!resultData) {
      return (
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-xl shadow-sm p-8 text-center">
            <CheckCircle className="w-12 h-12 text-blue-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Exam Submitted!</h2>
            <p className="text-gray-600">Your results are being processed. Please check back later.</p>
            <button
              onClick={() => router.push('/student/exam')}
              className="mt-6 px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90"
            >
              Back to Exams
            </button>
          </div>
        </div>
      );
    }

    const { attempt, performance, question_review, academic_breakdown } = resultData;
    const filteredQuestions = question_review?.filter((q: any) => {
      if (resultFilter === 'all') return true;
      return q.student_answer?.answer_status === resultFilter;
    }) || [];

    return (
      <div className="max-w-4xl mx-auto">
        {/* Performance Summary */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <div className="text-center mb-6">
            <div className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-4 ${
              performance?.passed ? 'bg-green-100' : 'bg-red-100'
            }`}>
              <span className={`text-3xl font-bold ${
                performance?.passed ? 'text-green-600' : 'text-red-600'
              }`}>
                {attempt?.score ?? 0}%
              </span>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">{attempt?.exam_title}</h2>
            <p className="text-gray-600">{attempt?.category} • {modeLabel} mode</p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">{performance?.correct_count ?? 0}</div>
              <div className="text-sm text-gray-600">Correct</div>
            </div>
            <div className="text-center p-4 bg-red-50 rounded-lg">
              <div className="text-2xl font-bold text-red-600">{performance?.incorrect_count ?? 0}</div>
              <div className="text-sm text-gray-600">Incorrect</div>
            </div>
            <div className="text-center p-4 bg-yellow-50 rounded-lg">
              <div className="text-2xl font-bold text-yellow-600">{performance?.skipped_count ?? 0}</div>
              <div className="text-sm text-gray-600">Skipped</div>
            </div>
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{attempt?.total_questions ?? 0}</div>
              <div className="text-sm text-gray-600">Total</div>
            </div>
          </div>

          {/* Time Stats */}
          <div className="mt-4 text-center text-sm text-gray-600">
            Average time per question: {performance?.average_time_per_question ?? 0}s
          </div>

          {/* Pass/Fail */}
          <div className={`mt-4 p-4 rounded-lg text-center ${
            performance?.passed ? 'bg-green-100' : 'bg-red-100'
          }`}>
            <span className={`font-semibold ${
              performance?.passed ? 'text-green-700' : 'text-red-700'
            }`}>
              {performance?.passed ? '🎉 Congratulations! You passed!' : '📚 Keep studying! You can do better!'}
            </span>
          </div>
        </div>

        {/* Academic Breakdown */}
        {academic_breakdown && (
          <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Performance Breakdown</h3>
            
            {/* By Course */}
            {academic_breakdown.by_course && Object.keys(academic_breakdown.by_course).length > 0 && (
              <div className="mb-4">
                <h4 className="text-sm font-medium text-gray-700 mb-2">By Course</h4>
                <div className="space-y-2">
                  {Object.entries(academic_breakdown.by_course).map(([course, data]: [string, any]) => (
                    <div key={course} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <span className="text-sm text-gray-700">{course}</span>
                      <div className="flex items-center gap-2">
                        <div className="w-24 bg-gray-200 rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full ${data.accuracy >= 70 ? 'bg-green-500' : data.accuracy >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                            style={{ width: `${data.accuracy}%` }}
                          />
                        </div>
                        <span className="text-sm font-medium w-12 text-right">{data.accuracy}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* By Bloom Level */}
            {academic_breakdown.by_bloom_level && Object.keys(academic_breakdown.by_bloom_level).length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-2">By Cognitive Level</h4>
                <div className="space-y-2">
                  {Object.entries(academic_breakdown.by_bloom_level).map(([level, data]: [string, any]) => (
                    <div key={level} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <span className="text-sm text-gray-700">{level}</span>
                      <div className="flex items-center gap-2">
                        <div className="w-24 bg-gray-200 rounded-full h-2">
                          <div 
                            className={`h-2 rounded-full ${data.accuracy >= 70 ? 'bg-green-500' : data.accuracy >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                            style={{ width: `${data.accuracy}%` }}
                          />
                        </div>
                        <span className="text-sm font-medium w-12 text-right">{data.accuracy}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Question Review */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Question Review</h3>
            
            {/* Filter Tabs */}
            <div className="flex gap-2">
              {['all', 'correct', 'incorrect', 'skipped'].map((filter) => (
                <button
                  key={filter}
                  onClick={() => setResultFilter(filter as any)}
                  className={`px-3 py-1 text-sm rounded-full ${
                    resultFilter === filter
                      ? 'bg-primary text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {filter.charAt(0).toUpperCase() + filter.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {filteredQuestions.map((qr: any, index: number) => (
              <div 
                key={qr.question_id}
                className={`border rounded-lg p-4 ${
                  qr.student_answer?.answer_status === 'correct' ? 'border-green-200 bg-green-50' :
                  qr.student_answer?.answer_status === 'incorrect' ? 'border-red-200 bg-red-50' :
                  'border-gray-200 bg-gray-50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    qr.student_answer?.answer_status === 'correct' ? 'bg-green-500 text-white' :
                    qr.student_answer?.answer_status === 'incorrect' ? 'bg-red-500 text-white' :
                    'bg-gray-300 text-gray-600'
                  }`}>
                    {qr.student_answer?.answer_status === 'correct' ? '✓' :
                     qr.student_answer?.answer_status === 'incorrect' ? '✗' : '-'}
                  </div>
                  
                  <div className="flex-1">
                    <p className="font-medium text-gray-800 mb-2">
                      {qr.question_number || index + 1}. <MathText>{qr.question_text}</MathText>
                    </p>
                    
                    {/* Student's Answer */}
                    <div className="mb-2">
                      <span className="text-sm text-gray-600">Your answer: </span>
                      <span className={`font-medium ${
                        qr.student_answer?.is_correct ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {qr.student_answer?.selected_option_text ? <MathText>{qr.student_answer.selected_option_text}</MathText> : (qr.student_answer?.answer_text ? <MathText>{qr.student_answer.answer_text}</MathText> : 'Not answered')}
                      </span>
                    </div>
                    
                    {/* Correct Answer (shown after submission) */}
                    {!qr.student_answer?.is_correct && qr.correct_answer && (
                      <div className="mb-2">
                        <span className="text-sm text-gray-600">Correct answer: </span>
                        <span className="font-medium text-green-600">
                        {qr.correct_answer?.option_text ? <MathText>{qr.correct_answer.option_text}</MathText> : null}
                        </span>
                      </div>
                    )}
                    
                    {/* Explanation */}
                    {qr.explanation && (
                      <div className="mt-2 p-3 bg-blue-50 rounded-lg">
                        <p className="text-sm text-blue-800">
                          <strong>Explanation:</strong> {qr.explanation}
                        </p>
                      </div>
                    )}
                    
                    {/* Time spent */}
                    {qr.student_answer?.time_spent_seconds > 0 && (
                      <div className="mt-2 text-xs text-gray-500">
                        Time spent: {qr.student_answer.time_spent_seconds}s
                      </div>
                    )}

                    {/* Answer change history */}
                    {qr.student_answer?.answer_change_count > 0 && (
                      <div className="mt-2 p-2 bg-yellow-50 rounded-lg">
                        <p className="text-xs text-yellow-700">
                          <strong>Answer changed {qr.student_answer.answer_change_count} time(s)</strong>
                          {qr.student_answer.initial_selected_option_text && (
                            <span> • Initially selected: {qr.student_answer.initial_selected_option_text}</span>
                          )}
                        </p>
                      </div>
                    )}

                    {/* Academic tags */}
                    <div className="flex flex-wrap gap-2 mt-2">
                      {qr.academic_alignment?.course_name && (
                        <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded">
                          {qr.academic_alignment.course_name}
                        </span>
                      )}
                      {qr.academic_alignment?.topic_name && (
                        <span className="px-2 py-0.5 bg-purple-100 text-purple-700 text-xs rounded">
                          {qr.academic_alignment.topic_name}
                        </span>
                      )}
                      {qr.metadata?.bloom_level && (
                        <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded">
                          {qr.metadata.bloom_level}
                        </span>
                      )}
                      {qr.metadata?.difficulty && (
                        <span className="px-2 py-0.5 bg-orange-100 text-orange-700 text-xs rounded">
                          {qr.metadata.difficulty}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4 mt-6">
          <button
            onClick={() => router.push('/student/exam')}
            className="flex-1 px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
          >
            Back to Exams
          </button>
          <button
            onClick={() => router.push('/student/performance')}
            className="flex-1 px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
          >
            View Full Performance
          </button>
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
