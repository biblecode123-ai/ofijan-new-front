export default function StudentDashboardSkeleton() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      <div className="w-full px-3 sm:px-4 md:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-10 md:py-12 lg:py-16">
        {/* Hero Skeleton */}
        <div className="text-center mb-8 sm:mb-12 md:mb-16 lg:mb-20">
          <div className="h-12 sm:h-14 md:h-16 bg-gray-200 rounded-lg mx-auto max-w-3xl mb-4 animate-pulse" />
          <div className="h-6 bg-gray-200 rounded-lg mx-auto max-w-2xl animate-pulse" />
        </div>

        {/* Search Skeleton */}
        <div className="max-w-2xl mx-auto mb-10">
          <div className="h-12 bg-gray-200 rounded-xl animate-pulse" />
        </div>

        {/* Categories Skeleton */}
        <div className="mb-20">
          <div className="mb-10">
            <div className="h-8 bg-gray-200 rounded-lg w-48 mb-2 animate-pulse" />
            <div className="h-5 bg-gray-200 rounded-lg w-64 animate-pulse" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-white rounded-2xl p-6 shadow-md border border-gray-100">
                <div className="flex items-start gap-4 mb-4">
                  <div className="w-14 h-14 bg-gray-200 rounded-2xl animate-pulse shrink-0" />
                  <div className="flex-1">
                    <div className="h-5 bg-gray-200 rounded-lg w-3/4 mb-2 animate-pulse" />
                    <div className="h-4 bg-gray-200 rounded-lg w-full animate-pulse" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 pt-4 border-t border-gray-100">
                  {[1, 2, 3].map((j) => (
                    <div key={j} className="text-center">
                      <div className="h-5 bg-gray-200 rounded-lg mx-auto w-12 mb-1 animate-pulse" />
                      <div className="h-3 bg-gray-200 rounded-lg mx-auto w-10 animate-pulse" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Departments Skeleton */}
        <div className="mb-20">
          <div className="mb-6">
            <div className="h-8 bg-gray-200 rounded-lg w-32 animate-pulse" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="bg-white rounded-2xl p-6 shadow-md border border-gray-100">
                <div className="w-14 h-14 bg-gray-200 rounded-2xl mb-4 animate-pulse" />
                <div className="h-6 bg-gray-200 rounded-lg w-3/4 mb-2 animate-pulse" />
                <div className="h-4 bg-gray-200 rounded-lg w-1/2 mb-3 animate-pulse" />
                <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                  <div className="h-6 bg-gray-200 rounded-lg w-16 animate-pulse" />
                  <div className="h-4 bg-gray-200 rounded-lg w-4 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Practice Modes Skeleton */}
        <div className="mb-20">
          <div className="text-center mb-10">
            <div className="h-10 bg-gray-200 rounded-lg mx-auto max-w-md mb-2 animate-pulse" />
            <div className="h-6 bg-gray-200 rounded-lg mx-auto max-w-sm animate-pulse" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-2xl p-8 shadow-md border border-gray-100 text-center">
                <div className="w-16 h-16 bg-gray-200 rounded-2xl mx-auto mb-5 animate-pulse" />
                <div className="h-6 bg-gray-200 rounded-lg w-3/4 mx-auto mb-2 animate-pulse" />
                <div className="h-4 bg-gray-200 rounded-lg w-full animate-pulse" />
              </div>
            ))}
          </div>
        </div>

        {/* Featured Exams Skeleton */}
        <div className="mb-20">
          <div className="mb-8">
            <div className="h-8 bg-gray-200 rounded-lg w-48 mb-2 animate-pulse" />
            <div className="h-5 bg-gray-200 rounded-lg w-64 animate-pulse" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white rounded-2xl p-6 shadow-md border border-gray-100">
                <div className="w-12 h-12 bg-gray-200 rounded-xl mb-4 animate-pulse" />
                <div className="h-5 bg-gray-200 rounded-lg w-full mb-3 animate-pulse" />
                <div className="h-4 bg-gray-200 rounded-lg w-1/2 mb-4 animate-pulse" />
                <div className="h-10 bg-gray-200 rounded-xl w-full animate-pulse" />
              </div>
            ))}
          </div>
        </div>

        {/* Why Section Skeleton */}
        <div className="mb-20">
          <div className="text-center mb-12">
            <div className="h-10 bg-gray-200 rounded-lg mx-auto max-w-md mb-2 animate-pulse" />
            <div className="h-6 bg-gray-200 rounded-lg mx-auto max-w-sm animate-pulse" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[1, 2, 3].map((i) => (
              <div key={i} className="text-center p-6">
                <div className="w-16 h-16 bg-gray-200 rounded-2xl mx-auto mb-5 animate-pulse" />
                <div className="h-6 bg-gray-200 rounded-lg w-3/4 mx-auto mb-2 animate-pulse" />
                <div className="h-4 bg-gray-200 rounded-lg w-full animate-pulse" />
              </div>
            ))}
          </div>
        </div>

        {/* Testimonials Skeleton */}
        <div className="mt-20">
          <div className="text-center mb-12">
            <div className="h-10 bg-gray-200 rounded-lg mx-auto max-w-md mb-2 animate-pulse" />
            <div className="h-6 bg-gray-200 rounded-lg mx-auto max-w-sm animate-pulse" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-2xl p-6 shadow-md border border-gray-100">
                <div className="flex items-center gap-1 mb-4">
                  {[1, 2, 3, 4, 5].map((j) => (
                    <div key={j} className="w-4 h-4 bg-gray-200 rounded-full animate-pulse" />
                  ))}
                </div>
                <div className="h-4 bg-gray-200 rounded-lg w-full mb-2 animate-pulse" />
                <div className="h-4 bg-gray-200 rounded-lg w-3/4 mb-4 animate-pulse" />
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gray-200 animate-pulse" />
                  <div>
                    <div className="h-4 bg-gray-200 rounded-lg w-24 mb-1 animate-pulse" />
                    <div className="h-3 bg-gray-200 rounded-lg w-16 animate-pulse" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
