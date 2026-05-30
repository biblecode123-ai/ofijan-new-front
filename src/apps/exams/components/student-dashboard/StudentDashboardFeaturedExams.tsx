import Link from "next/link";
import { ChevronRight, BookOpen } from "lucide-react";

interface StudentDashboardFeaturedExamsProps {
  featuredExams: any[];
}

export default function StudentDashboardFeaturedExams({ featuredExams }: StudentDashboardFeaturedExamsProps) {
  if (featuredExams.length === 0) return null;

  return (
    <div className="mb-20">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900">Featured Exams</h2>
        <p className="text-gray-500 mt-1">Most attempted and recommended for your level</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {featuredExams.map((exam: any) => (
          <div key={exam.id} className="bg-white rounded-2xl p-6 shadow-md hover:shadow-xl transition-all border border-gray-100 group">
            <div className="w-12 h-12 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <BookOpen className="w-6 h-6 text-[#594fb6]" />
            </div>
            <h3 className="font-bold text-gray-900 mb-3 line-clamp-2">{exam.name || exam.exam_title}</h3>
            <div className="flex items-center gap-4 text-gray-500 text-sm mb-4">
              <span>{exam.totalQuestions || exam.total_questions || 20} Questions</span>
            </div>
            <Link
              href={`/student/exam/${exam.id}`}
              className="w-full py-2.5 bg-[#594fb6] text-white rounded-xl font-bold text-sm hover:bg-[#4a3fa0] transition flex items-center justify-center gap-2"
            >
              Practice Now <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
