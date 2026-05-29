import type { HomeTestimonial } from "../../lib/homeTypes";

export default function HomeTestimonials({ testimonials }: { testimonials: HomeTestimonial[] }) {
  return (
    <div className="bg-gradient-to-r from-[#594fb6]/10 to-[#594fb6]/5 rounded-3xl p-8 border border-[#594fb6]/20">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-extrabold text-gray-900 mb-4 bg-gradient-to-r from-gray-900 to-[#594fb6] bg-clip-text text-transparent">
          What Our Students Say
        </h2>
        <p className="text-gray-600 max-w-2xl mx-auto text-lg font-medium">
          Join thousands of students who have improved their grades and confidence with our platform
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {testimonials.map((testimonial) => (
          <div
            key={testimonial.id}
            className="bg-white rounded-xl p-4 sm:p-6 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-center mb-4">
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#594fb6]/10 rounded-full flex items-center justify-center mr-3">
                <span className="text-[#594fb6] font-bold text-lg">
                  {testimonial.studentName.charAt(0).toUpperCase()}
                </span>
              </div>
              <div>
                <h4 className="font-bold text-gray-900">{testimonial.studentName}</h4>
                <p className="text-sm text-gray-500">{testimonial.title}</p>
              </div>
            </div>
            <div className="flex mb-3">
              {Array.from({ length: testimonial.rating }).map((_, i) => (
                <span key={i} className="text-yellow-400">
                  ⭐
                </span>
              ))}
            </div>
            <p className="text-gray-700 text-sm leading-relaxed">&ldquo;{testimonial.testimony}&rdquo;</p>
          </div>
        ))}
      </div>
    </div>
  );
}
