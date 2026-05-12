import React from 'react';

export default function QuizPage() {
  return (
    <div className="min-h-screen bg-purple-900 text-white flex flex-col items-center justify-center p-8">
      <div className="max-w-4xl w-full bg-purple-800 rounded-3xl shadow-2xl p-12 text-center border border-purple-700">
        <div className="mb-6 inline-block p-3 bg-yellow-400 rounded-full text-purple-900 font-bold">
          GAME MODE ONLY
        </div>
        <h1 className="text-5xl font-black mb-4">Ofijan Quiz Arena</h1>
        <p className="text-purple-200 text-xl mb-8">
          The ultimate gamified exam experience. Compete, earn points, and climb the leaderboard!
        </p>
        
        <div className="bg-purple-950/50 p-8 rounded-2xl border border-purple-600/50 mb-8">
          <h2 className="text-2xl font-bold mb-4">Premium Required</h2>
          <p className="text-purple-300">
            Quiz mode is exclusive to premium members. Join now to unlock the arena!
          </p>
        </div>

        <button className="px-8 py-4 bg-yellow-400 text-purple-950 font-bold rounded-xl hover:bg-yellow-300 transition-all transform hover:scale-105">
          Join the Leaderboard
        </button>
      </div>
    </div>
  );
}
