import React from 'react';
import RichMathContent from '@shared/components/RichMathContent';
import { QuizChart } from '@shared/components/quiz/QuizChart';
import QuizTable from '@shared/components/quiz/QuizTable';
import { resolveQuestionMediaUrl } from '@shared/lib/questionContent';

interface InstructionItem {
  id: number;
  content: string;
  type?: string;
  order_index?: number;
}

interface Question {
  id: number;
  type: string;
  question: string;
  options?: string[];
  optionIds?: number[];
  question_image?: string | null;
  images?: Array<{ id?: number; url?: string; image_url?: string; alt?: string | null; alt_text?: string | null }>;
  visualization_data?: { chart?: any; table?: any } | null;
  multiple_correct?: boolean;
  matching_data?: { left_items: Array<{ id: number; text: string }>; right_options: Array<{ id: number; text: string }> } | null;
  group?: { id?: number; title?: string | null; description?: string | null; passage_content?: string | null; instructions?: string[] } | null;
  points: number;
  instructions?: InstructionItem[];
  passage?: {
    id: number;
    title?: string | null;
    content: string;
    instructions?: InstructionItem[];
  } | null;
}

interface ExamQuestionCardProps {
  question: Question;
  answers: Record<number, any>;
  onAnswerSelect: (questionId: number, answer: any) => void;
  isStudyMode?: boolean;
  feedback?: {
    correct?: boolean;
    correct_answer?: string | Record<string, string> | string[];
    explanation?: string;
  };
}

