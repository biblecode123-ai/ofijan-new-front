"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  MessageSquare, Send, Loader2, Inbox, ChevronLeft, ChevronUp, ArrowLeft, CheckCheck, User as UserIcon, Search, X,
} from "lucide-react";
import { tutorMessageApi, flattenValidationErrors } from "@shared/lib/apiClient";
import { useAuth } from "@shared/contexts/AuthContext";

/**
 * Tutor Messages inbox.
 *
 * Backed by the real backend (routes/api/v1/tutor.php → TutorController):
 * - GET  /messages/conversations → conversations grouped server-side by the
 *                                  other party (unread counts included)
 * - POST /messages/send          → send { receiver_id, message } (max 2000 chars)
 * - PUT  /messages/{id}/read     → mark one message as read
 *
 * The backend does the grouping, so this page no longer fetches every message
 * page and groups them client-side.
 */

interface TutorMessage {
  id: number | string;
  sender_id?: number | string;
  receiver_id?: number | string;
  message?: string;
  is_read?: boolean;
  created_at?: string;
  sender?: { id?: number | string; name?: string; email?: string } | null;
  receiver?: { id?: number | string; name?: string; email?: string } | null;
}

interface ConversationPayload {
  user?: { id?: number | string; name?: string; email?: string } | null;
  unread_count?: number;
  message_count?: number;
  last_message?: TutorMessage | null;
  page?: number;
  has_more?: boolean;
  messages?: TutorMessage[];
}

interface ConversationsPayload {
  data?: ConversationPayload[];
  meta?: { server_time?: string };
}

