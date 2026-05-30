import { Star, User as UserIcon } from "lucide-react";

interface StudentDashboardTestimonialsProps {
  testimonials: any[];
}

export default function StudentDashboardTestimonials({ testimonials }: StudentDashboardTestimonialsProps) {
  if (testimonials.length === 0) return null;

  return (
    <div className="mt-20">
      <div className="text-center mb-12">
        <h2 className="text-3xl font-extrabold text-gray-900 bg-gradient-to-r from-gray-900 to-[#594fb6] bg-clip-text text-transparent">What Our Students Say</h2>
        <p className="text-gray-600 mt-1 text-lg font-medium">Join thousands of students who have improved their grades</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {testimonials.map((t: any) => (
          <div key={t.id} className="bg-white rounded-2xl p-6 shadow-md border border-gray-100">
            <div className="flex items-center gap-1 mb-4">
              {[1, 2, 3, 4, 5].map(star => (
                <Star key={star} className={`w-4 h-4 ${star <= (t.rating || 5) ? 'fill-amber-400 text-amber-400' : 'text-gray-200'}`} />
              ))}
            </div>
            <p className="text-gray-700 mb-4">{t.content || t.message || t.feedback}</p>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#594fb6]/10 flex items-center justify-center">
                <UserIcon className="w-5 h-5 text-[#594fb6]" />
              </div>
              <div>
                <p className="font-bold text-gray-900">{t.name || t.student_name || 'Student'}</p>
                <p className="text-gray-500 text-sm">{t.grade || t.category || 'Student'}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
