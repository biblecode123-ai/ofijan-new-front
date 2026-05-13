"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Clock, CheckCircle, Flag, AlertCircle } from 'lucide-react';
import { mockExams, mockQuestions } from '@/app/data/mockData';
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
  const mode = searchParams.get('mode');
  const isStudyMode = mode === 'study';
  
  const isStudent = pathname.startsWith("/student");
  const basePath = isStudent ? "/student/exam" : "/exams";
  
  // Get examId: from React Router params (routes.tsx) -> from Next.js dynamic route props -> undefined
  const params = useParams() as any;
  const routerExamId = params?.id || params?.examId;
  const resolvedExamId = routerExamId || propExamId;
  
  if (!resolvedExamId && typeof window !== 'undefined') {
    // Only throw in browser, or handle gracefully
    console.error('examId is required');
  }
  
  const [exam, setExam] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);
  const [debugLog, setDebugLog] = useState<string>('');
  const [authRequired, setAuthRequired] = useState(false);
  const [authMessage, setAuthMessage] = useState('');
  const [limitExceeded, setLimitExceeded] = useState(false);

  const [examState, setExamState] = useState<'details' | 'testing' | 'results'>(
    mode === 'test' || mode === 'study' || mode === 'game' 
      ? 'testing' 
      : 'details'
  );
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<{ [key: number]: number | string }>({});
  const [flagged, setFlagged] = useState<{ [key: number]: boolean }>({});
  const [timeLeft, setTimeLeft] = useState(isStudyMode ? 9999 : 0);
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
        
        // 1. Handle Exam Response
        if (examRes.status === 'fulfilled') {
          const examData = (examRes.value as any)?.exam || (examRes.value as any)?.data || examRes.value;
          setExam(examData);
          if (!isStudyMode && (examData?.duration || examData?.total_time)) {
            setTimeLeft((examData.duration || examData.total_time) * 60);
          } else if (isStudyMode) {
            setTimeLeft(9999); // Large time for study mode
          }
        }
        
        // 2. Handle Questions Response
        if (questionsRes.status === 'fulfilled') {
          const qValue = questionsRes.value as any;
          const questionsData = qValue?.questions || qValue?.data || (Array.isArray(qValue) ? qValue : []);
          
          if (Array.isArray(questionsData)) {
            // Robust mapping of questions
            const mappedQuestions = questionsData.map((qItem: any, index: number) => {
              // The question object might be nested or flat
              const q = qItem.question || qItem;
              
              // Handle options (might be strings or objects)
              const rawOptions = q.options || qItem.options || [];
              const normalizedOptions = Array.isArray(rawOptions) 
                ? rawOptions.map((opt: any) => typeof opt === 'object' ? (opt.option_text || opt.text || '') : String(opt))
                : ['Option A', 'Option B', 'Option C', 'Option D'];

              return {
                id: q.id || qItem.id || index,
                question: typeof q.question_text === 'string' ? q.question_text : (typeof q.question === 'string' ? q.question : 'No question text provided'),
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
            if (errorStr.includes('unauthenticated')) {
              setAuthRequired(true);
              setAuthMessage('Login is required to access real exam questions.');
            } else if (errorStr.includes('limit') || errorStr.includes('403') || errorStr.includes('payment') || errorStr.includes('forbidden')) {
              setLimitExceeded(true);
            }
          }
        } else {
          console.warn('Questions fetch rejected:', questionsRes.reason);
          setDebugLog(String(questionsRes.reason));
        }

      } catch (error: any) {
        console.error("Error in fetchExamData:", error);
        setDebugLog(error.message || String(error));
      } finally {
        setIsLoading(false);
      }
    };
    fetchExamData();
  }, [resolvedExamId]);

  const navigateToQuestion = (targetIndex: number) => {
    if (targetIndex >= QUESTION_LIMIT && (!isStudent || limitExceeded)) {
      if (limitExceeded && isStudent) {
        setShowLoginModal(true); // You can also show a premium modal here if preferred
      } else {
        setShowLoginModal(true);
      }
      return;
    }
    setCurrentQuestionIndex(targetIndex);
  };

  useEffect(() => {
    if (examState === 'testing' && timeLeft > 0 && !isStudyMode) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (examState === 'testing' && timeLeft === 0 && !isStudyMode && exam) {
      handleSubmit();
    }
  }, [timeLeft, examState, isStudyMode, exam]);

  if (isLoading) {
    return (
      <div className="flex flex-col bg-gray-50 flex-1">
        <div className="flex-1 flex items-center justify-center py-20">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4 mx-auto"></div>
          <p className="text-xl text-gray-500 font-medium text-center">Loading Exam...</p>
        </div>
      </div>
    );
  }

  if (!exam || questions.length === 0) {
    return (
      <div className=" flex flex-col bg-gray-50">
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center max-w-2xl mx-auto p-4">
            {limitExceeded ? (
              <>
                <div className="text-red-500 mb-4 inline-flex justify-center p-3 rounded-full bg-red-100">
                  <AlertCircle className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-bold text-gray-800 mb-2">Daily Limit Reached</h2>
                <p className="text-xl text-gray-600 mb-6">
                  You have exceeded your daily practice limit of 3 exams per day.
                </p>
                 <div className="bg-primary/10 border border-primary/20 rounded-xl p-6 mb-6">
                   <h3 className="font-bold text-primary mb-2">Want to take unlimited exams?</h3>
                   <p className="text-primary text-sm mb-4">Upgrade to Premium to get unlimited access to all exams and features!</p>
                   <Link href="/pricing" className="inline-block px-6 py-3 bg-primary text-white font-bold rounded-lg transition hover:bg-primary-dark shadow-md">
                     Upgrade to Premium
                   </Link>
                 </div>
              </>
            ) : (
              <>
                <p className="text-xl text-gray-600 mb-6">
                  {authRequired ? 'A free account is required to access these questions.' : 'No questions available for this exam yet.'}
                </p>
                 {authRequired && (
                   <div className="flex flex-col items-center gap-4 mb-8">
                     <Link href="/login" className="px-8 py-3 bg-primary hover:bg-primary-dark text-white font-bold rounded-xl transition shadow-lg">
                       Login to Continue
                     </Link>
                     <Link href="/register" className="px-8 py-3 bg-white border-2 border-primary text-primary hover:bg-gray-50 font-bold rounded-xl transition">
                       Create Free Account
                     </Link>
                   </div>
                 )}
              </>
            )}
            
                          <Link href={basePath} className="inline-block px-6 py-3 bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium rounded-lg transition">
                Back to Exams
              </Link>
            </div>
          </div>
        </div>

    );
  }

  const currentQuestion = questions[currentQuestionIndex];

  const handleAnswer = (answer: string | number) => {
    setAnswers({ ...answers, [currentQuestionIndex]: answer });
  };

  const toggleFlag = () => {
    setFlagged({ ...flagged, [currentQuestionIndex]: !flagged[currentQuestionIndex] });
  };

  const handleSubmit = async () => {
    setExamState('results');
    
    if (isStudent && exam?.id) {
       try {
         // Transform answers from {[index]: value} to [{question_id, selected_option_id}]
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

  const totalPoints = questions && questions.length > 0 ? questions.reduce((sum, q) => sum + (q.points || 1), 0) : 0;
  const score = calculateScore();
  const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // --- DETAILS VIEW (Image 3) ---
  if (examState === 'details') {
    return (
      <div className=" flex flex-col bg-gray-50">
        
        <div className="flex-1 flex px-4 py-12 justify-center items-start">
          <div className="bg-card-bg rounded-xl shadow-sm border border-gray-200 p-8 max-w-3xl w-full mt-10">
            <h2 className="text-2xl font-bold text-center text-black mb-8">{exam.name}</h2>
            
            <div className="bg-gray-50 border border-gray-200 rounded-lg overflow-hidden mb-8">
              <div className="bg-gray-100 py-4 px-6 border-b border-gray-200 text-center font-semibold text-gray-700">
                Number of Questions
              </div>
              <div className="py-8 text-center text-3xl font-bold text-black">
                {questions.length}
              </div>
            </div>

            <div className="flex gap-4">
                <button 
                  onClick={async () => {
                    setExamState('testing');
                    if (isStudent && exam?.id) {
                       try {
                          const attemptRes = await apiClient.student.startExamAttempt(exam.id, { mode: 'test' });
                          if (attemptRes?.attempt?.id) {
                             // Store attempt ID for submission
                             (window as any)._currentAttemptId = attemptRes.attempt.id;
                          }
                       } catch (e) {
                          console.warn("Could not start official attempt tracker", e);
                       }
                    }
                  }}
                  className="flex-1 py-4 bg-primary hover:bg-primary-dark text-white font-bold rounded-lg transition text-lg"
                >
                  Test Myself
                </button>
                <button 
                  onClick={() => router.push('/login')}
                  className="flex-1 py-4 bg-card-bg border-2 border-primary text-primary hover:bg-gray-50 font-bold rounded-lg transition text-lg"
                >
                  Study More
                </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- RESULTS VIEW ---
  if (examState === 'results') {
    return (
      <div className=" flex flex-col bg-gray-50">
        
        <div className="flex-1 max-w-4xl mx-auto w-full px-4 py-12">
          <div className="bg-card-bg rounded-xl shadow-sm border border-gray-200 p-8 text-center">
            <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-6" />
            <h2 className="text-3xl font-bold text-black mb-2">Exam Completed!</h2>
            <div className="flex justify-center gap-8 mb-8 mt-6">
              <div>
                <p className="text-gray-500 mb-1">Score</p>
                <p className="text-2xl font-bold text-primary">{score} / {totalPoints}</p>
              </div>
              <div>
                <p className="text-gray-500 mb-1">Percentage</p>
                <p className="text-2xl font-bold text-black">{percentage}%</p>
              </div>
            </div>
            <div className="bg-primary/10 border border-primary/20 rounded-xl p-6 mb-6">
               <h3 className="font-bold text-primary mb-2">Want to see explanations and save your progress?</h3>
               <p className="text-primary text-sm mb-4">Sign up for free to access detailed analytics, save your exam history, and unlock all questions!</p>
               <Link href="/register" className="inline-block px-6 py-3 bg-primary text-white font-bold rounded-lg transition">
                 Create Free Account
               </Link>
             </div>
            <Link href={basePath} className="text-gray-500 hover:text-black">Return to Exams List</Link>
          </div>
        </div>
      </div>
    );
  }

  // --- TESTING VIEW (Image 4) ---
  return (
    <div className=" bg-gray-50 flex flex-col relative">
      
      
      {/* Question Limit Modal Overlay */}
      {showLoginModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={() => setShowLoginModal(false)}></div>
          <div className="bg-card-bg rounded-xl shadow-2xl p-8 max-w-lg w-full relative z-10 text-center flex flex-col items-center">
            <h3 className="text-xl text-gray-700 mb-8 whitespace-pre-line">{(limitExceeded && isStudent) ? "Daily limit reached! Upgrade to get unlimited access" : "Login to get the rest of the questions!"}</h3>
            <div className="flex gap-4 w-full max-w-xs justify-center mx-auto">
               <Link href={(limitExceeded && isStudent) ? "/pricing" : "/login"} className="flex-1 py-3 px-6 bg-primary-light hover:bg-primary text-white font-bold rounded-lg transition text-[15px]">
                   {(limitExceeded && isStudent) ? "Upgrade Now" : "Login Now"}
                 </Link>
               <button 
                 onClick={() => setShowLoginModal(false)}
                 className="flex-1 py-3 px-6 bg-gray-500 hover:bg-gray-600 text-white font-bold rounded-lg transition text-[15px]"
               >
                 Cancel
               </button>
             </div>
          </div>
        </div>
      )}

      {/* Timer Bar */}
      {!isStudyMode && (
        <div className="bg-card-bg border-b py-3 text-center sticky top-0 z-10">
          <div className="inline-flex items-center gap-2 border border-gray-300 rounded px-4 py-1.5 text-gray-800 font-medium">
            <Clock className="w-4 h-4 text-gray-600" />
            Time left {formatTime(timeLeft)} sec
          </div>
        </div>
      )}

      <div className="flex-1 max-w-7xl mx-auto w-full px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Col - Question Info */}
        <div className="lg:col-span-2 bg-gray-200 border-l-4 border-gray-400 p-4">
          <h2 className="text-xl font-bold text-gray-700 mb-2">Question {currentQuestionIndex + 1}/{questions.length}</h2>
          <button onClick={toggleFlag} className="text-primary-dark hover:text-primary font-medium text-sm flex items-center gap-1">
            <Flag className="w-4 h-4" /> 
            {flagged[currentQuestionIndex] ? 'Unflag Question' : 'Flag Question'}
          </button>
        </div>

        {/* Middle Col - Question Content */}
        <div className="lg:col-span-7 bg-[#E8F4F8] p-8 rounded min-h-[500px]">
          {currentQuestion ? (
            <>
              <h3 className="text-lg text-gray-800 mb-8 whitespace-pre-wrap">{String(currentQuestion.question || 'No question text')}</h3>
              
              <div className="space-y-4 max-w-2xl">
                {Array.isArray(currentQuestion.options) && currentQuestion.options.map((option: any, index: number) => {
                  const letter = String.fromCharCode(65 + index); // A, B, C, D
                  return (
                    <button
                      key={index}
                      onClick={() => handleAnswer(index)}
                      className="w-full text-left flex items-start gap-2 group"
                    >
                      <div className={`w-5 h-5 rounded-full border border-gray-400 mt-1 flex-shrink-0 flex items-center justify-center ${
                        answers[currentQuestionIndex] === index ? 'border-primary-dark bg-card-bg p-0.5' : ''
                      }`}>
                        {answers[currentQuestionIndex] === index && (
                          <div className="w-2.5 h-2.5 rounded-full bg-primary-dark" />
                        )}
                      </div>
                      <span className={`text-lg text-gray-700 hover:text-black ${answers[currentQuestionIndex] === index ? 'font-medium' : ''}`}>
                        {letter}. {String(option)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-gray-500">
               <AlertCircle className="w-12 h-12 mb-4 opacity-20" />
               <p>Question content is unavailable.</p>
            </div>
          )}

          {/* Navigation Buttons inside Middle pane */}
          <div className="mt-12 flex justify-between">
             <button
                onClick={() => navigateToQuestion(Math.max(0, currentQuestionIndex - 1))}
                disabled={currentQuestionIndex === 0}
                className="px-6 py-2 rounded font-medium bg-card-bg border border-gray-300 text-gray-700 disabled:opacity-50"
              >
                Previous
              </button>
              
              {currentQuestionIndex === questions.length - 1 ? (
                <button onClick={handleSubmit} className="px-6 py-2 rounded font-medium bg-primary text-white">
                  Finish Exam
                </button>
              ) : (
                <button
                  onClick={() => navigateToQuestion(Math.min(questions.length - 1, currentQuestionIndex + 1))}
                  className="px-6 py-2 rounded font-medium bg-card-bg border border-gray-300 text-gray-700"
                >
                  Next
                </button>
              )}
          </div>
        </div>

        {/* Right Col - Navigation Grid */}
        <div className="lg:col-span-3">
          <div className="text-right mb-4">
            <Link href="/login" className="text-sm font-bold text-primary hover:underline">
              Login for better experiance
            </Link>
          </div>
          
          <div className="bg-gray-100 border border-gray-200">
            <div className="bg-gray-200 py-3 text-center border-b border-gray-300 font-semibold text-gray-700">
               Exam Navigation
            </div>
            <div className="p-4 grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-2">
              {questions.map((_, idx) => {
                const isActive = currentQuestionIndex === idx;
                const isAnswered = answers[idx] !== undefined;
                const isFlagged = flagged[idx];
                
                let btnClass = "w-10 h-10 flex items-center justify-center border font-medium text-sm transition-colors ";
                
                 if (isActive) {
                    btnClass += "border-primary bg-primary/10 text-primary";
                 } else if (isFlagged) {
                   btnClass += "border-red-400 bg-red-50 text-red-600";
                } else if (isAnswered) {
                   btnClass += "border-gray-400 bg-gray-200 text-black";
                } else {
                   btnClass += "border-gray-300 bg-card-bg text-gray-600 hover:bg-gray-50";
                }

                return (
                  <button
                    key={idx}
                    onClick={() => navigateToQuestion(idx)}
                    className={btnClass}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}


