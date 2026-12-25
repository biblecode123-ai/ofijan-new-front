"use client";

import { useState } from "react";
import { Sparkles, Bot, Send, X } from "lucide-react";
import { aiAPI } from "@shared/lib/apiClient";

interface AITutorModalProps {
  isOpen: boolean;
  onClose: () => void;
  topicName?: string;
  questionId?: number;
}

type TutorMessage = { sender: "user" | "ai"; text: string };

export default function AITutorModal({
  isOpen,
  onClose,
  topicName = "your study topic",
  questionId,
}: AITutorModalProps) {
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<TutorMessage[]>([
    {
      sender: "ai",
      text: questionId
        ? `I can help explain the selected question in ${topicName}. Ask what you found confusing, or tell me why you chose an answer.`
        : "This tutor currently needs a selected question to provide a reliable explanation. Open it from a practice question to continue.",
    },
  ]);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const userText = prompt.trim();
    if (!userText || loading) return;

    if (!questionId) {
      setMessages((prev) => [
        ...prev,
        { sender: "user", text: userText },
        {
          sender: "ai",
          text: "I can't answer this as a general topic chat yet because no question context is connected. Please open the tutor from a specific practice question.",
        },
      ]);
      setPrompt("");
      return;
    }

    setMessages((prev) => [...prev, { sender: "user", text: userText }]);
    setPrompt("");
    setLoading(true);

    try {
      const res = await aiAPI.explainQuestion({
        question_id: questionId,
        student_answer: userText,
      });

      if (res.ai_explanation?.trim()) {
        setMessages((prev) => [...prev, { sender: "ai", text: res.ai_explanation! }]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            sender: "ai",
            text: "I couldn't generate a reliable explanation for this question right now. Your question and answer have not been changed. Please try again shortly.",
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: "The explanation service is temporarily unavailable. I won't guess at the answer. Please try again shortly.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
      <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden flex flex-col h-[600px]">
        <div className="bg-gradient-to-r from-[#594fb6] to-[#7b6fd8] text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
              <Bot className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <h3 className="font-extrabold text-lg flex items-center gap-2">
                Ofijan AI Question Tutor <Sparkles className="w-4 h-4 text-amber-300" />
              </h3>
              <p className="text-xs text-white/80">Topic: {topicName}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close AI tutor" className="p-2 rounded-xl hover:bg-white/10 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50/50" aria-live="polite">
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 ${msg.sender === "user" ? "justify-end" : "justify-start"}`}>
              {msg.sender === "ai" && (
                <div className="w-8 h-8 rounded-lg bg-[#594fb6] text-white flex items-center justify-center shrink-0 mt-1">
                  <Bot className="w-4 h-4" />
                </div>
              )}
              <div className={`max-w-lg p-4 rounded-2xl text-sm leading-relaxed ${
                msg.sender === "user"
                  ? "bg-[#594fb6] text-white rounded-tr-xs shadow-sm"
                  : "bg-white border border-gray-200 text-gray-800 rounded-tl-xs shadow-xs"
              }`}>
                {msg.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-xs text-[#594fb6] font-bold">
              <Sparkles className="w-4 h-4 animate-spin" /> Generating an explanation from this question…
            </div>
          )}
        </div>

        <form onSubmit={handleSend} className="p-4 bg-white border-t border-gray-100 flex items-center gap-3">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={questionId ? `Ask about this ${topicName} question…` : "Select a question to enable the tutor"}
            disabled={!questionId || loading}
            aria-label="Ask the AI question tutor"
            className="flex-1 px-4 py-3 bg-gray-100 rounded-xl text-sm border-transparent focus:outline-none focus:ring-2 focus:ring-[#594fb6] disabled:cursor-not-allowed disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!questionId || !prompt.trim() || loading}
            className="px-5 py-3 bg-[#594fb6] hover:bg-[#4a409d] text-white font-bold rounded-xl flex items-center gap-2 transition-all disabled:opacity-50 text-sm"
          >
            <Send className="w-4 h-4" /> Ask
          </button>
        </form>
      </div>
    </div>
  );
}
