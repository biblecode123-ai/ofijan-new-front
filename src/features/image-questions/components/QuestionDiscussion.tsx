"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  MessageSquare,
  Send,
  CornerDownRight,
  Loader2,
  Lock,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@shared/contexts/AuthContext";
import {
  imageQuestionApi,
  ImageQuestionComment,
} from "../imageQuestionApi";

interface QuestionDiscussionProps {
  questionId: number;
  questionNumber: number;
  onCommentCountUpdate?: (count: number) => void;
}

export function QuestionDiscussion({
  questionId,
  questionNumber,
  onCommentCountUpdate,
}: QuestionDiscussionProps) {
  const { user, isLoggedIn } = useAuth();
  const [comments, setComments] = useState<ImageQuestionComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [replyingToId, setReplyingToId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState("");
  const [replySubmitting, setReplySubmitting] = useState(false);

  const loadComments = async () => {
    setLoading(true);
    try {
      const data = await imageQuestionApi.getQuestionComments(questionId);
      setComments(data);
      // Calculate total count including replies
      let total = data.length;
      data.forEach((c) => {
        if (c.replies) total += c.replies.length;
      });
      onCommentCountUpdate?.(total);
    } catch (err: any) {
      console.error("Failed to load comments:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComments();
    setNewComment("");
    setReplyingToId(null);
  }, [questionId]);

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    if (!isLoggedIn) {
      toast.error("Please login to participate in the discussion.");
      return;
    }

    setSubmitting(true);
    try {
      await imageQuestionApi.postComment(questionId, newComment.trim());
      toast.success("Comment posted!");
      setNewComment("");
      await loadComments();
    } catch (err: any) {
      toast.error(err?.message || "Failed to post comment.");
    } finally {
      setSubmitting(false);
    }
  };

  const handlePostReply = async (commentId: number) => {
    if (!replyText.trim()) return;

    if (!isLoggedIn) {
      toast.error("Please login to post a reply.");
      return;
    }

    setReplySubmitting(true);
    try {
      await imageQuestionApi.postReply(commentId, replyText.trim());
      toast.success("Reply posted!");
      setReplyText("");
      setReplyingToId(null);
      await loadComments();
    } catch (err: any) {
      toast.error(err?.message || "Failed to post reply.");
    } finally {
      setReplySubmitting(false);
    }
  };

  const formatTime = (isoString?: string) => {
    if (!isoString) return "";
    try {
      const date = new Date(isoString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return "just now";
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      const diffDays = Math.floor(diffHours / 24);
      if (diffDays < 7) return `${diffDays}d ago`;
      return date.toLocaleDateString();
    } catch {
      return "";
    }
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      {/* Discussion Header */}
      <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-semibold text-sm text-slate-900 dark:text-white">
              Discussion
            </h3>
            <p className="text-[11px] text-slate-500">
              Question {questionNumber} inquiries & explanations
            </p>
          </div>
        </div>

        <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
          {comments.reduce((acc, c) => acc + 1 + (c.replies?.length || 0), 0)} comments
        </span>
      </div>

      {/* Comments List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-[220px]">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-48 text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-500 mb-2" />
            <p className="text-xs">Loading discussion...</p>
          </div>
        ) : comments.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-center text-slate-400 p-6">
            <MessageSquare className="w-8 h-8 mb-2 opacity-30 text-indigo-500" />
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No comments yet
            </p>
            <p className="text-xs text-slate-400 mt-1 max-w-xs">
              Be the first to ask a question or provide an explanation for this screenshot.
            </p>
          </div>
        ) : (
          comments.map((comment) => (
            <div key={comment.id} className="space-y-2 group">
              {/* Top-level comment */}
              <div className="p-3.5 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800/80 space-y-1.5 transition hover:bg-slate-50 dark:hover:bg-slate-800/80">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center font-bold text-xs text-indigo-600 dark:text-indigo-400">
                      {comment.user?.name ? comment.user.name.charAt(0).toUpperCase() : "U"}
                    </div>
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {comment.user?.name || "Student"}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {formatTime(comment.created_at)}
                  </span>
                </div>

                <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed pl-8">
                  {comment.comment}
                </p>

                {/* Reply trigger button */}
                <div className="pl-8 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setReplyingToId(replyingToId === comment.id ? null : comment.id);
                      setReplyText("");
                    }}
                    className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                  >
                    <CornerDownRight className="w-3 h-3" />
                    Reply
                  </button>
                </div>
              </div>

              {/* Threaded Replies */}
              {comment.replies && comment.replies.length > 0 && (
                <div className="ml-6 space-y-2 border-l-2 border-indigo-100 dark:border-slate-800 pl-3">
                  {comment.replies.map((reply) => (
                    <div
                      key={reply.id}
                      className="p-3 rounded-lg bg-slate-50/50 dark:bg-slate-900/40 border border-slate-100/80 dark:border-slate-800/60 space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center font-bold text-[10px] text-slate-700 dark:text-slate-300">
                            {reply.user?.name ? reply.user.name.charAt(0).toUpperCase() : "U"}
                          </div>
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                            {reply.user?.name || "Student"}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400">
                          {formatTime(reply.created_at)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed pl-7">
                        {reply.comment}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Sub-reply inline form */}
              {replyingToId === comment.id && (
                <div className="ml-6 pl-3 border-l-2 border-indigo-200 dark:border-indigo-900 pt-1">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder={`Reply to ${comment.user?.name || "student"}...`}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handlePostReply(comment.id);
                        }
                      }}
                      className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                    <button
                      type="button"
                      disabled={replySubmitting || !replyText.trim()}
                      onClick={() => handlePostReply(comment.id)}
                      className="px-3 py-1.5 text-xs rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium disabled:opacity-50 transition"
                    >
                      {replySubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Post"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setReplyingToId(null)}
                      className="px-2 py-1.5 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Bottom Comment Input or Guest Login Prompt */}
      <div className="p-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
        {!isLoggedIn ? (
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 text-xs">
            <span className="flex items-center gap-1.5 text-indigo-950 dark:text-indigo-200">
              <Lock className="w-3.5 h-3.5 text-indigo-500" />
              Log in to ask or answer questions
            </span>
            <Link
              href="/login"
              className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Sign In &rarr;
            </Link>
          </div>
        ) : (
          <form onSubmit={handlePostComment} className="flex gap-2">
            <input
              type="text"
              placeholder={`Write a comment on Question ${questionNumber}...`}
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              className="flex-1 px-3.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
            />
            <button
              type="submit"
              disabled={submitting || !newComment.trim()}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-40 transition shadow-sm"
            >
              {submitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <>
                  <span>Post</span>
                  <Send className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
