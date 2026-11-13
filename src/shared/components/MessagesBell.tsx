"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MessageSquare, X, Loader2, Inbox, CheckCheck, Send } from "lucide-react";
import { tutorMessageApi } from "@shared/lib/apiClient";
import { useAuth } from "@shared/contexts/AuthContext";

/**
 * Navbar messages bell. Fetches the current user's messages (GET /messages),
 * shows an unread-count badge, and lets the user open a dropdown to preview
 * recent conversations. Marking a message as read calls PUT /messages/{id}/read.
 */

interface TutorMessage {
  id: number | string;
  sender_id?: number | string;
  receiver_id?: number | string;
  message?: string;
  is_read?: boolean;
  created_at?: string;
  sender?: { id: number | string; name?: string } | null;
  receiver?: { id: number | string; name?: string } | null;
}

interface MessagesPayload {
  success?: boolean;
  data?: TutorMessage[] | { data?: TutorMessage[] };
}

function unwrapMessages(payload: MessagesPayload | undefined): TutorMessage[] {
  const data = payload?.data;
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.data)) return data.data;
  return [];
}

function timeAgo(iso?: string): string {
  if (!iso) return "";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const seconds = Math.floor((Date.now() - then) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export default function MessagesBell() {
  const { user, isLoggedIn } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sendingId, setSendingId] = useState<number | string | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const myId = user?.id ? String(user.id) : null;

  const fetchMessages = useCallback(async () => {
    if (!isLoggedIn) return;
    setLoading(true);
    setError(null);
    try {
      const res = (await tutorMessageApi.getMyMessages()) as MessagesPayload;
      setMessages(unwrapMessages(res));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load messages");
    } finally {
      setLoading(false);
    }
  }, [isLoggedIn]);

  // Refresh when the dropdown opens, and on a slow polling interval.
  useEffect(() => {
    if (!isLoggedIn) return;
    void fetchMessages();
    const t = setInterval(() => void fetchMessages(), 60000);
    return () => clearInterval(t);
  }, [fetchMessages, isLoggedIn]);

  // Close on outside click.
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const unreadCount = messages.filter(m => !m.is_read && m.receiver_id != null && String(m.receiver_id) === myId).length;

  const markRead = useCallback(async (msg: TutorMessage) => {
    if (msg.is_read || sendingId != null) return;
    setSendingId(msg.id);
    try {
      await tutorMessageApi.markAsRead(msg.id);
      setMessages(prev => prev.map(m => (String(m.id) === String(msg.id) ? { ...m, is_read: true } : m)));
    } catch {
      /* keep the unread badge; marking read is best-effort */
    } finally {
      setSendingId(null);
    }
  }, [sendingId]);

  const otherPartyName = (msg: TutorMessage): string => {
    const other = myId && String(msg.sender_id) === myId ? msg.receiver : msg.sender;
    return other?.name || "Tutor";
  };

  const visible = messages.slice(0, 20);

  return (
    <div className="relative" ref={wrapRef}>
      <button
        onClick={() => { if (!open) void fetchMessages(); setOpen(!open); }}
        className="relative p-2 rounded-xl text-gray-300 hover:text-white hover:bg-white/10 transition-all"
        aria-label={`Messages${unreadCount ? ` (${unreadCount} unread)` : ""}`}
      >
        <MessageSquare className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 border-2 border-[#594fb6] text-white text-[10px] font-bold flex items-center justify-center">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-3 w-80 sm:w-96 bg-gray-900/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-gradient-to-r from-primary/20 to-primary-dark/20">
            <h3 className="text-white font-bold text-sm flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-primary" /> Messages
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 bg-red-500/90 rounded-full text-[10px] font-bold">{unreadCount} new</span>
              )}
            </h3>
            <button onClick={() => setOpen(false)} className="p-1 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="max-h-80 overflow-y-auto">
            {loading && messages.length === 0 ? (
              <div className="flex items-center justify-center gap-2 py-10 text-gray-400 text-sm">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading messages...
              </div>
            ) : error && messages.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <Inbox className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                <p className="text-sm text-gray-400">{error}</p>
              </div>
            ) : visible.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <Inbox className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                <p className="text-sm text-gray-400 mb-3">No messages yet.</p>
                <Link
                  href="/tutor-marketplace"
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                >
                  <Send className="w-3.5 h-3.5" /> Find a tutor to message
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-white/5">
                {visible.map(msg => {
                  const incoming = myId && String(msg.receiver_id) === myId;
                  const isUnread = incoming && !msg.is_read;
                  return (
                    <button
                      key={msg.id}
                      onClick={() => void markRead(msg)}
                      className={`w-full text-left px-5 py-3.5 transition-colors group ${isUnread ? "bg-white/5 hover:bg-white/10" : "hover:bg-white/5"}`}
                      disabled={sendingId === msg.id}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-sm font-semibold text-white truncate flex items-center gap-1.5">
                          {isUnread && <span className="w-2 h-2 rounded-full bg-blue-400 flex-shrink-0" />}
                          {otherPartyName(msg)}
                        </span>
                        <span className="text-[10px] text-gray-500 flex-shrink-0">{timeAgo(msg.created_at)}</span>
                      </div>
                      <p className="text-xs text-gray-400 line-clamp-2">{msg.message || "No content"}</p>
                      {isUnread && sendingId === msg.id && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-blue-400 mt-1">
                          <Loader2 className="w-3 h-3 animate-spin" /> Marking read...
                        </span>
                      )}
                      {isUnread && sendingId !== msg.id && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-blue-400 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <CheckCheck className="w-3 h-3" /> Mark as read
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="px-5 py-3 border-t border-white/10 bg-white/5">
            <Link
              href="/tutor-marketplace"
              onClick={() => setOpen(false)}
              className="block text-center text-xs font-semibold text-primary hover:text-primary-light hover:underline"
            >
              Find more tutors →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
