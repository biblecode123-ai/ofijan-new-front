import Link from "next/link";
import {
  ArrowRight,
  BookOpen as StudyIcon,
  FileCheck as TestIcon,
  Gamepad2 as GameIcon,
} from "lucide-react";

export default function HomeModeCards() {
  return (
    <div className="mb-20">
      <div className="text-center mb-12">
        <h2 className="text-4xl font-extrabold text-gray-900 mb-4 bg-gradient-to-r from-gray-900 to-[#594fb6] bg-clip-text text-transparent">
          Choose Your Mode
        </h2>
        <p className="text-gray-600 text-xl font-medium">Pick the exam style that works best for you</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <Link
          href="/exams"
          className="group relative bg-gradient-to-br from-blue-600 via-blue-700 to-blue-800 p-10 rounded-3xl text-white hover:shadow-2xl transition-all duration-300 overflow-hidden"
        >
          <div className="relative z-10">
            <StudyIcon className="w-16 h-16 opacity-90 mx-auto mb-6 group-hover:scale-110 transition-transform" />
            <h3 className="text-2xl font-bold mb-3">Study Mode</h3>
            <p className="text-blue-100 mb-6 text-lg leading-relaxed">
              Learn at your own pace with instant feedback and detailed explanations
            </p>
            <span className="inline-flex items-center gap-2 font-semibold text-lg">
              Start Studying <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-transform" />
            </span>
          </div>
        </Link>
        <Link
          href="/exams"
          className="group relative bg-gradient-to-br from-emerald-600 via-emerald-700 to-emerald-800 p-10 rounded-3xl text-white hover:shadow-2xl transition-all duration-300 overflow-hidden"
        >
          <div className="relative z-10">
            <TestIcon className="w-16 h-16 opacity-90 mx-auto mb-6 group-hover:scale-110 transition-transform" />
            <h3 className="text-2xl font-bold mb-3">Test Mode</h3>
            <p className="text-emerald-100 mb-6 text-lg leading-relaxed">
              Timed exams that simulate real test conditions to build your confidence
            </p>
            <span className="inline-flex items-center gap-2 font-semibold text-lg">
              Take a Test <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-transform" />
            </span>
          </div>
        </Link>
        <Link
          href="/exams"
          className="group relative bg-gradient-to-br from-purple-600 via-purple-700 to-purple-800 p-10 rounded-3xl text-white hover:shadow-2xl transition-all duration-300 overflow-hidden"
        >
          <div className="relative z-10">
            <GameIcon className="w-16 h-16 opacity-90 mx-auto mb-6 group-hover:scale-110 transition-transform" />
            <h3 className="text-2xl font-bold mb-3">Gaming Mode</h3>
            <p className="text-purple-100 mb-6 text-lg leading-relaxed">
              Earn points, build streaks, and unlock achievements while you learn
            </p>
            <span className="inline-flex items-center gap-2 font-semibold text-lg">
              Play Now <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-transform" />
            </span>
          </div>
        </Link>
      </div>
    </div>
  );
}
