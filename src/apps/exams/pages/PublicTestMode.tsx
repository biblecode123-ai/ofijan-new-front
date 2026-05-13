"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Clock, CheckCircle, XCircle, Flag, AlertCircle } from 'lucide-react';
import { useRouter, usePathname, useParams, useSearchParams } from 'next/navigation';
import { apiClient } from '@shared/lib/apiClient';

interface PublicTestModeProps {
  examId?: string;
}

export default function PublicTestMode({ examId = "" }: PublicTestModeProps) {
  const propExamId = examId;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const mode = searchParams?.get?.('mode') || '';
  const isStudyMode = mode === 'study';
  
  const isStudent = pathname.startsWith("/student");
  const basePath = isStudent ? "/student/exam" : "/exams";
  
  const params = useParams() as any;
  const routerExamId = params?.id || params?.examId;
  const resolvedExamId = routerExamId || propExamId;
  
  const [exam, setExam] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [limitExceeded, setLimitExceeded] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);

  const [examState, setExamState] = useState<'details' | 'testing' | 'results'>(
    mode === 'test' || mode === 'study' || mode === 'game' 
      ? 'testing' 
      : 'details'
  );
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<{ [key: number]: number | string }>({});
  const [flagged, setFlagged] = useState<{ [key: number]: boolean }>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [showLoginModal, setShowLoginModal] = useState(false);

  const QUESTION_LIMIT = 10;

  useEffect(() => {
    const fetchExamData = async () => {
      if (!resolvedExamId) return;
      try {
        setIsLoading(true);
        const [examRes, questionsRes] = await Promise.allSettled([
           apiClient.exam.getById(resolvedExamId),
           apiClient.exam.getQuestions(resolvedExamId)
        ]);
        
        if (examRes.status === 'fulfilled') {
          const examData = (examRes.value as any)?.exam || (examRes.value as any)?.data || examRes.value;
          setExam(examData);
          if (!isStudyMode && (examData?.duration || examData?.total_time)) {
            setTimeLeft((examData.duration || examData.total_time) * 60);
          }
        }
        
        if (questionsRes.status === 'fulfilled') {
          const qValue = questionsRes.value as any;
          const questionsData = qValue?.questions || qValue?.data || (Array.isArray(qValue) ? qValue : []);
          
          if (Array.isArray(questionsData)) {
            const mappedQuestions = questionsData.map((qItem: any, index: number) => {
              const q = qItem.question || qItem;
              const rawOptions = q.options || qItem.options || [];
              const normalizedOptions = Array.isArray(rawOptions) 
                ? rawOptions.map((opt: any) => typeof opt === 'object' ? (opt.option_text || opt.text || '') : String(opt))
                : [];

              return {
                id: q.id || qItem.id || index,
                question: q.question_text || q.question || 'No question text',
                options: normalizedOptions,
                correctAnswer: typeof q.correct_answer !== 'undefined' ? q.correct_answer : (q.correctAnswer || 0),
                explanation: q.explanation || qItem.explanation || 'No explanation provided.',
                points: Number(q.points || qItem.points || 1)
              };
            });
            setQuestions(mappedQuestions);
          }

          if (qValue?.error) {
            const errorStr = String(qValue.error).toLowerCase();
            if (errorStr.includes('unauthenticated')) setAuthRequired(true);
            else if (errorStr.includes('limit') || errorStr.includes('403')) setLimitExceeded(true);
          }
        }
        setIsLoading(false);
      } catch (error) {
        console.error("Error in fetchExamData:", error);
        setIsLoading(false);
      }
    };
    fetchExamData();
  }, [resolvedExamId]);

  const navigateToQuestion = (index: number) => {
    if (index >= QUESTION_LIMIT && (!isStudent || limitExceeded)) {
      setShowLoginModal(true);
      return;
    }
    setCurrentQuestionIndex(index);
    if (isStudyMode) {
      setShowFeedback(answers[index] !== undefined);
    }
  };

  useEffect(() => {
    if (examState === 'testing' && timeLeft > 0 && !isStudyMode) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (examState === 'testing' && timeLeft === 0 && !isStudyMode && exam) {
      handleSubmit();
    }
  }, [timeLeft, examState, isStudyMode, exam]);

  const handleAnswer = (answer: string | number) => {
    if (isStudyMode && showFeedback) return;
    setAnswers({ ...answers, [currentQuestionIndex]: answer });
    if (isStudyMode) setShowFeedback(true);
  };

  const toggleFlag = () => {
    setFlagged({ ...flagged, [currentQuestionIndex]: !flagged[currentQuestionIndex] });
  };

  const handleSubmit = async () => {
    setExamState('results');
    if (isStudent && exam?.id) {
       try {
         const formattedAnswers = Object.entries(answers).map(([index, value]) => {
           const question = questions[parseInt(index)];
           return {
             question_id: question.id,
             selected_option_id: typeof value === 'number' ? value : undefined,
             answer_text: typeof value === 'string' ? value : undefined
           };
         });
         const submissionPayload = {
            answers: formattedAnswers,
            time_taken: (exam.duration || 60) * 60 - timeLeft
         };
         const attemptId = (window as any)._currentAttemptId || exam.id;
         await apiClient.student.finishExamAttempt(attemptId, submissionPayload);
       } catch (e) {
         console.warn("Failed to silently sync results", e);
       }
    }
  };

  const calculateScore = () => {
    if (!questions || questions.length === 0) return 0;
    return questions.reduce((score, q, index) => {
      return answers[index] === q.correctAnswer ? score + (q.points || 1) : score;
    }, 0);
  };

  const totalPoints = questions?.reduce((sum, q) => sum + (q.points || 1), 0) || 0;
  const score = calculateScore();
  const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (isLoading) {
    return (
      <div className="flex flex-col bg-gray-50 flex-1 min-h-screen items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-xl text-gray-500 font-medium">Loading Exam...</p>
      </div>
    );
  }

  if (!exam || questions.length === 0) {
    return (
      <div className="flex flex-col bg-gray-50 min-h-screen items-center justify-center p-4">
        <div className="text-center max-w-2xl">
          {limitExceeded ? (
            <div className="mb-6">
              <div className="text-red-500 mb-4 inline-flex p-3 rounded-full bg-red-100">
                <AlertCircle className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">Daily Limit Reached</h2>
              <p className="text-gray-600 mb-6">You have exceeded your daily practice limit.</p>
              <Link href="/pricing" className="px-6 py-3 bg-primary text-white font-bold rounded-lg shadow-md">Upgrade to Premium</Link>
            </div>
          ) : (
            <p className="text-xl text-gray-600 mb-6">{authRequired ? 'A free account is required.' : 'No questions available.'}</p>
          )}
          <Link href={basePath} className="px-6 py-3 bg-gray-200 text-gray-800 font-medium rounded-lg">Back to Exams</Link>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];

  if (examState === 'details') {
    return (
      <div className="flex flex-col bg-gray-50 min-h-screen p-4 py-12 items-center">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 max-w-3xl w-full">
          <h2 className="text-2xl font-bold text-center mb-8">{exam.name || exam.exam_title}</h2>
          <div className="bg-gray-50 border rounded-lg p-8 text-center mb-8">
            <p className="text-gray-600 font-semibold mb-2">Questions</p>
            <p className="text-3xl font-bold">{questions.length}</p>
          </div>
          <div className="flex gap-4">
            <button onClick={() => setExamState('testing')} className="flex-1 py-4 bg-primary text-white font-bold rounded-lg text-lg">Start Exam</button>
            <button onClick={() => router.push('/login')} className="flex-1 py-4 border-2 border-primary text-primary font-bold rounded-lg text-lg">Login</button>
          </div>
        </div>
      </div>
    );
  }

  if (examState === 'results') {
    return (
      <div className="flex flex-col bg-gray-50 min-h-screen p-4 py-12 items-center">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 max-w-4xl w-full text-center">
          <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-6" />
          <h2 className="text-3xl font-bold mb-8">Exam Completed!</h2>
          <div className="flex justify-center gap-12 mb-8">
            <div><p className="text-gray-500">Score</p><p className="text-2xl font-bold text-primary">{score} / {totalPoints}</p></div>
            <div><p className="text-gray-500">Percentage</p><p className="text-2xl font-bold">{percentage}%</p></div>
          </div>
          <Link href={basePath} className="text-primary font-bold hover:underline">Return to Exams</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 flex flex-col min-h-screen relative">
      {showLoginModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-xl p-8 max-w-md w-full text-center">
            <h3 className="text-xl font-bold mb-6">Login to see more questions!</h3>
            <div className="flex gap-4">
              <Link href="/login" className="flex-1 py-3 bg-primary text-white font-bold rounded-lg">Login</Link>
              <button onClick={() => setShowLoginModal(false)} className="flex-1 py-3 bg-gray-200 text-gray-800 font-bold rounded-lg">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {!isStudyMode && (
        <div className="bg-white border-b py-3 text-center sticky top-0 z-10 shadow-sm">
          <div className="inline-flex items-center gap-2 border rounded-lg px-4 py-1.5 font-medium">
            <Clock className="w-4 h-4" /> Time left: {formatTime(timeLeft)}
          </div>
        </div>
      )}

      <div className="flex-1 max-w-7xl mx-auto w-full px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-2 bg-gray-100 rounded-lg p-4 h-fit">
          <h2 className="font-bold mb-4">Question {currentQuestionIndex + 1}/{questions.length}</h2>
          <button onClick={toggleFlag} className="flex items-center gap-2 text-sm font-medium text-primary">
            <Flag className={`w-4 h-4 ${flagged[currentQuestionIndex] ? 'fill-primary' : ''}`} />
            {flagged[currentQuestionIndex] ? 'Unflag' : 'Flag'}
          </button>
        </div>

        <div className="lg:col-span-7 bg-[#E8F4F8]/50 p-8 rounded-xl border border-blue-100 min-h-[500px]">
          {currentQuestion && (
            <>
              <h3 className="text-xl text-gray-800 mb-8 font-medium">{currentQuestion.question}</h3>
              <div className="space-y-4">
                {currentQuestion.options.map((option: any, index: number) => {
                  const letter = String.fromCharCode(65 + index);
                  const isSelected = answers[currentQuestionIndex] === index;
                  const isCorrect = index === currentQuestion.correctAnswer;
                  
                  let optionClass = "w-full text-left flex items-center gap-4 p-4 rounded-xl border transition-all ";
                  if (showFeedback && isStudyMode) {
                    if (isCorrect) optionClass += "bg-green-50 border-green-500 text-green-900 ";
                    else if (isSelected) optionClass += "bg-red-50 border-red-500 text-red-900 ";
                    else optionClass += "bg-white border-gray-200 opacity-60 ";
                  } else {
                    optionClass += isSelected ? "bg-primary/5 border-primary text-primary " : "bg-white border-gray-200 hover:border-primary/50 ";
                  }

                  return (
                    <button key={index} onClick={() => handleAnswer(index)} disabled={showFeedback && isStudyMode} className={optionClass}>
                      <span className="w-8 h-8 rounded-full border flex items-center justify-center font-bold flex-shrink-0">{letter}</span>
                      <span className="flex-1">{option}</span>
                      {showFeedback && isStudyMode && isCorrect && <CheckCircle className="w-6 h-6 text-green-500" />}
                      {showFeedback && isStudyMode && isSelected && !isCorrect && <XCircle className="w-6 h-6 text-red-500" />}
                    </button>
                  );
                })}
              </div>

              {showFeedback && isStudyMode && (
                <div className="mt-8 p-6 bg-white rounded-xl border-l-4 border-primary shadow-sm animate-in fade-in slide-in-from-top-2">
                  <h4 className="font-bold text-primary mb-2">Explanation</h4>
                  <p className="text-gray-700 leading-relaxed">{currentQuestion.explanation}</p>
                </div>
              )}
            </>
          )}

          <div className="mt-12 flex justify-between gap-4">
            <button onClick={() => navigateToQuestion(currentQuestionIndex - 1)} disabled={currentQuestionIndex === 0} className="px-6 py-2 rounded-lg font-bold border border-gray-300 disabled:opacity-50">Previous</button>
            {currentQuestionIndex === questions.length - 1 ? (
              <button onClick={handleSubmit} className="px-8 py-2 bg-primary text-white font-bold rounded-lg">Finish</button>
            ) : (
              <button onClick={() => navigateToQuestion(currentQuestionIndex + 1)} className="px-8 py-2 bg-white border border-primary text-primary font-bold rounded-lg">Next</button>
            )}
          </div>
        </div>

        <div className="lg:col-span-3">
          <div className="bg-white rounded-xl border p-6 shadow-sm">
            <h3 className="font-bold mb-4 text-center pb-4 border-b">Exam Navigation</h3>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((_, idx) => {
                const isActive = currentQuestionIndex === idx;
                const isAnswered = answers[idx] !== undefined;
                const isFlagged = flagged[idx];
                let btnClass = "w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm transition-all ";
                if (isActive) btnClass += "bg-primary text-white shadow-lg scale-110 ";
                else if (isFlagged) btnClass += "bg-red-50 text-red-600 border-2 border-red-200 ";
                else if (isAnswered) btnClass += "bg-gray-100 text-gray-800 border ";
                else btnClass += "bg-white text-gray-400 border hover:border-primary/50 ";
                return <button key={idx} onClick={() => navigateToQuestion(idx)} className={btnClass}>{idx + 1}</button>;
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
