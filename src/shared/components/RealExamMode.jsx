import React, { useState, useEffect, useRef } from 'react';

/**
 * RealExamMode – a lightweight client‑side anti‑cheating wrapper.
 *
 * Props:
 *   examId: string | number – unique identifier for the exam (used for localStorage keys).
 *   duration: number – exam time in seconds.
 *   questions: Array<any> – list of question objects (must contain at least an `id`).
 *   onSubmit: (answers: Record<string, any>) => void – callback when the exam is submitted.
 *   onAutoSave?: (answers: Record<string, any>) => void – optional callback for autosave.
 */
export default function RealExamMode({ examId, duration = 3600, questions = [], onSubmit, onAutoSave }) {
  const [violations, setViolations] = useState(0);
  const [warningMessage, setWarningMessage] = useState('');
  const [timeLeft, setTimeLeft] = useState(duration);
  const [answers, setAnswers] = useState(() => {
    // Load saved answers if any
    const saved = localStorage.getItem(`exam_${examId}_answers`);
    return saved ? JSON.parse(saved) : {};
  });
  const timerRef = useRef(null);
  const autosaveRef = useRef(null);
  const examContainerRef = useRef(null);

  // ------------------------------------------------------------
  // Helper: register a violation and act accordingly
  // ------------------------------------------------------------
  const registerViolation = (reason) => {
    console.warn('Violation detected:', reason);
    setViolations((prev) => {
      const newCount = prev + 1;
      // Send to backend if you have an endpoint (placeholder)
      // fetch('/api/exam/violation', {method: 'POST', body: JSON.stringify({examId, reason, count: newCount})});
      if (newCount === 1) {
        setWarningMessage('Warning: ' + reason);
      } else if (newCount === 2) {
        setWarningMessage('Final warning: ' + reason);
      } else if (newCount >= 3) {
        setWarningMessage('Exam will be submitted due to multiple violations.');
        handleAutoSubmit();
      }
      return newCount;
    });
  };

  // ------------------------------------------------------------
  // Auto‑submit routine (placeholder – calls onSubmit)
  // ------------------------------------------------------------
  const handleAutoSubmit = () => {
    // Persist final answers before submit
    localStorage.setItem(`exam_${examId}_answers`, JSON.stringify(answers));
    if (onSubmit) {
      onSubmit(answers);
    }
    // Clean intervals
    clearInterval(timerRef.current);
    clearInterval(autosaveRef.current);
  };

  // ------------------------------------------------------------
  // Timer handling
  // ------------------------------------------------------------
  useEffect(() => {
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, []);

  // ------------------------------------------------------------
  // Autosave answers every 5 seconds
  // ------------------------------------------------------------
  useEffect(() => {
    autosaveRef.current = setInterval(() => {
      localStorage.setItem(`exam_${examId}_answers`, JSON.stringify(answers));
      if (onAutoSave) {
        onAutoSave(answers);
      }
    }, 5000);
    return () => clearInterval(autosaveRef.current);
  }, [answers, examId, onAutoSave]);

  // ------------------------------------------------------------
  // Event listeners for cheating detection
  // ------------------------------------------------------------
  useEffect(() => {
    // 1. Fullscreen request on mount
    const requestFullscreen = async () => {
      if (examContainerRef.current && document.fullscreenEnabled) {
        try {
          await examContainerRef.current.requestFullscreen();
        } catch (e) {
          console.error('Fullscreen request failed', e);
        }
      }
    };
    requestFullscreen();

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        registerViolation('Exited fullscreen');
      }
    };

    // 2. Tab visibility change
    const handleVisibilityChange = () => {
      if (document.hidden) {
        registerViolation('Tab hidden');
      }
    };

    // 3. Window blur/focus
    const handleBlur = () => {
      registerViolation('Window lost focus');
    };

    // 4. Block copy/paste/cut/contextmenu
    const blockCopyPaste = (e) => {
      e.preventDefault();
      registerViolation('Attempted copy/paste/cut');
    };

    // 5. Block dev‑tool shortcuts
    const blockDevTools = (e) => {
      // F12
      if (e.key === 'F12') {
        e.preventDefault();
        registerViolation('Developer tools shortcut (F12)');
        return;
      }
      // Ctrl+Shift+I / Ctrl+Shift+J / Ctrl+U
      if (e.ctrlKey && e.shiftKey && (e.key.toLowerCase() === 'i' || e.key.toLowerCase() === 'j')) {
        e.preventDefault();
        registerViolation('Developer tools shortcut (Ctrl+Shift+I/J)');
        return;
      }
      if (e.ctrlKey && e.key.toLowerCase() === 'u') {
        e.preventDefault();
        registerViolation('View source shortcut (Ctrl+U)');
        return;
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('copy', blockCopyPaste);
    document.addEventListener('cut', blockCopyPaste);
    document.addEventListener('paste', blockCopyPaste);
    document.addEventListener('contextmenu', blockCopyPaste);
    document.addEventListener('keydown', blockDevTools);

    // Cleanup on unmount
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('copy', blockCopyPaste);
      document.removeEventListener('cut', blockCopyPaste);
      document.removeEventListener('paste', blockCopyPaste);
      document.removeEventListener('contextmenu', blockCopyPaste);
      document.removeEventListener('keydown', blockDevTools);
    };
  }, []);

  // ------------------------------------------------------------
  // Answer handling – simple example for multiple‑choice questions
  // ------------------------------------------------------------
  const handleAnswerChange = (questionId, value) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: value,
    }));
  };

  // ------------------------------------------------------------
  // Optional: randomize question order on first render
  // ------------------------------------------------------------
  const [shuffledQuestions] = useState(() => {
    const arr = [...questions];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  });

  // ------------------------------------------------------------
  // UI rendering
  // ------------------------------------------------------------
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  return (
    <div ref={examContainerRef} className="real-exam-mode p-4 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Exam In Progress</h2>
        <div className="text-lg font-mono text-gray-700">
          Time Left: {minutes.toString().padStart(2, '0')}:{seconds.toString().padStart(2, '0')}
        </div>
      </div>

      {/* Warning / Violation messages */}
      {warningMessage && (
        <div className="mb-4 p-3 bg-yellow-100 border border-yellow-300 text-yellow-800 rounded">
          {warningMessage}
        </div>
      )}

      {/* Questions */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleAutoSubmit();
        }}
        className="space-y-6"
      >
        {shuffledQuestions.map((q) => (
          <div key={q.id} className="bg-white p-4 rounded shadow select-none">
            <p className="mb-2 font-medium text-gray-900">{q.text}</p>
            {/* Simple input – replace with your UI (radio, textarea, etc.) */}
            <input
              type="text"
              className="w-full border border-gray-300 rounded p-2"
              value={answers[q.id] || ''}
              onChange={(e) => handleAnswerChange(q.id, e.target.value)}
            />
          </div>
        ))}
        <button
          type="submit"
          className="w-full py-3 bg-primary-600 text-white rounded hover:bg-primary-700 transition"
        >
          Submit Exam
        </button>
      </form>
    </div>
  );
}
