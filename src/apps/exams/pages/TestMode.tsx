import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Clock, FileText, ArrowLeft, CheckCircle } from 'lucide-react';
import Navbar from '@shared/components/Navbar';
import { apiClient } from '@shared/lib/apiClient';
import QuestionFeedbackButton from '@shared/components/QuestionFeedbackButton';
import ExamFeedbackModal from '@shared/components/ExamFeedbackModal';
import PremiumPromoModal from '@shared/components/PremiumPromoModal';
import { usePremiumPromo } from '@shared/hooks/usePremiumPromo';

export default function TestMode() {
  const { id } = useParams();
  const examId = Array.isArray(id) ? id[0] : id;
  const navigate = useRouter();
  
  const [exam, setExam] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const parseCorrectAnswerIndex = (rawAnswer: any, options: any[]): number => {
    if (typeof rawAnswer === 'number' && Number.isInteger(rawAnswer)) {
      return rawAnswer;
    }

    if (typeof rawAnswer === 'string') {
      const normalized = rawAnswer.trim().toLowerCase();
      if (/^\d+$/.test(normalized)) {
        return Number(normalized);
      }

      const letterMap: Record<string, number> = { a: 0, b: 1, c: 2, d: 3 };
      const letterMatch = normalized.match(/option\s*([a-d])|^([a-d])$/);
      if (letterMatch) {
        return letterMap[letterMatch[1] || letterMatch[2]] ?? 0;
      }

      const optionIndex = options.findIndex((opt: any) => {
        const text = typeof opt === 'string'
          ? opt
          : String(opt.option_text || opt.text || opt.label || opt.value || '');
        return text.trim().toLowerCase() === normalized;
      });

      if (optionIndex >= 0) {
        return optionIndex;
      }
    }

    return 0;
  };
  const [limitExceeded, setLimitExceeded] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<{ [key: number]: number | string }>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const { showPromo, dismissPromo, trackQuestionAttempt } = usePremiumPromo();

  useEffect(() => {
    const fetchExam = async () => {
      try {
        if (!examId) return;
        setIsLoading(true);
        
        const [examRes, questionsRes] = await Promise.allSettled([
          apiClient.student.getExam(examId),
          apiClient.student.getExamQuestions(examId)
        ]);
        
        // 1. Handle Exam
        if (examRes.status === 'fulfilled') {
          const eVal = examRes.value as any;
          const examData = eVal?.data || eVal?.exam || eVal;
          setExam(examData);
          if (examData?.duration || examData?.total_time) {
            setTimeLeft((examData.duration || examData.total_time) * 60);
          }
        }
        
        // 2. Handle Questions
        if (questionsRes.status === 'fulfilled') {
          const qVal = questionsRes.value as any;
          if (qVal?.error) {
            setLimitExceeded(true);
          }
          
          const rawQuestions = qVal?.data || qVal?.questions || (Array.isArray(qVal) ? qVal : []);
          if (Array.isArray(rawQuestions)) {
            const mapped = rawQuestions.map((qItem: any, index: number) => {
              const q = qItem.question || qItem;
              const rawOptions = q.options || qItem.options || [];
              const normalizedOptions = Array.isArray(rawOptions)
                ? rawOptions.map((opt: any) => typeof opt === 'object' ? (opt.option_text || opt.text || '') : String(opt))
                : [];
                
              return {
                id: q.id || qItem.id || index,
                question: String(q.question_text || q.question || 'No question text'),
                options: normalizedOptions,
                type: q.question_type || q.type || 'multiple-choice',
                correctAnswer: parseCorrectAnswerIndex(
                  q.correct_answer !== undefined ? q.correct_answer : (q.correctAnswer ?? 0),
                  normalizedOptions
                ),
                points: q.points || 1
              };
            });
            setQuestions(mapped);
          }
        }
      } catch (e) {
        console.error('Failed to load exam', e);
      } finally {
        setIsLoading(false);
      }
    };
    fetchExam();
   }, [examId]);

  useEffect(() => {
    if (timeLeft > 0 && !isSubmitted && !isLoading) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0 && !isSubmitted && !isLoading && exam) {
      handleSubmit();
    }
  }, [timeLeft, isSubmitted, isLoading, exam]);

  if (limitExceeded && currentQuestionIndex >= 10) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Navbar isLoggedIn={true} userRole="student" />
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="bg-card-bg rounded-xl shadow-sm border border-red-100 p-8 max-w-md w-full text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Clock className="w-8 h-8 text-red-600" />
            </div>
            <h2 className="text-2xl font-bold text-text-main mb-2">Daily Limit Reached</h2>
            <p className="text-gray-600 mb-6">
              You've exhausted your daily practice limit. Upgrade to premium for unlimited access to all exams and features.
            </p>
            <div className="space-y-3">
              <Link
                href="/student/dashboard"
                className="block w-full py-3 bg-primary hover:bg-primary-dark text-white rounded-lg transition font-medium"
              >
                Upgrade to Premium
              </Link>
              <Link
                href="/student/exam"
                className="block w-full py-3 bg-card-bg border-2 border-gray-200 text-gray-700 hover:bg-gray-50 rounded-lg transition font-medium"
              >
                Back to Exams
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Navbar isLoggedIn={true} userRole="student" />
        <div className="flex-1 flex items-center justify-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        </div>
      </div>
    );
  }

  if (!exam || questions.length === 0) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Navbar isLoggedIn={true} userRole="student" />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-xl text-gray-600 mb-4">No questions available for this exam</p>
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

  const currentQuestion = questions[currentQuestionIndex];
  
  const handleSelectAnswer = (answer: number | string) => {
    setAnswers({ ...answers, [currentQuestionIndex]: answer });
    // Only track if this is a new answer (not changing an existing one)
    if (answers[currentQuestionIndex] === undefined) {
      trackQuestionAttempt();
    }
  };

  const handleSubmit = () => {
    setIsSubmitted(true);
    setShowResults(true);
    setShowFeedbackModal(true);
  };

  const calculateResults = () => {
    let correct = 0;
    questions.forEach((question, index) => {
      if (answers[index] === question.correctAnswer) {
        correct++;
      }
    });
    return {
      correct,
      incorrect: questions.length - correct,
      percentage: Math.round((correct / questions.length) * 100),
    };
  };

  const results = isSubmitted ? calculateResults() : null;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (showResults && results) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Navbar isLoggedIn={true} userRole="student" />
        <main className="flex-1 py-8">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-card-bg border border-gray-200 rounded-2xl p-8 text-center">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="w-10 h-10 text-green-600" />
              </div>
              
              <h1 className="text-3xl font-bold text-black mb-2">Test Complete!</h1>
              <p className="text-gray-600 mb-8">Here are your results</p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-gray-50 rounded-xl p-6">
                  <p className="text-sm text-gray-600 mb-2">Score</p>
                  <p className="text-3xl font-bold text-black">{results.percentage}%</p>
                </div>
                <div className="bg-green-50 rounded-xl p-6">
                  <p className="text-sm text-gray-600 mb-2">Correct</p>
                  <p className="text-3xl font-bold text-green-600">{results.correct}</p>
                </div>
                <div className="bg-red-50 rounded-xl p-6">
                  <p className="text-sm text-gray-600 mb-2">Incorrect</p>
                  <p className="text-3xl font-bold text-red-600">{results.incorrect}</p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <button
                  onClick={() => window.print()}
                  className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-black rounded-lg font-semibold transition"
                >
                  Download Results
                </button>
                <Link
                  href="/student/exam"
                  className="px-6 py-3 bg-primary hover:bg-primary-dark text-white rounded-lg font-semibold transition"
                >
                  Back to Exams
                </Link>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar isLoggedIn={true} userRole="student" />

      <main className="flex-1 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Main Content */}
            <div className="lg:col-span-3 space-y-6">
              {/* Header */}
              <div>
                <Link
                  href="/student/exam"
                  className="inline-flex items-center gap-2 text-gray-600 hover:text-primary mb-4"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back to Exams
                </Link>
                <h1 className="text-2xl font-bold text-black">{exam.name}</h1>
                <p className="text-gray-600">Test Mode</p>
              </div>

              {/* Timer */}
              <div className="bg-card-bg border border-gray-200 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-primary" />
                    <span className="font-semibold text-black">Time Remaining</span>
                  </div>
                  <span className={`text-2xl font-bold ${timeLeft < 300 ? 'text-red-600' : 'text-black'}`}>
                    {formatTime(timeLeft)}
                  </span>
                </div>
              </div>

              {/* Question */}
              <div className="bg-card-bg border border-gray-200 rounded-xl p-8">
                <div className="flex items-start justify-between mb-6">
                  <div>
                    <span className="text-sm text-gray-600">
                      Question {currentQuestionIndex + 1} of {questions.length}
                    </span>
                    <h2 className="text-xl font-semibold text-black mt-2">
                      {currentQuestion.question}
                    </h2>
                  </div>
                  <QuestionFeedbackButton questionId={currentQuestion.id} />
                </div>

                {/* Multiple Choice */}
                {(currentQuestion.type === 'multiple-choice' || currentQuestion.type === 'multiple_choice' || currentQuestion.type === 'mcq') && currentQuestion.options && (
                  <div className="space-y-3">
                    {currentQuestion.options.map((option: any, index: number) => (
                      <label
                        key={index}
                        className={`w-full p-4 text-left border-2 rounded-lg transition flex items-center gap-4 ${
                          answers[currentQuestionIndex] === index
                            ? 'border-primary bg-primary/5'
                            : 'border-gray-300 hover:border-primary'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`question-${currentQuestionIndex}`}
                          value={index}
                          checked={answers[currentQuestionIndex] === index}
                          onChange={() => handleSelectAnswer(index)}
                          className="h-5 w-5 text-primary border-gray-300 focus:ring-primary"
                        />
                        <span className="text-black">{String(option)}</span>
                      </label>
                    ))}
                  </div>
                )}

                {/* True/False */}
                {(currentQuestion.type === 'true-false' || currentQuestion.type === 'true_false') && (
                  <div className="space-y-3">
                    {['true', 'false'].map((option) => (
                      <button
                        key={option}
                        onClick={() => handleSelectAnswer(option)}
                        className={`w-full p-4 text-left border-2 rounded-lg transition ${
                          answers[currentQuestionIndex] === option
                            ? 'border-primary bg-primary/5'
                            : 'border-gray-300 hover:border-primary'
                        }`}
                      >
                        <span className="text-black capitalize">{String(option)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Navigation */}
              <div className="flex gap-4">
                <button
                  onClick={() => setCurrentQuestionIndex(Math.max(0, currentQuestionIndex - 1))}
                  disabled={currentQuestionIndex === 0}
                  className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-black rounded-lg font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                {currentQuestionIndex < questions.length - 1 ? (
                  <button
                    onClick={() => setCurrentQuestionIndex(currentQuestionIndex + 1)}
                    className="flex-1 px-6 py-3 bg-primary hover:bg-primary-dark text-white rounded-lg font-semibold transition"
                  >
                    Next
                  </button>
                ) : (
                  <button
                    onClick={handleSubmit}
                    className="flex-1 px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold transition"
                  >
                    Submit Test
                  </button>
                )}
              </div>
            </div>

            {/* Sidebar - Question Navigator */}
            <div className="lg:col-span-1">
              <div className="bg-card-bg border border-gray-200 rounded-xl p-6 sticky top-6">
                <h3 className="font-semibold text-black mb-4">Questions</h3>
                <div className="grid grid-cols-5 lg:grid-cols-4 gap-2">
                  {questions.map((_, index) => (
                    <button
                      key={index}
                      onClick={() => setCurrentQuestionIndex(index)}
                      className={`w-10 h-10 rounded-lg font-semibold transition ${
                        currentQuestionIndex === index
                          ? 'bg-primary text-white'
                          : answers[index] !== undefined
                          ? 'bg-green-100 text-green-700 border border-green-300'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {index + 1}
                    </button>
                  ))}
                </div>
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                    <div className="w-4 h-4 rounded bg-green-100 border border-green-300" />
                    <span>Answered</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <div className="w-4 h-4 rounded bg-gray-100" />
                    <span>Unanswered</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Exam Feedback Modal */}
      {showFeedbackModal && examId && (
        <ExamFeedbackModal
          examId={examId}
          examTitle={exam?.name}
          onClose={() => setShowFeedbackModal(false)}
          onSubmitted={() => setShowFeedbackModal(false)}
        />
      )}

      {/* Premium Promo Modal */}
      {showPromo && <PremiumPromoModal onClose={dismissPromo} />}
    </div>
  );
}




