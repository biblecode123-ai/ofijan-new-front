export default function HomeSkeleton() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 animate-pulse">
      <div className="max-w-7xl mx-auto px-4 py-16 space-y-12">
        <div className="text-center space-y-4">
          <div className="h-12 bg-gray-200 rounded-xl max-w-2xl mx-auto" />
          <div className="h-6 bg-gray-100 rounded-lg max-w-xl mx-auto" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 bg-white rounded-2xl border border-gray-100" />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-64 bg-white rounded-3xl border border-gray-100" />
          ))}
        </div>
      </div>
    </div>
  );
}
