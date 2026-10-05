import { BookOpen, Clock, FileText, GraduationCap } from "lucide-react";

const ITEMS = [
  {
    icon: Clock,
    color: "blue",
    title: "Timed Mock Exams",
    text: "Practice under real exam conditions with timed tests that match official formats",
  },
  {
    icon: FileText,
    color: "emerald",
    title: "Detailed Analytics",
    text: "Track your progress with performance reports and identify areas for improvement",
  },
  {
    icon: BookOpen,
    color: "purple",
    title: "Wide Subject Range",
    text: "Access exams across grade 6, 8, 12, COC, exit exams, job exams, GAT and more",
  },
  {
    icon: GraduationCap,
    color: "amber",
    title: "Instant Feedback",
    text: "Get immediate answers and explanations to learn from every question you attempt",
  },
] as const;

const COLOR_MAP = {
  blue: "bg-blue-100 text-blue-600",
  emerald: "bg-emerald-100 text-emerald-600",
  purple: "bg-purple-100 text-purple-600",
  amber: "bg-amber-100 text-amber-600",
};

export default function HomeWhySection() {
  return (
    <div className="mb-20">
      <div className="text-center mb-12">
        <h2 className="text-3xl font-extrabold text-gray-900 bg-gradient-to-r from-gray-900 to-[#594fb6] bg-clip-text text-transparent">
          Why Students Choose Ofijan
        </h2>
        <p className="text-gray-600 mt-1 text-lg font-medium">Everything you need to ace your exams</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {ITEMS.map(({ icon: Icon, color, title, text }) => (
          <div
            key={title}
            className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm hover:shadow-md transition-all text-center"
          >
            <div
              className={`w-14 h-14 ${COLOR_MAP[color]} rounded-2xl flex items-center justify-center mx-auto mb-5`}
            >
              <Icon className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-3">{title}</h3>
            <p className="text-gray-500 text-sm leading-relaxed">{text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
