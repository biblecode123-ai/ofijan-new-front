import { Target, GraduationCap, Award } from "lucide-react";

export default function StudentDashboardWhySection() {
  return (
    <div className="mb-20">
      <div className="text-center mb-12">
        <h2 className="text-3xl font-extrabold text-gray-900 bg-gradient-to-r from-gray-900 to-[#594fb6] bg-clip-text text-transparent">Why Choose Ofijan?</h2>
        <p className="text-gray-600 mt-1 text-lg font-medium">Everything you need to ace your exams</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="text-center p-6">
          <div className="w-16 h-16 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center mx-auto mb-5">
            <Target className="w-8 h-8 text-[#594fb6]" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">Quality Questions</h3>
          <p className="text-gray-500">Expertly crafted questions that match your exam standards</p>
        </div>
        <div className="text-center p-6">
          <div className="w-16 h-16 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center mx-auto mb-5">
            <GraduationCap className="w-8 h-8 text-[#594fb6]" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">Smart Learning</h3>
          <p className="text-gray-500">AI-powered explanations help you understand concepts deeply</p>
        </div>
        <div className="text-center p-6">
          <div className="w-16 h-16 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center mx-auto mb-5">
            <Award className="w-8 h-8 text-[#594fb6]" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">Track Progress</h3>
          <p className="text-gray-500">Monitor your improvement with detailed performance analytics</p>
        </div>
      </div>
    </div>
  );
}
