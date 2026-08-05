"use client";

import React, { useState } from "react";
import { Sparkles, ChevronDown, ChevronUp, RefreshCw, AlertTriangle } from "lucide-react";
import type { ExplanationLevel } from "@shared/hooks/useAIExplanation";

interface AIExplanationCardProps {
  questionId: string;
  questionText: string;
  correctAnswer: string;
  options?: string[];
  explanation: string | undefined;
  isLoading: boolean;
  error: string | undefined;
  onFetch: (level: ExplanationLevel) => void;
  onClearError: () => void;
}

const LEVELS: { value: ExplanationLevel; label: string; desc: string }[] = [
  { value: "brief", label: "Brief", desc: "1–2 sentence summary" },
  { value: "detailed", label: "Detailed", desc: "Key concepts + pitfalls" },
  { value: "comprehensive", label: "Deep Dive", desc: "Full breakdown + tips" },
];

/** Very light markdown → HTML renderer (bold, italic, bullet lists, numbered lists, headers) */
function sanitizeHtml(html: string): string {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<^<]*)*<\/iframe>/gi, '')
    .replace(/<object\b[^<]*(?:(?!<\/object>)<^<]*)*<\/object>/gi, '')
    .replace(/<embed\b[^>]*\/?>/gi, '')
    .replace(/<form\b[^<]*(?:(?!<\/form>)<^<]*)*<\/form>/gi, '')
    .replace(/on\w+="[^"]*"/gi, '')
    .replace(/on\w+='[^']*'/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/data:text\/html/gi, '');
}