const ExamQuestionCard: React.FC<ExamQuestionCardProps> = ({ question, answers, onAnswerSelect, isStudyMode, feedback }) => {
  const selectedAnswer = answers[question.id];
  const radioName = `question-${question.id}`;
  const questionTextId = `question-${question.id}-text`;

  let selectedMultipleIds: number[] = [];
  let matchingAnswers: Record<string, string> = {};
  if (typeof selectedAnswer === 'string') {
    try {
      const parsed = JSON.parse(selectedAnswer);
      if (Array.isArray(parsed)) selectedMultipleIds = parsed.map(Number);
      else if (parsed && typeof parsed === 'object') matchingAnswers = parsed;
    } catch { /* ordinary blank or essay text */ }
  }

  const toggleMultiple = (optionIndex: number, checked: boolean) => {
    const optionId = question.optionIds?.[optionIndex] ?? optionIndex;
    const next = checked
      ? [...new Set([...selectedMultipleIds, optionId])]
      : selectedMultipleIds.filter((id) => id !== optionId);
    onAnswerSelect(question.id, JSON.stringify(next));
  };

  const updateMatching = (leftText: string, rightText: string) => {
    onAnswerSelect(question.id, JSON.stringify({ ...matchingAnswers, [leftText]: rightText }));
  };

  const questionImage = resolveQuestionMediaUrl(question.question_image);

  return (
    <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
      {question.passage && (
        <section className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <h4 className="mb-2 font-semibold text-amber-900">{question.passage.title || 'Passage'}</h4>
          {question.passage.instructions?.map((item) => (
            <div key={item.id} className="mb-2 text-sm text-amber-900"><RichMathContent>{item.content}</RichMathContent></div>
          ))}
          <RichMathContent className="text-gray-800">{question.passage.content}</RichMathContent>
        </section>
      )}

      {(question.group?.title || question.group?.description || question.group?.passage_content) && (
        <section className="mb-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
          {question.group.title && <h4 className="mb-2 font-semibold text-slate-900">{question.group.title}</h4>}
          {question.group.description && <RichMathContent>{question.group.description}</RichMathContent>}
          {question.group.instructions?.map((instruction, index) => <div key={index} className="mb-2 text-sm text-slate-800"><RichMathContent>{instruction}</RichMathContent></div>)}
          {question.group.passage_content && <RichMathContent className="mt-3 border-t border-slate-200 pt-3">{question.group.passage_content}</RichMathContent>}
        </section>
      )}

      {question.instructions?.length ? (
        <section className="mb-5 rounded-lg border border-blue-100 bg-blue-50 p-4">
          {question.instructions.map((item) => <div key={item.id} className="mb-2 text-sm text-blue-900"><RichMathContent>{item.content}</RichMathContent></div>)}
        </section>
      ) : null}

      <div id={questionTextId} className="mb-4 text-lg font-semibold text-gray-900">
        <RichMathContent>{question.question ?? ''}</RichMathContent>
      </div>

      {questionImage && (
        <img src={questionImage} alt="Question illustration" loading="lazy" className="mb-4 max-h-[480px] max-w-full rounded-lg object-contain" />
      )}
      {question.images?.map((image, index) => {
        const url = resolveQuestionMediaUrl(image.url || image.image_url);
        if (!url || url === questionImage) return null;
        return <img key={image.id || index} src={url} alt={image.alt || image.alt_text || `Question illustration ${index + 1}`} loading="lazy" className="mb-4 max-h-[480px] max-w-full rounded-lg object-contain" />;
      })}

      <QuizChart chart={question.visualization_data?.chart} className="mb-5 rounded-lg border border-gray-200 p-3" />
      <QuizTable table={question.visualization_data?.table} className="mb-5 rounded-lg border border-gray-200 p-3" />

      {question.matching_data ? (
        <div className="space-y-3" aria-label="Matching answers">
          {question.matching_data.left_items.map((item) => (
            <label key={item.id} className="grid gap-2 rounded-lg border border-gray-200 p-4 sm:grid-cols-[1fr_0.8fr] sm:items-center">
              <span className="text-sm font-medium"><RichMathContent>{item.text}</RichMathContent></span>
              <select value={matchingAnswers[item.text] || ''} onChange={(event) => updateMatching(item.text, event.target.value)} className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
                <option value="">Choose a match…</option>
                {question.matching_data!.right_options.map((option) => <option key={option.id} value={option.text}>{option.text}</option>)}
              </select>
            </label>
          ))}
        </div>
      ) : question.multiple_correct ? (
        <div className="space-y-3" role="group" aria-label="Select all correct answers">
          {question.options?.map((option, index) => {
            const optionId = question.optionIds?.[index] ?? index;
            return (
              <label key={optionId} className={`flex items-start gap-3 rounded-lg border-2 p-4 ${selectedMultipleIds.includes(optionId) ? 'border-primary bg-primary/5' : 'border-gray-200'}`}>
                <input type="checkbox" checked={selectedMultipleIds.includes(optionId)} onChange={(event) => toggleMultiple(index, event.target.checked)} className="mt-1" />
                <div className="flex-1"><RichMathContent>{option}</RichMathContent></div>
              </label>
            );
          })}
        </div>
      ) : question.type === 'blank' ? (
        <input aria-labelledby={questionTextId} value={typeof selectedAnswer === 'string' ? selectedAnswer : ''} onChange={(event) => onAnswerSelect(question.id, event.target.value)} className="w-full rounded-lg border-2 border-gray-200 p-3" placeholder="Type your answer…" />
      ) : question.type === 'essay' ? (
        <textarea aria-labelledby={questionTextId} value={typeof selectedAnswer === 'string' ? selectedAnswer : ''} onChange={(event) => onAnswerSelect(question.id, event.target.value)} className="w-full rounded-lg border-2 border-gray-200 p-4" rows={6} placeholder="Write your answer..." />
      ) : question.options?.length ? (
        <div className="space-y-3" role="radiogroup" aria-labelledby={questionTextId}>
          {question.options.map((option, index) => {
            const isSelected = selectedAnswer === option.toString() || selectedAnswer === index;
            return (
              <label key={question.optionIds?.[index] ?? index} className={`flex items-start p-4 rounded-lg border-2 cursor-pointer ${isSelected ? 'border-primary bg-primary/5' : 'border-gray-200'}`}>
                <input type="radio" name={radioName} value={option.toString()} checked={isSelected} onChange={() => onAnswerSelect(question.id, option.toString())} className="mr-3 mt-1" />
                <div className="flex-1"><RichMathContent>{option}</RichMathContent></div>
              </label>
            );
          })}
        </div>
      ) : null}

      {isStudyMode && feedback && (
        <div className={`mt-6 p-4 rounded-lg ${feedback.correct === true ? 'bg-green-50 border border-green-200' : feedback.correct === false ? 'bg-red-50 border border-red-200' : 'bg-blue-50 border border-blue-200'}`}>
          <p className="font-semibold">{feedback.correct === true ? 'Correct!' : feedback.correct === false ? 'Incorrect.' : 'Answer recorded.'}</p>
          {feedback.explanation && <RichMathContent className="mt-1 text-sm">{feedback.explanation}</RichMathContent>}
        </div>
      )}
    </div>
  );
};

export default ExamQuestionCard;
