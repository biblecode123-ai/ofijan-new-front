"use client";

import { useCallback, useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Flag, Heart, MessageCircle, MessagesSquare, Pin, Send, ShieldCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@shared/contexts/AuthContext';
import { resolveQuestionMediaUrl } from '@shared/lib/questionContent';
import {
  questionDiscussionAPI,
  type QuestionDiscussionItem,
} from '@shared/lib/questionDiscussionApi';

type SortMode = 'helpful' | 'newest' | 'popular';

interface QuestionDiscussionProps {
  questionId: number;
  examId?: number;
  canParticipate: boolean;
}

function displayName(comment: QuestionDiscussionItem): string {
  return comment.author?.name || 'Ofijan student';
}

function DiscussionAvatar({ comment }: { comment: QuestionDiscussionItem }) {
  const avatar = resolveQuestionMediaUrl(comment.author?.avatar);
  if (avatar) {
    return <img src={avatar} alt="" className="h-9 w-9 rounded-full object-cover bg-gray-100" />;
  }
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#594fb6]/10 text-sm font-bold text-[#594fb6]">
      {displayName(comment).charAt(0).toUpperCase()}
    </span>
  );
}

function DiscussionFeed(props: {
  examId?: number;
  comments: QuestionDiscussionItem[];
  currentUserId?: number;
  loading: boolean;
  error: string | null;
  draft: string;
  posting: boolean;
  sort: SortMode;
  onDraftChange: (value: string) => void;
  composerOpen: boolean;
  onComposerOpenChange: (value: boolean) => void;
  onSortChange: (value: SortMode) => void;
  onPost: () => void;
  onLike: (comment: QuestionDiscussionItem) => void;
  onReply: (comment: QuestionDiscussionItem) => void;
  onEdit: (comment: QuestionDiscussionItem) => void;
  onDelete: (comment: QuestionDiscussionItem) => void;
  onReport: (comment: QuestionDiscussionItem) => void;
  onShowReplies: (comment: QuestionDiscussionItem) => void;
  expandedReplies: Record<number, boolean>;
  replies: Record<number, QuestionDiscussionItem[]>;
  replyDrafts: Record<number, string>;
  replyPosting: number | null;
  replyTarget: number | null;
  onReplyDraftChange: (id: number, value: string) => void;
  onSubmitReply: (id: number) => void;
  editingId: number | null;
  editDraft: string;
  onEditDraftChange: (value: string) => void;
  onSaveEdit: (comment: QuestionDiscussionItem) => void;
  onCancelEdit: () => void;
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  onRetry: () => void;
  canParticipate?: boolean;
}) {
  const {
    examId, comments, currentUserId, loading, error, draft, posting, sort, composerOpen, onComposerOpenChange,
    onDraftChange, onSortChange, onPost, onLike, onReply,
    onEdit, onDelete, onReport, onShowReplies, expandedReplies, replies,
    replyDrafts, replyPosting, replyTarget, onReplyDraftChange, onSubmitReply,
    editingId, editDraft, onEditDraftChange, onSaveEdit, onCancelEdit,
    hasMore, loadingMore, onLoadMore, onRetry, canParticipate = false
  } = props;

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-white">
        <button
          type="button"
          onClick={() => onComposerOpenChange(!composerOpen)}
          disabled={Boolean(error) || loading}
          aria-expanded={composerOpen}
          className="flex w-full items-center gap-3 text-left disabled:opacity-50"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#594fb6]/10 text-[#594fb6]">
            <MessageCircle className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1 truncate rounded-full bg-[#f0f2f5] px-4 py-2.5 text-sm text-gray-500">
            Write a comment or ask a question...
          </span>
          <span className="hidden rounded-full bg-[#594fb6] px-4 py-2 text-xs font-semibold text-white sm:inline-flex">Comment</span>
        </button>
        {composerOpen && (
          <div className="mt-3 border-t border-gray-100 pt-3">
            <textarea
              autoFocus
              value={draft}
              disabled={Boolean(error) || loading || !canParticipate}
              onChange={(event) => onDraftChange(event.target.value)}
              maxLength={3000}
              rows={3}
              placeholder={canParticipate ? "Share your explanation or ask fellow students..." : "Discussion is unavailable in this exam mode."}
              className="w-full resize-y rounded-xl border border-gray-200 bg-gray-50 p-3 text-sm text-gray-800 outline-none transition focus:border-[#594fb6] focus:bg-white focus:ring-2 focus:ring-[#594fb6]/10"
            />
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-xs text-gray-400">{draft.length}/3000</span>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => { onDraftChange(''); onComposerOpenChange(false); }} className="rounded-lg px-3 py-2 text-xs font-semibold text-gray-500 hover:bg-gray-100">Cancel</button>
                <button type="button" onClick={onPost} disabled={posting || loading || Boolean(error) || !canParticipate || draft.trim().length < 2} className="inline-flex items-center gap-2 rounded-lg bg-[#594fb6] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#49409c] disabled:cursor-not-allowed disabled:opacity-50">
                  <Send className="h-4 w-4" /> {posting ? 'Posting...' : 'Post comment'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-semibold text-gray-800">{examId ? 'Discussion across this exam' : 'Student comments'}</span>
        {comments.length > 1 && (
          <label className="flex items-center gap-2 text-xs text-gray-500">
            <span>Sort by</span>
            <select aria-label="Sort comments" value={sort} onChange={(event) => onSortChange(event.target.value as SortMode)} className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-600">
              <option value="helpful">Most helpful</option>
              <option value="newest">Newest</option>
              <option value="popular">Most liked</option>
            </select>
          </label>
        )}
      </div>

      {loading && <div className="py-6 text-center text-sm text-gray-500">Loading discussions...</div>}
      {!loading && error && <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"><p>{error}</p><button type="button" onClick={onRetry} className="mt-2 text-xs font-semibold underline">Try again</button></div>}
      {!loading && !error && comments.length === 0 && (
        <div className="rounded-xl bg-[#f7f7f8] px-4 py-7 text-center">
          <MessagesSquare className="mx-auto mb-2 h-8 w-8 text-gray-300" />
          <p className="text-sm font-medium text-gray-700">No comments yet</p>
          <p className="mt-1 text-xs text-gray-500">Be the first to share a helpful explanation.</p>
        </div>
      )}

      {!loading && !error && comments.map((comment) => {
        const isOwner = Number(comment.author?.id) === Number(currentUserId);
        const isExpanded = Boolean(expandedReplies[comment.id]);
        const childReplies = replies[comment.id] || [];
        return (
          <article key={comment.id} className="rounded-xl bg-white py-2">
            <div className="flex items-start gap-3">
              <DiscussionAvatar comment={comment} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {examId && <span className="rounded-md bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-[#594fb6]">Question {comment.question_number ?? '—'}</span>}
                  <span className="text-sm font-semibold text-gray-900">{comment.is_deleted ? 'Deleted comment' : displayName(comment)}</span>
                  {comment.is_official_answer && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700"><ShieldCheck className="h-3 w-3" /> Official answer</span>}
                  {comment.is_pinned && <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700"><Pin className="h-3 w-3" /> Pinned</span>}
                  <span className="text-[11px] text-gray-400">{comment.created_at ? new Date(comment.created_at).toLocaleDateString() : ''}</span>
                </div>
                {editingId === comment.id ? (
                  <div className="mt-2 space-y-2">
                    <textarea value={editDraft} onChange={(event) => onEditDraftChange(event.target.value)} rows={3} maxLength={3000} className="w-full rounded-lg border border-gray-200 p-2 text-sm outline-none focus:border-[#594fb6]" />
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={onCancelEdit} className="rounded-lg px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-100">Cancel</button>
                      <button type="button" onClick={() => onSaveEdit(comment)} className="rounded-lg bg-[#594fb6] px-3 py-1.5 text-xs font-semibold text-white">Save</button>
                    </div>
                  </div>
                ) : (
                  <p className="mt-1 inline-block max-w-full rounded-2xl bg-[#f0f2f5] px-3 py-2 whitespace-pre-wrap break-words text-sm leading-6 text-gray-800">{comment.is_deleted ? 'This comment was deleted by its author.' : comment.body}</p>
                )}
                <div className="ml-1 mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                  <button type="button" onClick={() => onLike(comment)} disabled={isOwner || comment.is_deleted} className={`inline-flex items-center gap-1 transition ${comment.is_liked ? 'font-semibold text-[#594fb6]' : 'text-gray-500 hover:text-[#594fb6]'} disabled:cursor-not-allowed disabled:opacity-50`}>
                    <Heart className={`h-3.5 w-3.5 ${comment.is_liked ? 'fill-current' : ''}`} /> Helpful {comment.helpful_count}
                  </button>
                  <button type="button" onClick={() => onReply(comment)} disabled={comment.is_deleted || !canParticipate} className="inline-flex items-center gap-1 text-gray-500 hover:text-[#594fb6] disabled:opacity-50"><MessageCircle className="h-3.5 w-3.5" /> Reply</button>
                  {comment.replies_count > 0 && (
                    <button type="button" onClick={() => onShowReplies(comment)} className="inline-flex items-center gap-1 text-gray-500 hover:text-[#594fb6]">
                      {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      {isExpanded ? 'Hide replies' : `View replies (${comment.replies_count})`}
                    </button>
                  )}
                  {isOwner && !comment.is_deleted && (
                    <>
                      <button type="button" onClick={() => onEdit(comment)} className="text-gray-500 hover:text-[#594fb6]">Edit</button>
                      <button type="button" onClick={() => onDelete(comment)} className="inline-flex items-center gap-1 text-gray-500 hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /> Delete</button>
                    </>
                  )}
                  {!isOwner && !comment.is_deleted && <button type="button" onClick={() => onReport(comment)} className="inline-flex items-center gap-1 text-gray-400 hover:text-red-600"><Flag className="h-3.5 w-3.5" /> Report</button>}
                </div>

                {replyTarget === comment.id && canParticipate && (
                  <div className="mt-3 ml-1 rounded-xl bg-white/80 p-2">
                    <textarea value={replyDrafts[comment.id] || ''} onChange={(event) => onReplyDraftChange(comment.id, event.target.value)} rows={2} maxLength={3000} placeholder="Write a reply..." className="w-full rounded-lg border border-gray-200 bg-white p-2 text-sm outline-none focus:border-[#594fb6]" />
                    <div className="mt-2 flex justify-end gap-2">
                      <button type="button" onClick={() => onReply(comment)} className="rounded-lg px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-200">Cancel</button>
                      <button type="button" onClick={() => onSubmitReply(comment.id)} disabled={replyPosting === comment.id || (replyDrafts[comment.id] || '').trim().length < 2} className="rounded-lg bg-[#594fb6] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">{replyPosting === comment.id ? 'Sending...' : 'Reply'}</button>
                    </div>
                  </div>
                )}

                {isExpanded && (
                  <div className="mt-2 ml-5 space-y-3 border-l-2 border-gray-200 pl-3 sm:ml-8">
                    {childReplies.map((reply) => (
                      <div key={reply.id} className="flex items-start gap-2">
                        <DiscussionAvatar comment={reply} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2"><span className="text-xs font-semibold text-gray-800">{reply.is_deleted ? 'Deleted comment' : displayName(reply)}</span><span className="text-[10px] text-gray-400">{reply.created_at ? new Date(reply.created_at).toLocaleDateString() : ''}</span></div>
                          <p className="mt-1 inline-block max-w-full rounded-2xl bg-[#f0f2f5] px-3 py-2 whitespace-pre-wrap break-words text-xs leading-5 text-gray-800">{reply.is_deleted ? 'This reply was deleted by its author.' : reply.body}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </article>
        );
      })}
      {!loading && !error && hasMore && (
        <div className="pt-2 text-center">
          <button type="button" onClick={onLoadMore} disabled={loadingMore} className="rounded-lg border border-gray-200 px-4 py-2 text-xs font-semibold text-[#594fb6] hover:bg-violet-50 disabled:opacity-50">
            {loadingMore ? 'Loading...' : 'Load more discussions'}
          </button>
        </div>
      )}
    </div>
  );
}

export default function QuestionDiscussion({ questionId, examId, canParticipate }: QuestionDiscussionProps) {
  const { user } = useAuth();
  const [comments, setComments] = useState<QuestionDiscussionItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [replies, setReplies] = useState<Record<number, QuestionDiscussionItem[]>>({});
  const [expandedReplies, setExpandedReplies] = useState<Record<number, boolean>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [replyTarget, setReplyTarget] = useState<number | null>(null);
  const [replyPosting, setReplyPosting] = useState<number | null>(null);
  const [draft, setDraft] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);
  const [sort, setSort] = useState<SortMode>('helpful');
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState('');

  const loadDiscussions = useCallback(async (page = 1, append = false) => {
    if (append) setLoadingMore(true);
    else {
      setLoading(true);
      setError(null);
    }
    try {
      const response = examId
        ? await questionDiscussionAPI.listExam(examId, sort, page)
        : await questionDiscussionAPI.list(questionId, sort, page);
      const next = examId
        ? (response.data || [])
        : (response.data || []).filter((item) => Number(item.question_id) === Number(questionId));
      setComments((previous) => append ? [...previous, ...next] : next);
      setCurrentPage(response.meta?.current_page || page);
      setLastPage(response.meta?.last_page || 1);
      setTotalCount(response.meta?.total_comments ?? response.meta?.total ?? 0);
    } catch (err) {
      if (append) toast.error(err instanceof Error ? err.message : 'Unable to load more discussions.');
      else setError(err instanceof Error ? err.message : 'Unable to load discussions.');
    } finally {
      if (append) setLoadingMore(false);
      else setLoading(false);
    }
  }, [examId, questionId, sort]);

  useEffect(() => {
    setComments([]);
    setTotalCount(0);
    setCurrentPage(1);
    setLastPage(1);
    setReplies({});
    setExpandedReplies({});
    setReplyTarget(null);
    void loadDiscussions(1, false);
  }, [loadDiscussions]);

  const total = totalCount;
  const currentUserId = Number(user?.id || 0) || undefined;

  const postComment = async () => {
    if (!canParticipate) { toast.error('Discussion is unavailable in this exam mode.'); return; }
    if (draft.trim().length < 2) return;
    setPosting(true);
    try {
      await questionDiscussionAPI.create(questionId, draft.trim(), 'discussion');
      setDraft('');
      setComposerOpen(false);
      await loadDiscussions();
      toast.success('Your discussion was posted.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to post your discussion.');
    } finally {
      setPosting(false);
    }
  };

  const showReplies = async (comment: QuestionDiscussionItem) => {
    const nextOpen = !expandedReplies[comment.id];
    setExpandedReplies((prev) => ({ ...prev, [comment.id]: nextOpen }));
    if (nextOpen && !replies[comment.id]) {
      try {
        const response = await questionDiscussionAPI.replies(comment.id);
        setReplies((prev) => ({ ...prev, [comment.id]: response.data || [] }));
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Unable to load replies.');
      }
    }
  };

  const startReply = (comment: QuestionDiscussionItem) => {
    setReplyTarget((prev) => prev === comment.id ? null : comment.id);
    setExpandedReplies((prev) => ({ ...prev, [comment.id]: true }));
    if (!replies[comment.id] && comment.replies_count > 0) void showReplies(comment);
  };

  const submitReply = async (parentId: number) => {
    if (!canParticipate) { toast.error('Discussion is unavailable in this exam mode.'); return; }
    const text = (replyDrafts[parentId] || '').trim();
    if (text.length < 2) return;
    setReplyPosting(parentId);
    try {
      const parentComment = comments.find((item) => item.id === parentId);
      if (!parentComment) throw new Error('The original discussion could not be found. Please refresh and try again.');
      const response = await questionDiscussionAPI.create(parentComment.question_id, text, 'discussion', parentId);
      setReplies((prev) => ({ ...prev, [parentId]: [...(prev[parentId] || []), response.data] }));
      setTotalCount((prev) => prev + 1);
      setComments((prev) => prev.map((item) => item.id === parentId ? { ...item, replies_count: item.replies_count + 1 } : item));
      setReplyDrafts((prev) => ({ ...prev, [parentId]: '' }));
      setReplyTarget(null);
      toast.success('Reply posted.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to post your reply.');
    } finally {
      setReplyPosting(null);
    }
  };

  const toggleLike = async (comment: QuestionDiscussionItem) => {
    try {
      const response = await questionDiscussionAPI.helpful(comment.id, comment.is_liked);
      setComments((prev) => prev.map((item) => item.id === comment.id ? { ...item, is_liked: response.data.is_liked, helpful_count: response.data.helpful_count } : item));
      setReplies((prev) => Object.fromEntries(Object.entries(prev).map(([id, items]) => [id, items.map((item) => item.id === comment.id ? { ...item, is_liked: response.data.is_liked, helpful_count: response.data.helpful_count } : item)])));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update your vote.');
    }
  };

  const editComment = (comment: QuestionDiscussionItem) => {
    setEditingId(comment.id);
    setEditDraft(comment.body || '');
  };

  const saveEdit = async (comment: QuestionDiscussionItem) => {
    if (editDraft.trim().length < 2) return;
    try {
      const response = await questionDiscussionAPI.update(comment.id, editDraft.trim(), comment.category);
      setComments((prev) => prev.map((item) => item.id === comment.id ? response.data : item));
      setEditingId(null);
      toast.success('Discussion updated.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to update discussion.');
    }
  };

  const deleteComment = async (comment: QuestionDiscussionItem) => {
    if (!window.confirm('Delete your discussion?')) return;
    try {
      await questionDiscussionAPI.remove(comment.id);
      setTotalCount((prev) => Math.max(0, prev - 1));
      if (comment.replies_count > 0) {
        setComments((prev) => prev.map((item) => item.id === comment.id ? { ...item, body: null, is_deleted: true } : item));
      } else {
        setComments((prev) => prev.filter((item) => item.id !== comment.id));
      }
      toast.success('Discussion deleted.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to delete discussion.');
    }
  };

  const reportComment = async (comment: QuestionDiscussionItem) => {
    if (!window.confirm('Report this contribution to Ofijan moderators?')) return;
    try {
      const response = await questionDiscussionAPI.report(comment.id);
      toast.success(response.message || 'Report submitted.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to report discussion.');
    }
  };

  const feedProps = {
    examId, comments, currentUserId, loading, error, draft, posting, sort, composerOpen,
    onDraftChange: setDraft, onComposerOpenChange: setComposerOpen, onSortChange: setSort,
    onPost: postComment, onLike: toggleLike, onReply: startReply, onEdit: editComment,
    onDelete: deleteComment, onReport: reportComment, onShowReplies: showReplies,
    expandedReplies, replies, replyDrafts, replyPosting, replyTarget,
    onReplyDraftChange: (id: number, value: string) => setReplyDrafts((prev) => ({ ...prev, [id]: value })),
    onSubmitReply: submitReply, editingId, editDraft, onEditDraftChange: setEditDraft,
    onSaveEdit: saveEdit, onCancelEdit: () => setEditingId(null),
    hasMore: currentPage < lastPage, loadingMore, canParticipate,
    onLoadMore: () => void loadDiscussions(currentPage + 1, true),
    onRetry: () => void loadDiscussions(1, false),
  };

  return (
    <>
      <section className="mt-7 border-t border-gray-100 pt-5" aria-label="Question discussion">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-gray-900"><MessagesSquare className="h-5 w-5 text-[#594fb6]" /> {examId ? 'Exam discussion' : 'Discussion'}</h3>
            <p className="mt-1 text-xs text-gray-500">{examId ? 'Comments from every question in this exam. Each comment stays linked to its original question.' : 'Share ideas and help each other understand.'}</p>
          </div>
          <span className="shrink-0 text-xs font-semibold text-gray-500">{total} {total === 1 ? 'comment' : 'comments'}</span>
        </div>
        <DiscussionFeed {...feedProps} />
      </section>


    </>
  );
}
