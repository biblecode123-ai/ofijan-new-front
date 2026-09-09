import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Clock, ArrowLeft } from 'lucide-react';
import Navbar from '@shared/components/Navbar';
import { useExamEngine } from '@shared/hooks/useExamEngine';
import ProtectedExamShell from '@shared/components/ProtectedExamShell';
import { useAuth } from '@shared/contexts/AuthContext';
import QuestionFeedbackButton from '@shared/components/QuestionFeedbackButton';
import ExamFeedbackModal from '@shared/components/ExamFeedbackModal';
import PremiumPromoModal from '@shared/components/PremiumPromoModal';
import { usePremiumPromo } from '@shared/hooks/usePremiumPromo';

export default function TestMode() {
  const { id } = useParams();
  const examId = Array.isArray(id) ? id[0] : id;
  
  const {
    exam,
    questions,
    isLoading,
    error,
    currentQuestionIndex,
    answers,
    timeLeft,
    currentQuestion,
    startExam,
    selectAnswer,
    nextQuestion,
    prevQuestion,
    jumpToQuestion,
    submitExam,
  } = useExamEngine({ examId: examId as string, mode: 'test' });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const { showPromo, dismissPromo } = usePremiumPromo();
  const { user } = useAuth();

  useEffect(() => {
    if (exam && !isLoading) {
      startExam();
    }
  }, [exam, isLoading, startExam]);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      await submitExam();
      setShowFeedbackModal(true);
    } catch (e) {
      console.error("Submission failed:", e);
      alert("Failed to submit exam. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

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

  if (error || !exam || !currentQuestion || questions.length === 0) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Navbar isLoggedIn={true} userRole="student" />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-xl text-gray-600 mb-4">{error || "No questions available for this exam"}</p>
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

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar isLoggedIn={true} userRole="student" />

      <main className="flex-1 py-8">
        <ProtectedExamShell identifier={`STU-${user?.id ?? 'guest'} · EX-${examId}`} enabled={true}>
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
                  <QuestionFeedbackButton questionId={currentQuestion.id as number} />
                </div>

                {/* Multiple Choice */}
                {(currentQuestion.type === 'multiple-choice' || currentQuestion.type === 'multiple_choice' || currentQuestion.type === 'mcq') && currentQuestion.options && (
                  <div className="space-y-3">
                    {currentQuestion.options.map((option: any, index: number) => (
                      <label
                        key={index}
                        className={`w-full p-4 text-left border-2 rounded-lg transition flex items-center gap-4 ${
                          answers[currentQuestion.id] === index
                            ? 'border-primary bg-primary/5'
                            : 'border-gray-300 hover:border-primary'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`question-${currentQuestion.id}`}
                          value={index}
                          checked={answers[currentQuestion.id] === index}
                          onChange={() => selectAnswer(currentQuestion.id, index)}
                          className="h-5 w-5 text-primary border-gray-300 focus:ring-primary"
                        />
                        <span className="text-black">{String(option)}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Navigation */}
              <div className="flex gap-4">
                <button
                  onClick={prevQuestion}
                  disabled={currentQuestionIndex === 0}
                  className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-black rounded-lg font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                {currentQuestionIndex < questions.length - 1 ? (
                  <button
                    onClick={nextQuestion}
                    className="flex-1 px-6 py-3 bg-primary hover:bg-primary-dark text-white rounded-lg font-semibold transition"
                  >
                    Next
                  </button>
                ) : (
                    <button
                      onClick={handleSubmit}
                      disabled={isSubmitting}
                      className="flex-1 px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold transition disabled:opacity-50"
                    >
                      {isSubmitting ? 'Submitting...' : 'Submit Test'}
                    </button>
                )}
              </div>
            </div>

            {/* Sidebar - Question Navigator */}
            <div className="lg:col-span-1">
              <div className="bg-card-bg border border-gray-200 rounded-xl p-6 sticky top-6">
                <h3 className="font-semibold text-black mb-4">Questions</h3>
                <div className="grid grid-cols-5 lg:grid-cols-4 gap-2">
                  {questions.map((q, index) => (
                    <button
                      key={index}
                      onClick={() => jumpToQuestion(index)}
                      className={`w-10 h-10 rounded-lg font-semibold transition ${
                        currentQuestionIndex === index
                          ? 'bg-primary text-white'
                          : answers[q.id] !== undefined
                          ? 'bg-green-100 text-green-700 border border-green-300'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {index + 1}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
        </ProtectedExamShell>
      </main>
      
      {showFeedbackModal && (
        <ExamFeedbackModal
          examId={examId as string}
          examTitle={exam.name}
          onClose={() => setShowFeedbackModal(false)}
          onSubmitted={() => setShowFeedbackModal(false)}
        />
      )}
      {showPromo && <PremiumPromoModal onClose={dismissPromo} />}
    </div>
  );
}




