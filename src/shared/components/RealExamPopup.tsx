import { useState, useEffect } from 'react';
import { apiClient } from '@shared/lib/apiClient';
import { X } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function RealExamPopup() {
  const [exam, setExam] = useState<any>(null);
  const [show, setShow] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const checkRealExam = async () => {
      try {
        // Assume an endpoint to fetch available real exams exists or can be derived from dashboard/home
        const res = await apiClient.student.getDashboardStats();
        if (res.data?.available_real_exam) {
          setExam(res.data.available_real_exam);
          // Check if already dismissed in this session
          if (!sessionStorage.getItem('real_exam_popup_dismissed')) {
            setShow(true);
          }
        }
      } catch (e) {
        console.error("Failed to check real exam availability", e);
      }
    };
    checkRealExam();
  }, []);

  if (!show || !exam) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl relative">
        <button 
          onClick={() => { setShow(false); sessionStorage.setItem('real_exam_popup_dismissed', 'true'); }}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
        >
          <X className="w-5 h-5" />
        </button>
        <h2 className="text-xl font-bold text-gray-900 mb-2">REAL EXAM</h2>
        <p className="text-gray-600 mb-6">A Real Exam is currently available: {exam.exam_title}</p>
        <div className="flex gap-3">
          <button 
            onClick={() => { router.push(`/student/exam/${exam.id}/real-exam`); }}
            className="flex-1 bg-red-600 text-white font-bold py-3 rounded-lg hover:bg-red-700"
          >
            Enter Exam
          </button>
          <button 
            onClick={() => { setShow(false); sessionStorage.setItem('real_exam_popup_dismissed', 'true'); }}
            className="flex-1 bg-gray-100 text-gray-700 font-bold py-3 rounded-lg hover:bg-gray-200"
          >
            Later
          </button>
        </div>
      </div>
    </div>
  );
}
