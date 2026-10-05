"use client";

import { useState, useEffect } from 'react';
import { Search, Gamepad2 } from 'lucide-react';
import ExamCard from '@shared/components/ExamCard';
import StudentLayout from '@shared/components/StudentLayout';
import { apiClient } from '@shared/lib/apiClient';

export default function GamingDashboard() {
  const [searchTerm, setSearchTerm] = useState('');
  const [exams, setExams] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchExams = async () => {
      try {
        const res = await apiClient.student.getExams();
        // Option to filter by category if there's a specific gaming distinction,
        // otherwise default to all real exams as available for gaming mode
        setExams(res.data || []);
      } catch (err) {
        // Gaming exams fetch failed - UI will show empty state
      } finally {
        setIsLoading(false);
      }
    };
    fetchExams();
  }, []);

  const gamingExams = exams;

  const filteredExams = gamingExams.filter((exam) => {
    return exam.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
           exam.topic.toLowerCase().includes(searchTerm.toLowerCase());
  });

  return (
    <StudentLayout>
      <div className="py-2">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-8 p-8 bg-linear-to-br from-primary to-rose-700 rounded-2xl text-white">
            <div className="flex items-center gap-4 mb-4">
              <div className="p-3 bg-card-bg/20 rounded-xl backdrop-blur-sm">
                <Gamepad2 className="w-8 h-8" />
              </div>
              <div>
                <h1 className="text-3xl font-bold mb-2">Gaming Mode</h1>
                <p className="text-white/80">Learn while having fun! Earn points, keep your streak alive, and climb the leaderboard.</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
            <h2 className="text-xl font-semibold text-black">Available Games ({filteredExams.length})</h2>
            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search games..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-primary focus:ring-primary/20 focus:border-primary"
              />
            </div>
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20">   
              <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
              <p className="text-xl text-gray-500 font-medium">Loading games...</p>
            </div>
          ) : filteredExams.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredExams.map((exam) => (
                <ExamCard key={exam.id} exam={exam} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 bg-card-bg rounded-xl border border-gray-200">
              <Gamepad2 className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-black mb-2">No games found</h3>
              <p className="text-gray-600">Try adjusting your search terms</p>
            </div>
          )}
        </div>
      </div>
    </StudentLayout>
  );
}