function renderMarkdown(text: string): string {
  return sanitizeHtml(text)
    .replace(/^### (.+)$/gm, "<h3 style='font-size:1rem;font-weight:700;margin:12px 0 4px;color:#1e293b'>$1</h3>")
    .replace(/^## (.+)$/gm, "<h2 style='font-size:1.1rem;font-weight:700;margin:14px 0 6px;color:#1e293b'>$1</h2>")
    .replace(/^# (.+)$/gm, "<h1 style='font-size:1.2rem;font-weight:800;margin:16px 0 8px;color:#1e293b'>$1</h1>")
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/^(\d+)\. (.+)$/gm, "<li style='margin:4px 0;padding-left:4px'>$2</li>")
    .replace(/^[-*] (.+)$/gm, "<li style='margin:4px 0;list-style:disc;padding-left:4px'>$1</li>")
    .replace(/\n\n/g, "</p><p style='margin:8px 0'>")
    .replace(/\n/g, "<br/>");
}

const AIExplanationCard: React.FC<AIExplanationCardProps> = ({
  questionId,
  explanation,
  isLoading,
  error,
  onFetch,
  onClearError,
}) => {
  const [selectedLevel, setSelectedLevel] = useState<ExplanationLevel>("detailed");
  const [expanded, setExpanded] = useState(true);
  const [showLevelPicker, setShowLevelPicker] = useState(false);

  const hasExplanation = !!explanation;
  const isIdle = !isLoading && !hasExplanation && !error;

  const handleFetch = () => {
    setExpanded(true);
    setShowLevelPicker(false);
    onFetch(selectedLevel);
  };

  const handleRetry = () => {
    onClearError();
    onFetch(selectedLevel);
  };

  return (
    <div
      id={`ai-explanation-${questionId}`}
      style={{
        background: "linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)",
        border: "1px solid rgba(139,92,246,0.3)",
        borderRadius: "16px",
        padding: "20px 24px",
        marginTop: "20px",
        boxShadow: "0 4px 24px rgba(139,92,246,0.15), inset 0 1px 0 rgba(255,255,255,0.05)",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Decorative glow */}
      <div
        style={{
          position: "absolute",
          top: "-40px",
          right: "-40px",
          width: "140px",
          height: "140px",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(139,92,246,0.25) 0%, transparent 70%)",
          pointerEvents: "none",
        }}
      />

      {/* Header row */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "10px",
              background: "linear-gradient(135deg, #8b5cf6, #6366f1)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 0 12px rgba(139,92,246,0.5)",
            }}
          >
            <Sparkles style={{ width: "18px", height: "18px", color: "#fff" }} />
          </div>
          <div>
            <p style={{ margin: 0, fontWeight: 700, color: "#e2e8f0", fontSize: "0.95rem" }}>AI Explanation</p>
            <p style={{ margin: 0, color: "rgba(148,163,184,0.8)", fontSize: "0.72rem" }}>Powered by Gemini AI</p>
          </div>
        </div>

        {hasExplanation && (
          <button
            onClick={() => setExpanded((v) => !v)}
            style={{
              background: "rgba(255,255,255,0.07)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: "8px",
              padding: "6px 10px",
              cursor: "pointer",
              color: "#94a3b8",
              display: "flex",
              alignItems: "center",
              gap: "4px",
              fontSize: "0.8rem",
              transition: "all 0.2s",
            }}
          >
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            {expanded ? "Collapse" : "Expand"}
          </button>
        )}
      </div>

      {/* ── IDLE STATE: Show button + level selector ── */}
      {isIdle && (
        <div>
          {/* Level picker toggle */}
          <div style={{ marginBottom: "14px" }}>
            <button
              onClick={() => setShowLevelPicker((v) => !v)}
              style={{
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: "8px",
                padding: "8px 14px",
                cursor: "pointer",
                color: "#94a3b8",
                fontSize: "0.8rem",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                marginBottom: "8px",
              }}
            >
              Depth: <strong style={{ color: "#c4b5fd" }}>{LEVELS.find((l) => l.value === selectedLevel)?.label}</strong>
              {showLevelPicker ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>

            {showLevelPicker && (
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                {LEVELS.map((lvl) => (
                  <button
                    key={lvl.value}
                    onClick={() => { setSelectedLevel(lvl.value); setShowLevelPicker(false); }}
                    style={{
                      padding: "8px 14px",
                      borderRadius: "8px",
                      border: selectedLevel === lvl.value
                        ? "1px solid #8b5cf6"
                        : "1px solid rgba(255,255,255,0.1)",
                      background: selectedLevel === lvl.value
                        ? "rgba(139,92,246,0.2)"
                        : "rgba(255,255,255,0.04)",
                      cursor: "pointer",
                      color: selectedLevel === lvl.value ? "#c4b5fd" : "#94a3b8",
                      fontSize: "0.8rem",
                      textAlign: "left",
                      transition: "all 0.2s",
                    }}
                  >
                    <div style={{ fontWeight: 600 }}>{lvl.label}</div>
                    <div style={{ fontSize: "0.7rem", opacity: 0.7, marginTop: "2px" }}>{lvl.desc}</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Main CTA */}
          <button
            id={`btn-ai-explain-${questionId}`}
            onClick={handleFetch}
            style={{
              width: "100%",
              padding: "12px 20px",
              borderRadius: "10px",
              border: "none",
              background: "linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)",
              color: "#fff",
              fontWeight: 700,
              fontSize: "0.9rem",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              boxShadow: "0 4px 16px rgba(139,92,246,0.4)",
              transition: "all 0.2s",
            }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.transform = "translateY(-1px)"; (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 6px 20px rgba(139,92,246,0.5)"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.transform = "translateY(0)"; (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 4px 16px rgba(139,92,246,0.4)"; }}
          >
            <Sparkles size={16} />
            Get AI Explanation
          </button>
        </div>
      )}

      {/* ── LOADING STATE ── */}
      {isLoading && (
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
            <div
              style={{
                width: "20px",
                height: "20px",
                border: "2px solid rgba(139,92,246,0.3)",
                borderTop: "2px solid #8b5cf6",
                borderRadius: "50%",
                animation: "spin 0.8s linear infinite",
              }}
            />
            <span style={{ color: "#c4b5fd", fontSize: "0.875rem", fontWeight: 500 }}>
              Generating explanation…
            </span>
          </div>
          {/* Skeleton shimmer lines */}
          {[100, 85, 70, 90, 60].map((w, i) => (
            <div
              key={i}
              style={{
                height: "12px",
                borderRadius: "6px",
                background: "linear-gradient(90deg, rgba(139,92,246,0.1) 25%, rgba(139,92,246,0.2) 50%, rgba(139,92,246,0.1) 75%)",
                backgroundSize: "200% 100%",
                animation: "shimmer 1.5s infinite",
                marginBottom: "10px",
                width: `${w}%`,
              }}
            />
          ))}
          <style>{`
            @keyframes spin { to { transform: rotate(360deg); } }
            @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
          `}</style>
        </div>
      )}

      {/* ── ERROR STATE ── */}
      {error && !isLoading && (
        <div
          style={{
            background: "rgba(239,68,68,0.1)",
            border: "1px solid rgba(239,68,68,0.3)",
            borderRadius: "10px",
            padding: "14px 16px",
            display: "flex",
            alignItems: "flex-start",
            gap: "10px",
          }}
        >
          <AlertTriangle size={18} style={{ color: "#f87171", flexShrink: 0, marginTop: "1px" }} />
          <div style={{ flex: 1 }}>
            <p style={{ margin: "0 0 8px", color: "#fca5a5", fontSize: "0.875rem" }}>{error}</p>
            <button
              onClick={handleRetry}
              style={{
                background: "rgba(239,68,68,0.15)",
                border: "1px solid rgba(239,68,68,0.3)",
                borderRadius: "6px",
                padding: "6px 12px",
                cursor: "pointer",
                color: "#f87171",
                fontSize: "0.8rem",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <RefreshCw size={12} /> Retry
            </button>
          </div>
        </div>
      )}

      {/* ── EXPLANATION CONTENT ── */}
      {hasExplanation && expanded && !isLoading && (
        <div>
          <div
            style={{
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: "10px",
              padding: "16px",
              color: "#cbd5e1",
              fontSize: "0.875rem",
              lineHeight: "1.7",
            }}
            dangerouslySetInnerHTML={{ __html: renderMarkdown(explanation!) }}
          />

          {/* Re-generate with different level */}
          <div style={{ marginTop: "14px", display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {LEVELS.filter((l) => l.value !== selectedLevel).map((lvl) => (
              <button
                key={lvl.value}
                onClick={() => { setSelectedLevel(lvl.value); onFetch(lvl.value); }}
                style={{
                  padding: "6px 12px",
                  borderRadius: "8px",
                  border: "1px solid rgba(139,92,246,0.3)",
                  background: "rgba(139,92,246,0.08)",
                  cursor: "pointer",
                  color: "#a78bfa",
                  fontSize: "0.75rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                  transition: "all 0.2s",
                }}
              >
                <Sparkles size={11} /> Try {lvl.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AIExplanationCard;
