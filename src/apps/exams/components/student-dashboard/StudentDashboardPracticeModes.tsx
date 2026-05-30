import Link from "next/link";
import { BookOpen, GraduationCap, Award } from "lucide-react";

export default function StudentDashboardPracticeModes() {
  return (
    <div className="mb-20">
      <div className="text-center mb-10">
        <h2 className="text-3xl font-extrabold text-gray-900 bg-gradient-to-r from-gray-900 to-[#594fb6] bg-clip-text text-transparent">Practice Modes</h2>
        <p className="text-gray-600 mt-1 text-lg font-medium">Choose how you want to study</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Link href="/student/exam" className="group bg-white rounded-2xl p-8 shadow-md hover:shadow-xl transition-all border border-gray-100 hover:border-[#594fb6] text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center mx-auto mb-5 group-hover:scale-110 transition-transform">
            <BookOpen className="w-8 h-8 text-[#594fb6]" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-[#594fb6]">Test Mode</h3>
          <p className="text-gray-500">Timed exam simulation with real exam conditions</p>
        </Link>
        <Link href="/student/exam" className="group bg-white rounded-2xl p-8 shadow-md hover:shadow-xl transition-all border border-gray-100 hover:border-[#594fb6] text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center mx-auto mb-5 group-hover:scale-110 transition-transform">
            <GraduationCap className="w-8 h-8 text-[#594fb6]" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-[#594fb6]">Study Mode</h3>
          <p className="text-gray-500">Learn at your own pace with instant feedback</p>
        </Link>
        <Link href="/student/leaderboard" className="group bg-white rounded-2xl p-8 shadow-md hover:shadow-xl transition-all border border-gray-100 hover:border-[#594fb6] text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center mx-auto mb-5 group-hover:scale-110 transition-transform">
            <Award className="w-8 h-8 text-[#594fb6]" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-[#594fb6]">Leaderboard</h3>
          <p className="text-gray-500">Compete with other students and track rankings</p>
        </Link>
      </div>
    </div>
  );
}
