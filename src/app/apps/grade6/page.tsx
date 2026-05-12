import React from 'react';

export default function Grade6Page() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-8">
      <div className="max-w-4xl w-full bg-white rounded-2xl shadow-xl p-12 text-center border border-slate-100">
        <h1 className="text-4xl font-bold text-slate-900 mb-4">Grade 6 Education Portal</h1>
        <p className="text-slate-600 text-lg mb-8">
          Welcome to the Ofijan Grade 6 platform. Here you can find all exams and study materials specifically curated for Grade 6 students.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-6 bg-blue-50 rounded-xl border border-blue-100 text-left">
            <h2 className="text-xl font-semibold text-blue-900 mb-2">Test Mode</h2>
            <p className="text-blue-700 text-sm">Full exam attempt with final score only.</p>
          </div>
          <div className="p-6 bg-emerald-50 rounded-xl border border-emerald-100 text-left">
            <h2 className="text-xl font-semibold text-emerald-900 mb-2">Study Mode</h2>
            <p className="text-emerald-700 text-sm">Question by question with instant explanations.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