function unwrapConversations(payload: ConversationsPayload | undefined): ConversationPayload[] {
  return Array.isArray(payload?.data) ? payload.data : [];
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

interface Conversation {
  otherId: string;
  otherName: string;
  otherEmail?: string;
  messages: TutorMessage[];
  unreadCount: number;
  hasMore: boolean;
}

export default function TutorMessagesPage({
  initialWith,
  initialWithName,
}: {
  /** User id of a tutor to open a (possibly new) thread with (from ?with=). */
  initialWith?: string;
  /** Tutor display name to use for a brand-new thread (?name=). */
  initialWithName?: string;
}) {
  const { user, isLoggedIn } = useAuth();
  const myId = user?.id != null ? String(user.id) : null;

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sendingReadIds, setSendingReadIds] = useState<Set<string>>(new Set());
  // Older-history chunks loaded per conversation (page 2+), oldest-first. Kept
  // separate from `conversations` so the 60s poll refresh never wipes them.
  const [olderByConv, setOlderByConv] = useState<Record<string, TutorMessage[]>>({});
  const [hasMoreByConv, setHasMoreByConv] = useState<Record<string, boolean>>({});
  const [loadingEarlier, setLoadingEarlier] = useState(false);
  const [earlierError, setEarlierError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const scrollAnchorRef = useRef<number | null>(null);
  // Anchor (meta.server_time) for the next lightweight ?since= delta poll.
  const sinceRef = useRef<string | null>(null);
  // Whether the user is scrolled near the newest message — used so frequent
  // delta appends don't yank someone who's reading old history.
  const nearBottomRef = useRef(true);
  const threadRef = useRef<HTMLDivElement>(null);

  // Debounce the search box so keystrokes don't fire a request each time.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const fetchConversations = useCallback(async () => {
    if (!isLoggedIn) return;
    setLoading(true);
    setError(null);
    try {
      const payload = (await tutorMessageApi.getConversations(
        debouncedSearch ? { search: debouncedSearch } : undefined,
      )) as ConversationsPayload;
      const raw = unwrapConversations(payload);
      const convs: Conversation[] = raw
        .filter(c => c.user?.id != null)
        .map(c => ({
          otherId: String(c.user!.id),
          otherName: c.user?.name || "Tutor",
          otherEmail: c.user?.email,
          messages: [...(c.messages ?? [])].sort(
            (a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime(),
          ),
          unreadCount: typeof c.unread_count === "number" ? c.unread_count : 0,
          hasMore: Boolean(c.has_more),
        }));
      // Arrived from a "Message this tutor" link — make sure a thread exists
      // for them even if nothing has been exchanged yet (first send creates it).
      if (initialWith && !convs.some(c => c.otherId === String(initialWith))) {
        convs.unshift({
          otherId: String(initialWith),
          otherName: initialWithName || "Tutor",
          messages: [],
          unreadCount: 0,
          hasMore: false,
        });
      }
      // While searching, don't inject the ?with= synthetic thread — it may not
      // match the term and would pollute the filtered results.
      if (initialWith && !debouncedSearch && !convs.some(c => c.otherId === String(initialWith))) {
        convs.unshift({
          otherId: String(initialWith),
          otherName: initialWithName || "Tutor",
          messages: [],
          unreadCount: 0,
          hasMore: false,
        });
      }
      setConversations(convs);
      sinceRef.current = payload?.meta?.server_time ?? sinceRef.current;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load conversations");
    } finally {
      setLoading(false);
    }
  }, [isLoggedIn, initialWith, initialWithName, debouncedSearch]);

  // Lightweight delta poll: only conversations with new messages since the last
  // anchor, so the server isn't asked to regroup everything every time.
  const pollDeltas = useCallback(async () => {
    if (!isLoggedIn) return;
    if (debouncedSearch) return; // don't merge deltas into a filtered list
    if (!sinceRef.current) return; // initial full fetch hasn't anchored yet
    try {
      const payload = (await tutorMessageApi.getConversations({ since: sinceRef.current })) as ConversationsPayload;
      const raw = unwrapConversations(payload);
      if (raw.length > 0) {
        setConversations(prev => {
          const next = [...prev];
          for (const d of raw) {
            const otherId = d.user?.id != null ? String(d.user.id) : null;
            if (!otherId) continue;
            const newMsgs = [...(d.messages ?? [])].sort(
              (a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime(),
            );
            const idx = next.findIndex(c => c.otherId === otherId);
            if (idx === -1) {
              // Brand-new conversation appeared.
              next.push({
                otherId,
                otherName: d.user?.name || "Tutor",
                otherEmail: d.user?.email,
                messages: newMsgs,
                unreadCount: typeof d.unread_count === "number" ? d.unread_count : 0,
                hasMore: Boolean(d.has_more),
              });
            } else {
              const existing = next[idx];
              const seen = new Set(existing.messages.map(m => String(m.id)));
              const fresh = newMsgs.filter(m => !seen.has(String(m.id)));
              next[idx] = {
                ...existing,
                otherName: d.user?.name || existing.otherName,
                otherEmail: d.user?.email || existing.otherEmail,
                messages: [...existing.messages, ...fresh],
                unreadCount: typeof d.unread_count === "number" ? d.unread_count : existing.unreadCount,
              };
            }
          }
          // Re-sort by most recent activity (newest last-message first).
          next.sort((a, b) => {
            const at = new Date(a.messages[a.messages.length - 1]?.created_at || 0).getTime();
            const bt = new Date(b.messages[b.messages.length - 1]?.created_at || 0).getTime();
            return bt - at;
          });
          return next;
        });
      }
      sinceRef.current = payload?.meta?.server_time ?? sinceRef.current;
    } catch {
      // Silent — the next tick or a focus refresh retries.
    }
  }, [isLoggedIn, debouncedSearch]);

  // Initial full load, then a lightweight delta poll every 15s; refetch
  // everything when the tab regains focus (catches anything missed).
  useEffect(() => {
    void fetchConversations();
    const t = setInterval(() => void pollDeltas(), 15000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void fetchConversations();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [fetchConversations, pollDeltas]);

  const active = conversations.find(c => c.otherId === selectedId) ?? null;
  // Older chunks already loaded for the active thread (oldest-first) + whether
  // even older messages remain beyond what we've fetched so far.
  const activeOlder = active ? (olderByConv[active.otherId] ?? []) : [];
  const activeHasMore = active ? (hasMoreByConv[active.otherId] ?? active.hasMore) : false;
  // Merge older + newest pages, deduped by id so a page shift after new
  // messages arrive can't render the same message twice.
  const threadMessages = useMemo(() => {
    if (!active) return [];
    const seen = new Set<string>();
    return [...activeOlder, ...active.messages].filter(m => {
      const key = String(m.id);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [active, activeOlder, active?.messages]);

  // Load the next (older) page of the active conversation's thread.
  const loadEarlier = useCallback(async () => {
    if (!active || !activeHasMore || loadingEarlier) return;
    setLoadingEarlier(true);
    setEarlierError(null);
    // Anchor the current view so prepending older messages doesn't move it.
    const el = threadRef.current;
    scrollAnchorRef.current = el ? el.scrollHeight - el.scrollTop : null;
    try {
      const nextPage = Math.floor(activeOlder.length / 100) + 2;
      const payload = (await tutorMessageApi.getConversations({ with: active.otherId, page: nextPage })) as ConversationsPayload;
      const target = unwrapConversations(payload).find(
        c => c.user?.id != null && String(c.user.id) === active.otherId,
      );
      if (target) {
        const chunk = [...(target.messages ?? [])].sort(
          (a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime(),
        );
        setOlderByConv(prev => ({ ...prev, [active.otherId]: [...chunk, ...(prev[active.otherId] ?? [])] }));
        setHasMoreByConv(prev => ({ ...prev, [active.otherId]: Boolean(target.has_more) }));
      }
    } catch (e) {
      setEarlierError(e instanceof Error ? e.message : "Could not load earlier messages");
    } finally {
      setLoadingEarlier(false);
    }
  }, [active, activeHasMore, activeOlder.length, loadingEarlier]);

  // Auto-select: prefer the tutor we arrived to message (?with=), otherwise
  // the most recent conversation. Never re-snaps an existing selection back —
  // except while searching, when a filtered-out selection falls back to the
  // first match so the thread pane never dangles.
  useEffect(() => {
    if (selectedId) {
      if (debouncedSearch && conversations.length > 0 && !conversations.some(c => c.otherId === selectedId)) {
        setSelectedId(conversations[0].otherId);
      }
      return;
    }
    if (initialWith && conversations.some(c => c.otherId === String(initialWith))) {
      setSelectedId(String(initialWith));
    } else if (conversations.length > 0) {
      setSelectedId(conversations[0].otherId);
    }
  }, [conversations, selectedId, initialWith, debouncedSearch]);

  const unreadIn = useCallback((conv: Conversation): TutorMessage[] => {
    return conv.messages.filter(m =>
      myId != null && String(m.receiver_id) === myId && !m.is_read,
    );
  }, [myId]);

  // Mark all incoming unread messages of the opened conversation as read.
  useEffect(() => {
    if (!active) return;
    const unread = unreadIn(active);
    if (unread.length === 0) return;
    const ids = new Set(unread.map(m => String(m.id)));
    setSendingReadIds(prev => new Set([...prev, ...ids]));
    Promise.all(unread.map(m => tutorMessageApi.markAsRead(m.id).catch(() => null)))
      .finally(() => {
        setSendingReadIds(prev => {
          const next = new Set(prev);
          ids.forEach(id => next.delete(id));
          return next;
        });
      });
    setConversations(prev => prev.map(c =>
      c.otherId === active.otherId
        ? {
            ...c,
            unreadCount: Math.max(0, c.unreadCount - ids.size),
            messages: c.messages.map(m => (ids.has(String(m.id)) ? { ...m, is_read: true } : m)),
          }
        : c,
    ));
  }, [active, myId, unreadIn]);

  const sendReply = useCallback(async () => {
    if (!active || !replyText.trim()) return;
    setSending(true);
    setSendError(null);
    try {
      const res = (await tutorMessageApi.send({ receiver_id: active.otherId, message: replyText.trim() })) as { data?: TutorMessage };
      const created = res?.data;
      const append = (m: TutorMessage) => {
        nearBottomRef.current = true; // jump to the message you just sent
        setConversations(prev => prev.map(c =>
          c.otherId === active.otherId ? { ...c, messages: [...c.messages, m] } : c,
        ));
      };
      if (created) {
        append(created);
      } else {
        // Optimistic fallback if the backend doesn't echo the created message.
        append({
          id: `tmp-${Date.now()}`,
          sender_id: myId != null ? Number(myId) : undefined,
          receiver_id: Number(active.otherId),
          message: replyText.trim(),
          is_read: false,
          created_at: new Date().toISOString(),
          sender: { id: myId != null ? Number(myId) : undefined, name: user?.name },
          receiver: { id: Number(active.otherId), name: active.otherName },
        });
      }
      setReplyText("");
    } catch (e) {
      const err = e as Error & { errors?: unknown };
      setSendError(flattenValidationErrors(err?.errors) || err.message || "Could not send your message");
    } finally {
      setSending(false);
    }
  }, [active, replyText, myId, user?.name]);

  // On conversation switch, always jump to the newest message.
  useEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [active?.otherId]);

  // When new messages arrive, scroll to the newest only if the user is already
  // near the bottom — don't yank someone reading old history.
  useEffect(() => {
    const el = threadRef.current;
    if (el && nearBottomRef.current) el.scrollTop = el.scrollHeight;
  }, [active?.messages.length]);

  // After older messages are prepended, restore the previously visible position
  // so the user's place in the thread doesn't jump.
  useEffect(() => {
    const el = threadRef.current;
    if (el && scrollAnchorRef.current != null) {
      el.scrollTop = el.scrollHeight - scrollAnchorRef.current;
      scrollAnchorRef.current = null;
    }
  }, [activeOlder.length]);

  const totalUnread = conversations.reduce((sum, c) => sum + c.unreadCount, 0);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-br from-[#594fb6] via-[#4c3fa8] to-[#3b2f8f] text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          <Link href="/student/profile" className="inline-flex items-center gap-2 text-white/70 hover:text-white text-sm transition mb-4">
            <ArrowLeft className="w-4 h-4" /> Back to Profile
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-3">
              <MessageSquare className="w-7 h-7 text-yellow-300" /> My Messages
            </h1>
            {!debouncedSearch && totalUnread > 0 && (
              <span className="px-3 py-1 text-xs font-bold rounded-full bg-red-500/90 text-white">
                {totalUnread} unread
              </span>
            )}
          </div>
          <p className="text-white/70 text-sm mt-2">
            Conversation with the tutors you've connected with.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {loading && conversations.length === 0 ? (
          <div className="flex items-center justify-center gap-2 py-16 text-gray-400 text-sm">
            <Loader2 className="w-5 h-5 animate-spin" /> {debouncedSearch ? "Searching..." : "Loading messages..."}
          </div>
        ) : error && conversations.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-gray-100 shadow-sm">
            <Inbox className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-600 font-medium mb-1">{error}</p>
            <button onClick={() => void fetchConversations()} className="mt-3 text-primary hover:underline text-sm font-medium">
              Retry
            </button>
          </div>
        ) : conversations.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-gray-100 shadow-sm">
            {debouncedSearch ? (
              <Search className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            ) : (
              <MessageSquare className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            )}
            <p className="text-gray-600 font-medium mb-1">
              {debouncedSearch ? "No tutors match your search." : "No messages yet."}
            </p>
            <p className="text-sm text-gray-400 mb-4">
              {debouncedSearch
                ? "Try a different name, or clear the search to see all conversations."
                : "Request a tutor or send a message from the marketplace to start a conversation."}
            </p>
            {debouncedSearch ? (
              <button
                onClick={() => setSearch("")}
                className="inline-flex px-5 py-2.5 bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-bold rounded-xl hover:shadow-md hover:shadow-primary/25 transition-all"
              >
                <X className="w-4 h-4 mr-2" /> Clear Search
              </button>
            ) : (
              <Link
                href="/tutor-marketplace"
                className="inline-flex px-5 py-2.5 bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-bold rounded-xl hover:shadow-md hover:shadow-primary/25 transition-all"
              >
                <Send className="w-4 h-4 mr-2" /> Find a Tutor
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Conversation list */}
            <div className="lg:col-span-1 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
              <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/60 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Conversations</span>
                {debouncedSearch && conversations.length > 0 && (
                  <span className="text-[10px] font-semibold text-gray-400">
                    {conversations.length} match{conversations.length === 1 ? "" : "es"}
                  </span>
                )}
              </div>
              <div className="px-3 py-2.5 border-b border-gray-100 bg-white">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                  <input
                    type="text"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search tutors..."
                    className="w-full pl-9 pr-8 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                  />
                  {search && (
                    <button
                      onClick={() => setSearch("")}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
              <div className="flex-1 overflow-y-auto lg:max-h-[55vh]">
                {conversations.map(conv => {
                const unread = conv.unreadCount;
                const last = conv.messages[conv.messages.length - 1];
                const isActive = conv.otherId === selectedId;
                return (
                  <button
                    key={conv.otherId}
                    onClick={() => setSelectedId(conv.otherId)}
                    className={`w-full text-left px-4 py-3.5 transition-colors flex items-center gap-3 border-b border-gray-50 ${isActive ? "bg-primary/5" : "hover:bg-gray-50"}`}
                  >
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center text-white font-bold flex-shrink-0">
                      {conv.otherName.charAt(0).toUpperCase() || "T"}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-gray-900 truncate">{conv.otherName}</span>
                        <span className="text-[10px] text-gray-400 flex-shrink-0">{timeAgo(last?.created_at)}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p className={`text-xs truncate ${unread > 0 ? "text-gray-700 font-semibold" : "text-gray-400"}`}>
                          {last?.message || "No content"}
                        </p>
                        {unread > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">
                            {unread}
                          </span>
                        )}
                      </div>
                    </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active thread */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
              {active ? (
                <>
                  <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/60 flex items-center gap-3">
                    <button onClick={() => setSelectedId(null)} className="lg:hidden p-1 rounded-lg hover:bg-gray-200 text-gray-500 transition">
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center text-white font-bold flex-shrink-0">
                      {active.otherName.charAt(0).toUpperCase() || "T"}
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-bold text-gray-900 truncate">{active.otherName}</h2>
                      <p className="text-xs text-gray-500 truncate">{active.otherEmail || "Tutor"}</p>
                    </div>
                  </div>

                  <div
                    ref={threadRef}
                    onScroll={() => {
                      const el = threadRef.current;
                      if (el) nearBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
                    }}
                    className="flex-1 px-5 py-5 space-y-3 max-h-[46vh] lg:max-h-[52vh] overflow-y-auto bg-gray-50/30"
                  >
                    {activeHasMore && (
                      <div className="flex flex-col items-center gap-2">
                        <button
                          onClick={() => void loadEarlier()}
                          disabled={loadingEarlier}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-primary bg-primary/10 hover:bg-primary/20 transition-all disabled:opacity-50 disabled:cursor-wait"
                        >
                          {loadingEarlier ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ChevronUp className="w-3.5 h-3.5" />}
                          {loadingEarlier ? "Loading..." : "Load earlier messages"}
                        </button>
                        {earlierError && (
                          <p className="text-[11px] text-red-500 bg-red-50 border border-red-100 rounded-lg px-3 py-1.5">{earlierError}</p>
                        )}
                      </div>
                    )}
                    {threadMessages.map(m => {
                      const isMine = myId != null && String(m.sender_id) === myId;
                      const isMarking = sendingReadIds.has(String(m.id));
                      return (
                        <div key={String(m.id)} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                          <div className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-sm shadow-sm ${isMine
                            ? "bg-gradient-to-r from-primary to-primary-dark text-white rounded-br-md"
                            : "bg-white border border-gray-200 text-gray-800 rounded-bl-md"
                          }`}>
                            <p className="whitespace-pre-wrap break-words">{m.message || ""}</p>
                            <div className={`flex items-center gap-1.5 mt-1 text-[10px] ${isMine ? "text-white/70" : "text-gray-400"}`}>
                              {timeAgo(m.created_at) || "—"}
                              {isMine && (
                                <CheckCheck className={`w-3 h-3 ${m.is_read ? "text-yellow-300" : "opacity-50"}`} />
                              )}
                              {!isMine && isMarking && <Loader2 className="w-3 h-3 animate-spin" />}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="px-5 py-4 border-t border-gray-100 bg-white">
                    {sendError && (
                      <p className="text-xs text-red-500 mb-2 bg-red-50 border border-red-100 rounded-lg px-3 py-2">{sendError}</p>
                    )}
                    <div className="flex items-end gap-2">
                      <textarea
                        rows={2}
                        maxLength={2000}
                        value={replyText}
                        onChange={e => setReplyText(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault();
                            void sendReply();
                          }
                        }}
                        placeholder={`Message ${active.otherName}...`}
                        className="flex-1 px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all resize-none"
                      />
                      <button
                        onClick={() => void sendReply()}
                        disabled={sending || !replyText.trim()}
                        className="px-4 py-2.5 bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-bold rounded-xl hover:shadow-md hover:shadow-primary/25 transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                        <span className="hidden sm:inline">Send</span>
                      </button>
                    </div>
                    <div className="text-right text-[11px] text-gray-400 mt-1">{replyText.length}/2000</div>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center py-16 text-center px-6">
                  <MessageSquare className="w-12 h-12 text-gray-300 mb-3" />
                  <p className="text-gray-500 font-medium">Select a conversation to start chatting</p>
                  <p className="text-sm text-gray-400 mt-1 flex items-center gap-1">
                    <UserIcon className="w-3.5 h-3.5" /> Messages with your tutors appear here
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
