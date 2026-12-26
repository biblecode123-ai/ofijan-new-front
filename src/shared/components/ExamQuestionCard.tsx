import React from 'react';
import MathText from '@shared/components/MathText';

interface Question {
  id: number;
  type: 'multiple_choice' | 'true_false' | 'essay' | 'matching';
  question: string;
  options?: string[];
  optionIds?: number[];
  correctIndex?: number;
  correct_answer?: string;
  explanation?: string;
  points: number;
  instructions?: { id: number; content: string; type?: string; order_index?: number }[];
  passage?: {
    id: number;
    title?: string | null;
    content: string;
    instructions?: { id: number; content: string; type?: string; order_index?: number }[];
  } | null;
}

interface ExamQuestionCardProps {
  question: Question;
  answers: Record<number, any>;
  onAnswerSelect: (questionId: number, answer: any) => void;
  isStudyMode?: boolean;
  feedback?: {
    correct?: boolean;
    correct_answer?: string;
    explanation?: string;
  };
}

const ExamQuestionCard: React.FC<ExamQuestionCardProps> = ({ question, answers, onAnswerSelect, isStudyMode, feedback }) => {
  const selectedAnswer = answers[question.id];
  // Shared per-question name: native radios then form one group, so arrow
  // keys move between options and only one can be checked.
  const radioName = `question-${question.id}`;
  const questionTextId = `question-${question.id}-text`;

  return (
    <div className="bg-white rounded-md border border-line p-5 sm:p-6 mb-6">
      <h3 id={questionTextId} className="text-lg font-semibold text-gray-900 mb-4"><MathText>{question.question ?? ''}</MathText></h3>
      
      {question.type === 'multiple_choice' && question.options && (
        <div className="space-y-3" role="radiogroup" aria-labelledby={questionTextId}>
          {question.options.map((option, index) => {
            const isSelected = selectedAnswer === option.toString();
            return (
              <label key={index} className={`flex items-center p-4 rounded-md border cursor-pointer ${isSelected ? 'border-primary bg-primary/5' : 'border-gray-200'}`}>
                <input 
                  type="radio" 
                  name={radioName}
                  value={option.toString()}
                  checked={isSelected} 
                  onChange={() => onAnswerSelect(question.id, option.toString())} 
                  className="mr-3" 
                />
                <span><MathText>{option}</MathText></span>
              </label>
            );
          })}
        </div>
      )}
      {question.type === 'true_false' && (
        <div className="space-y-3" role="radiogroup" aria-labelledby={questionTextId}>
          {['true', 'false'].map((option) => {
            const isSelected = selectedAnswer === option;
            return (
              <label key={option} className={`flex items-center p-4 rounded-lg border-2 cursor-pointer ${isSelected ? 'border-primary bg-primary/5' : 'border-gray-200'}`}>
                <input type="radio" name={radioName} value={option} checked={isSelected} onChange={() => onAnswerSelect(question.id, option)} className="mr-3" />
                <span className="capitalize">{option}</span>
              </label>
            );
          })}
        </div>
      )}
      {question.type === 'essay' && (
        <textarea aria-labelledby={questionTextId} value={selectedAnswer || ''} onChange={(e) => onAnswerSelect(question.id, e.target.value)} className="w-full p-4 border border-gray-200 rounded-md" rows={6} placeholder="Write your answer..." />
      )}
      
      {isStudyMode && feedback && (
        <div className={`mt-6 p-4 rounded-lg ${feedback.correct === true ? 'bg-green-50 border border-green-200' : feedback.correct === false ? 'bg-red-50 border border-red-200' : 'bg-blue-50 border border-blue-200'}`}>
          {/* No verdict (answer key unavailable) is not "Incorrect". */}
          <p className="font-semibold">{feedback.correct === true ? 'Correct!' : feedback.correct === false ? 'Incorrect.' : 'Answer recorded.'}</p>
          {feedback.explanation && <p className="text-sm mt-1">{feedback.explanation}</p>}
        </div>
      )}
    </div>
  );
};

export default ExamQuestionCard;
