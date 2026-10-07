import React from 'react';
import { X } from 'lucide-react';

interface ConfirmSubmissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  attempted: number;
  skipped: number;
  total: number;
}

export default function ConfirmSubmissionModal({ isOpen, onClose, onConfirm, attempted, skipped, total }: ConfirmSubmissionModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl relative p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-gray-900">Submit Test?</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition">
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>
        <p className="text-gray-600 mb-6">
          You have reached the end of the test.
        </p>
        <div className="bg-gray-50 p-4 rounded-xl mb-6 text-sm text-gray-700">
          <p className="mb-1">Attempted: <span className="font-bold">{attempted}</span></p>
          <p className="mb-1">Skipped: <span className="font-bold">{skipped}</span></p>
          <p>Total Questions: <span className="font-bold">{total}</span></p>
        </div>
        <p className="text-gray-600 mb-6 text-sm">
          Your {attempted} attempted answers will be submitted. The {skipped} skipped questions will remain unanswered.
        </p>
        <div className="flex gap-4">
          <button onClick={onClose} className="flex-1 py-3 px-6 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl transition">
            Continue Reviewing
          </button>
          <button onClick={onConfirm} className="flex-1 py-3 px-6 bg-primary hover:bg-primary-dark text-white font-bold rounded-xl transition shadow-lg">
            Submit Test
          </button>
        </div>
      </div>
    </div>
  );
}
