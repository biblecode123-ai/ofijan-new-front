import React from 'react';
import { FileText, Clock, AlertTriangle, X } from 'lucide-react';

interface RealExamModalProps {
  exam: any;
  onClose: () => void;
  onStart: (password: string) => void;
}

export const RealExamModal: React.FC<RealExamModalProps> = ({ exam, onClose, onStart }) => {
  const [password, setPassword] = React.useState('');

  return (
    <div className="fixed inset-0 bg-ink/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
        <div className="p-6 border-b border-line flex items-center justify-between">
          <h3 className="font-display text-xl font-bold text-ink">Real Exam: {exam.name}</h3>
          <button onClick={onClose} className="text-ink-soft hover:text-ink">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div className="flex items-center gap-3 text-ink-soft">
            <Clock className="w-5 h-5" />
            <span>Duration: {exam.duration} minutes</span>
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex gap-3 text-amber-900 text-sm">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <p>This is a one-attempt exam. You cannot retake it once started. Please ensure you have a stable connection.</p>
          </div>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter exam password"
            className="w-full px-4 py-2 rounded-lg border border-line focus:border-primary focus:ring-1 focus:ring-primary outline-none"
          />
        </div>
        <div className="p-6 bg-mist flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-ink-soft hover:text-ink transition-colors">
            Cancel
          </button>
          <button 
            onClick={() => onStart(password)}
            className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors font-semibold"
          >
            Start Exam
          </button>
        </div>
      </div>
    </div>
  );
};
