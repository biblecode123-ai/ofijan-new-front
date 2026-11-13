import Link from "next/link";
import {
  ArrowRight,
  BookOpen as StudyIcon,
  FileCheck as TestIcon,
  Gamepad2 as GameIcon,
  Sparkles,
  Zap,
  Trophy,
  Star,
  Flame,
} from "lucide-react";

export default function HomeModeCards() {
  return (
    <div className="mb-8 sm:mb-12 md:mb-16 lg:mb-20 px-2 sm:px-4 md:px-6 lg:px-8 relative">
      <div className="text-center mb-3 sm:mb-4 md:mb-6 lg:mb-8 relative z-10">
        <h2 className="text-base sm:text-lg md:text-xl lg:text-2xl xl:text-3xl font-extrabold text-gray-900 mb-1 sm:mb-2 md:mb-3 bg-gradient-to-r from-gray-900 via-[#594fb6] to-[#7c6fe6] bg-clip-text text-transparent animate-gradient">
          Choose Your Mode
        </h2>
        <p className="text-gray-600 text-xs sm:text-sm md:text-base lg:text-lg font-medium">Pick the exam style that works best for you</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 md:gap-8">
        <Link
          href="/exams"
          className="group relative bg-gradient-to-br from-blue-400 via-blue-500 to-blue-600 p-6 sm:p-8 md:p-10 rounded-2xl sm:rounded-3xl text-white hover:shadow-[0_30px_80px_rgba(59,130,246,0.5)] hover:-translate-y-2 transition-all duration-500 overflow-hidden border border-white/30"
        >
          {/* Animated background elements */}
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute -top-24 -right-24 w-48 h-46 bg-white/20 rounded-full blur-3xl animate-pulse" />
            <div className="absolute -bottom-24 -left-24 w-40 h-40 bg-blue-300/30 rounded-full blur-2xl animate-pulse delay-1000" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-30 bg-white/10 rounded-full blur-xl animate-pulse delay-500" />
            {/* Floating particles */}
            <div className="absolute top-10 left-10 w-2 h-2 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '0s' }} />
            <div className="absolute top-20 right-10 w-3 h-3 bg-white/30 rounded-full animate-bounce" style={{ animationDelay: '0.3s' }} />
            <div className="absolute bottom-20 left-20 w-2 h-2 bg-white/35 rounded-full animate-bounce" style={{ animationDelay: '0.6s' }} />
            <div className="absolute bottom-10 right-20 w-2 h-2 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '0.9s' }} />
          </div>
          
          <div className="relative z-10">
            <div className="relative inline-block mb-4 sm:mb-6">
              <div className="absolute inset-0 bg-white/30 rounded-2xl blur-2xl animate-pulse" />
              <div className="absolute -top-3 -right-3">
                <Star className="w-6 h-6 text-yellow-300 animate-spin" />
              </div>
              <StudyIcon className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 opacity-90 mx-auto mb-4 sm:mb-6 group-hover:scale-110 group-hover:rotate-6 transition-transform duration-300 relative" />
            </div>
            <h3 className="text-lg sm:text-xl md:text-2xl font-bold mb-1 sm:mb-2 drop-shadow-lg group-hover:text-blue-50 transition-colors">Study Mode</h3>
            <p className="text-blue-100 mb-3 sm:mb-4 text-sm sm:text-base leading-relaxed">
              Learn at your own pace with instant feedback and detailed explanations
            </p>
            <div className="inline-flex items-center gap-2 font-semibold text-sm sm:text-base bg-white/20 backdrop-blur-md px-4 py-2 rounded-full group-hover:bg-white/30 group-hover:scale-105 transition-all shadow-lg">
              <Zap className="w-4 h-4 animate-pulse" />
              Start Studying <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-2 transition-transform" />
            </div>
          </div>
        </Link>
        <Link
          href="/exams"
          className="group relative bg-gradient-to-br from-emerald-400 via-emerald-500 to-emerald-600 p-6 sm:p-8 md:p-10 rounded-2xl sm:rounded-3xl text-white hover:shadow-[0_30px_80px_rgba(16,185,129,0.5)] hover:-translate-y-2 transition-all duration-500 overflow-hidden border border-white/30"
        >
          {/* Animated background elements */}
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute -top-24 -right-24 w-48 h-48 bg-white/20 rounded-full blur-3xl animate-pulse" />
            <div className="absolute -bottom-24 -left-24 w-40 h-40 bg-emerald-300/30 rounded-full blur-2xl animate-pulse delay-1000" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-white/10 rounded-full blur-xl animate-pulse delay-500" />
            {/* Floating particles */}
            <div className="absolute top-10 left-10 w-2 h-2 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
            <div className="absolute top-20 right-10 w-3 h-3 bg-white/30 rounded-full animate-bounce" style={{ animationDelay: '0.5s' }} />
            <div className="absolute bottom-20 left-20 w-2 h-2 bg-white/35 rounded-full animate-bounce" style={{ animationDelay: '0.8s' }} />
            <div className="absolute bottom-10 right-20 w-2 h-2 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '1.1s' }} />
          </div>
          
          <div className="relative z-10">
            <div className="relative inline-block mb-4 sm:mb-6">
              <div className="absolute inset-0 bg-white/30 rounded-2xl blur-2xl animate-pulse" />
              <div className="absolute -top-3 -right-3">
                <Flame className="w-6 h-6 text-orange-300 animate-pulse" />
              </div>
              <TestIcon className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 opacity-90 mx-auto mb-4 sm:mb-6 group-hover:scale-110 group-hover:rotate-6 transition-transform duration-300 relative" />
            </div>
            <h3 className="text-lg sm:text-xl md:text-2xl font-bold mb-1 sm:mb-2 drop-shadow-lg group-hover:text-emerald-50 transition-colors">Test Mode</h3>
            <p className="text-emerald-100 mb-3 sm:mb-4 text-sm sm:text-base leading-relaxed">
              Timed exams that simulate real test conditions to build your confidence
            </p>
            <div className="inline-flex items-center gap-2 font-semibold text-sm sm:text-base bg-white/20 backdrop-blur-md px-4 py-2 rounded-full group-hover:bg-white/30 group-hover:scale-105 transition-all shadow-lg">
              <Trophy className="w-4 h-4 animate-pulse" />
              Take a Test <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-2 transition-transform" />
            </div>
          </div>
        </Link>
        <Link
          href="/exams"
          className="group relative bg-gradient-to-br from-[#7c6fe6] via-[#594fb6] to-[#7c6fe6] p-6 sm:p-8 md:p-10 rounded-2xl sm:rounded-3xl text-white hover:shadow-[0_30px_80px_rgba(89,79,182,0.5)] hover:-translate-y-2 transition-all duration-500 overflow-hidden border border-white/30"
        >
          {/* Animated background elements */}
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute -top-24 -right-24 w-48 h-48 bg-white/20 rounded-full blur-3xl animate-pulse" />
            <div className="absolute -bottom-24 -left-24 w-40 h-40 bg-purple-300/30 rounded-full blur-2xl animate-pulse delay-1000" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-white/10 rounded-full blur-xl animate-pulse delay-500" />
            {/* Floating particles */}
            <div className="absolute top-10 left-10 w-2 h-2 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
            <div className="absolute top-20 right-10 w-3 h-3 bg-white/30 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }} />
            <div className="absolute bottom-20 left-20 w-2 h-2 bg-white/35 rounded-full animate-bounce" style={{ animationDelay: '0.7s' }} />
            <div className="absolute bottom-10 right-20 w-2 h-2 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '1s' }} />
          </div>
          
          <div className="relative z-10">
            <div className="relative inline-block mb-4 sm:mb-6">
              <div className="absolute inset-0 bg-white/30 rounded-2xl blur-2xl animate-pulse" />
              <div className="absolute -top-3 -right-3">
                <Sparkles className="w-6 h-6 text-yellow-300 animate-spin" />
              </div>
              <GameIcon className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 opacity-90 mx-auto mb-4 sm:mb-6 group-hover:scale-110 group-hover:rotate-6 transition-transform duration-300 relative" />
            </div>
            <h3 className="text-lg sm:text-xl md:text-2xl font-bold mb-1 sm:mb-2 drop-shadow-lg group-hover:text-purple-50 transition-colors">Gaming Mode</h3>
            <p className="text-purple-100 mb-3 sm:mb-4 text-sm sm:text-base leading-relaxed">
              Earn points, build streaks, and unlock achievements while you learn
            </p>
            <div className="inline-flex items-center gap-2 font-semibold text-sm sm:text-base bg-white/20 backdrop-blur-md px-4 py-2 rounded-full group-hover:bg-white/30 group-hover:scale-105 transition-all shadow-lg">
              <Sparkles className="w-4 h-4 animate-pulse" />
              Play Now <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-2 transition-transform" />
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}
