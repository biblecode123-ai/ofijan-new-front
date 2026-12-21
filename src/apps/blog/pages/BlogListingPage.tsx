"use client";

import React, { useEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ThumbsUp, MessageCircle, Share2, Bookmark,
  Globe, MoreHorizontal, Search, TrendingUp,
  Clock, ChevronDown, Sparkles, Send
} from 'lucide-react';
import { apiClient } from '@shared/lib/apiClient';
import type { Post, Comment } from '@shared/lib/apiTypes';
import { useTrafficTracker } from '@shared/hooks/useTraffic';
import { htmlToPlainText, type BlogPostLike } from '@shared/lib/blogContent';
import { useAdSlot } from '@shared/hooks/useAdSlot';
import { useAdTracking } from '@shared/hooks/useAdTracking';
import SponsoredCard from '@shared/components/ads/SponsoredCard';

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */
function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d`;
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

const AVATAR_COLORS = [
  'linear-gradient(135deg,#6366f1,#8b5cf6)',
  'linear-gradient(135deg,#3b82f6,#06b6d4)',
  'linear-gradient(135deg,#f59e0b,#ef4444)',
  'linear-gradient(135deg,#10b981,#059669)',
  'linear-gradient(135deg,#ec4899,#8b5cf6)',
  'linear-gradient(135deg,#f97316,#eab308)',
];

/* ------------------------------------------------------------------ */
/*  Skeleton Loader                                                    */
/* ------------------------------------------------------------------ */
const PostSkeleton = () => (
  <div style={styles.card}>
    <div style={styles.cardHeader}>
      <div style={{ ...styles.skeletonCircle, width: 44, height: 44 }} />
      <div style={{ flex: 1 }}>
        <div style={{ ...styles.skeletonLine, width: '40%', height: 14 }} />
        <div style={{ ...styles.skeletonLine, width: '25%', height: 10, marginTop: 6 }} />
      </div>
    </div>
    <div style={{ padding: '0 16px 16px' }}>
      <div style={{ ...styles.skeletonLine, width: '90%', height: 16 }} />
      <div style={{ ...styles.skeletonLine, width: '70%', height: 14, marginTop: 8 }} />
      <div style={{ ...styles.skeletonLine, width: '80%', height: 14, marginTop: 4 }} />
      <div style={{ ...styles.skeletonBlock, marginTop: 12 }} />
    </div>
  </div>
);

/* ------------------------------------------------------------------ */
/*  PostCard Component                                                 */
/* ------------------------------------------------------------------ */
interface PostCardProps {
  post: Post;
  index: number;
}

const PostCard: React.FC<PostCardProps> = ({ post, index }) => {
  const [liked, setLiked] = useState(post.is_liked || false);
  const [likesCount, setLikesCount] = useState(post.likes_count || 0);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<any[]>([]);
  const [commentText, setCommentText] = useState('');
  const [saved, setSaved] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [hoverLike, setHoverLike] = useState(false);
  const [hoverComment, setHoverComment] = useState(false);
  const [hoverShare, setHoverShare] = useState(false);

  const authorName = post.author?.name || 'Ofijan Team';
  const avatarColor = AVATAR_COLORS[index % AVATAR_COLORS.length];
  // Plain text: the excerpt (or the start of the article) may hold HTML.
  const excerpt = (htmlToPlainText(post.excerpt) || htmlToPlainText(post.content)).slice(0, 200);
  const isLong = excerpt.length > 150;

  const handleLike = async () => {
    setLiked(!liked);
    setLikesCount(prev => liked ? prev - 1 : prev + 1);
    try { await apiClient.blog.toggleLike(post.id); } catch { /* silent */ }
  };

  const handleToggleComments = async () => {
    setShowComments(!showComments);
    if (!showComments && comments.length === 0) {
      try {
        const data = await apiClient.blog.getComments(post.id);
        if (Array.isArray(data)) {
          setComments(data);
        }
      } catch { /* silent */ }
    }
  };

  const handleSubmitComment = async () => {
    if (!commentText.trim()) return;
    try {
      const comment = await apiClient.blog.addComment(post.id, commentText);
      if (comment) {
        setComments(prev => [...prev, comment]);
      }
      setCommentText('');
    } catch { alert('Please login to comment'); }
  };

  const handleShare = async () => {
    const shareData = {
      title: post.title,
      text: post.excerpt || post.title,
      url: window.location.origin + `/blog/${post.slug || post.id}`
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(shareData.url);
        alert('Link copied to clipboard!');
      }
    } catch (err) {
      // Share failed - silently ignore
    }
  };

  return (
    <article style={{ ...styles.card, animationDelay: `${index * 80}ms` }} className="fb-post-card">
      {/* Header */}
      <div style={styles.cardHeader}>
        <div style={{ ...styles.avatar, background: avatarColor }}>
          {getInitials(authorName)}
        </div>
        <div style={{ flex: 1 }}>
          <div style={styles.authorName}>{authorName}</div>
          <div style={styles.metaRow}>
            <Clock size={12} style={{ opacity: 0.6 }} />
            {/* Relative time differs between the server render and the browser. */}
            <span suppressHydrationWarning>{timeAgo(post.created_at)}</span>
            <span style={styles.dot}>·</span>
            <Globe size={12} style={{ opacity: 0.6 }} />
          </div>
        </div>
        <button style={styles.iconBtn} aria-label="More options">
          <MoreHorizontal size={20} />
        </button>
      </div>

      {/* Content */}
      <div style={styles.contentArea}>
        <Link href={`/blog/${post.slug || post.id}`} style={styles.titleLink}>
          <h2 style={styles.postTitle}>{post.title}</h2>
        </Link>
        <p style={styles.postExcerpt}>
          {expanded || !isLong ? excerpt : excerpt.slice(0, 150) + '...'}
          {isLong && !expanded && (
            <button onClick={() => setExpanded(true)} style={styles.seeMore}>See more</button>
          )}
        </p>
      </div>

      {/* Image area (if post has media) */}
      {post.media && post.media.length > 0 && (post.media[0].media_url || post.media[0].url) && (
        <Link href={`/blog/${post.slug || post.id}`}>
          <div style={styles.imageWrap}>
            <Image
              src={post.media[0].media_url || post.media[0].url || ''}
              alt={post.title}
              fill
              sizes="(max-width: 768px) 100vw, 680px"
              style={styles.postImage}
            />
          </div>
        </Link>
      )}

      {/* Stats bar */}
      <div style={styles.statsBar}>
        <div style={styles.statsLeft}>
          {likesCount > 0 && (
            <div style={styles.likeStat}>
              <span style={styles.likeEmoji}>👍</span>
              <span>{likesCount}</span>
            </div>
          )}
        </div>
        <div style={styles.statsRight}>
          {(post.comments_count || 0) > 0 && (
            <button onClick={handleToggleComments} style={styles.statBtn}>
              {post.comments_count} comment{(post.comments_count || 0) > 1 ? 's' : ''}
            </button>
          )}
        </div>
      </div>

      {/* Action buttons */}
      <div style={styles.actionBar}>
        <button
          onClick={handleLike}
          onMouseEnter={() => setHoverLike(true)}
          onMouseLeave={() => setHoverLike(false)}
          style={{
            ...styles.actionBtn,
            color: liked ? '#594fb6' : (hoverLike ? '#594fb6' : '#65676b'),
            background: hoverLike ? 'rgba(89,79,182,0.08)' : 'transparent',
            fontWeight: liked ? 600 : 400,
          }}
        >
          <ThumbsUp size={18} fill={liked ? '#594fb6' : 'none'} />
          <span>Like</span>
        </button>
        <button
          onClick={handleToggleComments}
          onMouseEnter={() => setHoverComment(true)}
          onMouseLeave={() => setHoverComment(false)}
          style={{
            ...styles.actionBtn,
            color: hoverComment ? '#594fb6' : '#65676b',
            background: hoverComment ? 'rgba(89,79,182,0.08)' : 'transparent',
          }}
        >
          <MessageCircle size={18} />
          <span>Comment</span>
        </button>
        <button
          onClick={handleShare}
          onMouseEnter={() => setHoverShare(true)}
          onMouseLeave={() => setHoverShare(false)}
          style={{
            ...styles.actionBtn,
            color: hoverShare ? '#594fb6' : '#65676b',
            background: hoverShare ? 'rgba(89,79,182,0.08)' : 'transparent',
          }}
        >
          <Share2 size={18} />
          <span>Share</span>
        </button>
        <button
          onClick={() => setSaved(!saved)}
          style={{ ...styles.actionBtn, color: saved ? '#594fb6' : '#65676b' }}
        >
          <Bookmark size={18} fill={saved ? '#594fb6' : 'none'} />
        </button>
      </div>

      {/* Comments section */}
      {showComments && (
        <div style={styles.commentsSection}>
          {comments.map(c => (
            <div key={c.id} style={styles.commentItem}>
              <div style={{ ...styles.commentAvatar }}>
                {getInitials(c.user?.name || 'U')}
              </div>
              <div style={styles.commentBubble}>
                <strong style={{ fontSize: 13 }}>{c.user?.name || 'User'}</strong>
                <p style={{ margin: 0, fontSize: 14, color: '#1c1e21' }}>{c.comment || c.content}</p>
              </div>
            </div>
          ))}
          <div style={styles.commentInput}>
            <div style={styles.commentAvatar}>Y</div>
            <div style={styles.inputWrap}>
              <input
                value={commentText}
                onChange={e => setCommentText(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSubmitComment()}
                placeholder="Write a comment..."
                style={styles.input}
              />
              <button onClick={handleSubmitComment} style={styles.sendBtn}>
                <Send size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Read more link */}
      <Link href={`/blog/${post.slug || post.id}`} style={styles.readMoreLink}>
        Read full article →
      </Link>
    </article>
  );
};

/* ------------------------------------------------------------------ */
/*  Main Page                                                          */
/* ------------------------------------------------------------------ */
interface BlogListingPageProps {
  /**
   * The first page of posts, fetched on the server so the article links are
   * in the first HTML. null/undefined when the server couldn't reach the
   * backend: the posts then load in the browser as before.
   */
  initialPosts?: BlogPostLike[] | null;
  initialHasMore?: boolean;
}

const BlogListingPage: React.FC<BlogListingPageProps> = ({ initialPosts, initialHasMore }) => {
  const hasInitialPosts = Array.isArray(initialPosts);
  const [posts, setPosts] = useState<Post[]>(() => (initialPosts ?? []) as unknown as Post[]);
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(!hasInitialPosts);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(hasInitialPosts ? Boolean(initialHasMore) : true);
  // The server already sent page 1 of "all topics"; don't fetch it again on mount.
  const skipFirstFetch = useRef(hasInitialPosts);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'latest' | 'trending' | 'featured'>('latest');
  // Sponsored items for the "Promoted" column; no request for ad-free visitors.
  const sidebarAds = useAdSlot('blog_sidebar', { limit: 3 });
  const sidebarTracking = useAdTracking('blog_sidebar');

  useTrafficTracker('blog');

  const fetchCategories = useCallback(async () => {
    try {
      const data = await apiClient.blog.getCategories();
      if (data && data.length > 0) {
        setCategories(data);
      } else {
        // Fallback to the exact list of categories requested by the user
        const fallbacks = [
          { id: 'academics', name: 'Academics', slug: 'academics', posts_count: 0 },
          { id: 'english', name: 'English Language', slug: 'english-language', posts_count: 0 },
          { id: 'exam-tips', name: 'Exam Tips', slug: 'exam-tips', posts_count: 0 },
          { id: 'exit-exam', name: 'Exit Exam Tips', slug: 'exit-exam-tips', posts_count: 0 },
          { id: 'finance', name: 'Finance', slug: 'finance', posts_count: 0 },
          { id: 'grade-12', name: 'Grade 12 Study Materials', slug: 'grade-12-study-materials', posts_count: 0 },
          { id: 'healthy', name: 'Healthy', slug: 'healthy', posts_count: 0 },
          { id: 'jobs', name: 'Jobs', slug: 'jobs', posts_count: 0 },
          { id: 'maths', name: 'Mathematics', slug: 'mathematics', posts_count: 0 },
          { id: 'news', name: 'News', slug: 'news', posts_count: 0 },
          { id: 'past-exams', name: 'Past Exam Questions', slug: 'past-exam-questions', posts_count: 0 },
          { id: 'scholarships-ops', name: 'Scholarship Opportunities', slug: 'scholarship-opportunities', posts_count: 0 },
          { id: 'scholarships', name: 'Scholarships', slug: 'scholarships', posts_count: 0 },
          { id: 'science', name: 'Science', slug: 'science', posts_count: 0 },
          { id: 'science-subjects', name: 'Science Subjects', slug: 'science-subjects', posts_count: 0 }
        ];
        setCategories(fallbacks);
      }
    } catch (err) {
      // Categories fetch failed - use fallbacks
      const fallbacks = [
        { id: 'academics', name: 'Academics', slug: 'academics', posts_count: 0 },
        { id: 'english', name: 'English Language', slug: 'english-language', posts_count: 0 },
        { id: 'exam-tips', name: 'Exam Tips', slug: 'exam-tips', posts_count: 0 },
        { id: 'exit-exam', name: 'Exit Exam Tips', slug: 'exit-exam-tips', posts_count: 0 },
        { id: 'finance', name: 'Finance', slug: 'finance', posts_count: 0 },
        { id: 'grade-12', name: 'Grade 12 Study Materials', slug: 'grade-12-study-materials', posts_count: 0 },
        { id: 'healthy', name: 'Healthy', slug: 'healthy', posts_count: 0 },
        { id: 'jobs', name: 'Jobs', slug: 'jobs', posts_count: 0 },
        { id: 'maths', name: 'Mathematics', slug: 'mathematics', posts_count: 0 },
        { id: 'news', name: 'News', slug: 'news', posts_count: 0 },
        { id: 'past-exams', name: 'Past Exam Questions', slug: 'past-exam-questions', posts_count: 0 },
        { id: 'scholarships-ops', name: 'Scholarship Opportunities', slug: 'scholarship-opportunities', posts_count: 0 },
        { id: 'scholarships', name: 'Scholarships', slug: 'scholarships', posts_count: 0 },
        { id: 'science', name: 'Science', slug: 'science', posts_count: 0 },
        { id: 'science-subjects', name: 'Science Subjects', slug: 'science-subjects', posts_count: 0 }
      ];
      setCategories(fallbacks);
    }
  }, []);

  const fetchPosts = useCallback(async (pageNum: number, append = false, categorySlug?: string | null) => {
    if (append) setLoadingMore(true); else setLoading(true);
    try {
      const activeCat = categorySlug !== undefined ? categorySlug : selectedCategory;
      const res = await apiClient.blog.list(pageNum, activeCat || undefined);
      const data = res?.data || [];
      
      if (data.length === 0) { 
        setHasMore(false); 
      }
      setPosts((prev: Post[]) => append ? [...prev, ...data] : data);
      setHasMore(data.length >= 10);
    } catch (err) {
      // Posts fetch failed - UI will show empty state
      setHasMore(false);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [selectedCategory]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    if (skipFirstFetch.current && selectedCategory === null) {
      skipFirstFetch.current = false;
      return;
    }
    skipFirstFetch.current = false;
    setPage(1);
    fetchPosts(1, false, selectedCategory);
  }, [selectedCategory, fetchPosts]);

  const loadMore = () => {
    const next = page + 1;
    setPage(next);
    fetchPosts(next, true, selectedCategory);
  };

  const filtered = posts.filter((p: Post) =>
    !searchQuery || p.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="blog-page-container">
      <style>{`
        .blog-page-container {
          min-height: 100vh;
          background: #f0f2f5;
          padding-top: 100px;
          padding-bottom: 40px;
        }
        .blog-layout {
          max-width: 1200px;
          margin: 0 auto;
          display: grid;
          grid-template-columns: 280px 1fr 320px;
          gap: 32px;
          padding: 0 16px;
        }
        .blog-nav-column { display: block; }
        .blog-feed-column { width: 100%; max-width: 680px; margin: 0 auto; }
        .blog-ads-column { display: block; }

        @media (max-width: 1100px) {
          .blog-layout { grid-template-columns: 240px 1fr; }
          .blog-ads-column { display: none; }
        }
        @media (max-width: 768px) {
          .blog-layout { grid-template-columns: 1fr; }
          .blog-nav-column { display: none; }
          .blog-page-container { padding-top: 84px; }
        }

        .ad-container {
          background: #fff;
          border-radius: 12px;
          padding: 16px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.1);
          margin-bottom: 16px;
          position: sticky;
          top: 80px;
        }
        .ad-title { font-size: 13px; font-weight: 600; color: #65676b; margin-bottom: 12px; text-transform: uppercase; }
        .ad-content { border-radius: 8px; overflow: hidden; background: #f0f2f5; }
        .ad-placeholder { 
          aspect-ratio: 16/9; 
          display: flex; 
          align-items: center; 
          justify-content: center; 
          flex-direction: column;
          color: #999;
          font-size: 12px;
          text-align: center;
          padding: 20px;
        }

        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .fb-post-card {
          animation: fadeSlideUp 0.4s ease forwards;
          opacity: 0;
        }
        .fb-post-card:hover {
          box-shadow: 0 4px 20px rgba(0,0,0,0.08) !important;
        }
        .tab-btn { transition: all 0.2s; border: none; cursor: pointer; }
        .tab-btn:hover { background: rgba(89,79,182,0.06) !important; }
      `}</style>

      <div className="blog-layout">
        {/* Left Nav (Navigation/Filters) */}
        <aside className="blog-nav-column">
           <div style={{ position: 'sticky', top: 80 }}>
             <div style={{ background: '#fff', borderRadius: 12, padding: 16, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
                <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Navigation</h3>
                <nav style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <button onClick={() => setActiveTab('latest')} style={{ ...styles.navItem, color: activeTab === 'latest' ? '#594fb6' : '#65676b', background: activeTab === 'latest' ? 'rgba(89,79,182,0.08)' : 'transparent' }}><Clock size={18} /> Recent Activity</button>
                  <button onClick={() => setActiveTab('trending')} style={{ ...styles.navItem, color: activeTab === 'trending' ? '#594fb6' : '#65676b', background: activeTab === 'trending' ? 'rgba(89,79,182,0.08)' : 'transparent' }}><TrendingUp size={18} /> Trending Now</button>
                  <button onClick={() => setActiveTab('featured')} style={{ ...styles.navItem, color: activeTab === 'featured' ? '#594fb6' : '#65676b', background: activeTab === 'featured' ? 'rgba(89,79,182,0.08)' : 'transparent' }}><Sparkles size={18} /> Featured Stories</button>
                </nav>
             </div>

             <div style={{ background: '#fff', borderRadius: 12, padding: 16, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', marginTop: 16 }}>
                <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Categories</h3>
                <nav style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: '350px', overflowY: 'auto' }}>
                  <button 
                    onClick={() => setSelectedCategory(null)} 
                    style={{ 
                      ...styles.navItem, 
                      color: !selectedCategory ? '#594fb6' : '#65676b', 
                      background: !selectedCategory ? 'rgba(89,79,182,0.08)' : 'transparent',
                      fontWeight: !selectedCategory ? 600 : 500
                    }}
                  >
                    All Topics
                  </button>
                  {categories.map((cat: any) => (
                    <button 
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.slug)} 
                      style={{ 
                        ...styles.navItem, 
                        color: selectedCategory === cat.slug ? '#594fb6' : '#65676b', 
                        background: selectedCategory === cat.slug ? 'rgba(89,79,182,0.08)' : 'transparent',
                        fontWeight: selectedCategory === cat.slug ? 600 : 500
                      }}
                    >
                      {cat.name} {cat.posts_count !== undefined && <span style={{ fontSize: 12, opacity: 0.6, marginLeft: 'auto' }}>({cat.posts_count})</span>}
                    </button>
                  ))}
                </nav>
             </div>
           </div>
        </aside>

        {/* Center Feed */}
        <main className="blog-feed-column">
          {/* Header card */}
          <div style={styles.headerCard}>
            <div style={styles.headerTop}>
              <div>
                <h1 style={styles.pageTitle}>
                  <Sparkles size={24} style={{ color: '#594fb6' }} aria-hidden="true" /> Ofijan Blog: Exam News and Study Tips
                </h1>
                <p style={styles.pageSubtitle}>Study tips, exam strategies & campus news</p>
              </div>
            </div>

            {/* Search */}
            <div style={styles.searchWrap}>
              <Search size={18} style={{ color: '#65676b', flexShrink: 0 }} />
              <input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search posts..."
                style={styles.searchInput}
              />
            </div>

            {/* Tabs (Hidden on Desktop, shown on Mobile) */}
            <div className="md:hidden" style={styles.tabRow}>
              {(['latest', 'trending', 'featured'] as const).map(tab => (
                <button
                  key={tab}
                  className="tab-btn"
                  onClick={() => setActiveTab(tab)}
                  style={{
                    ...styles.tabBtn,
                    color: activeTab === tab ? '#594fb6' : '#65676b',
                    borderBottom: activeTab === tab ? '3px solid #594fb6' : '3px solid transparent',
                    fontWeight: activeTab === tab ? 600 : 400,
                  }}
                >
                  {tab === 'trending' && <TrendingUp size={16} />}
                  {tab === 'latest' && <Clock size={16} />}
                  {tab === 'featured' && <Sparkles size={16} />}
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Posts feed */}
          {loading ? (
            <>
              <PostSkeleton />
              <PostSkeleton />
              <PostSkeleton />
            </>
          ) : filtered.length === 0 ? (
            <div style={styles.emptyState}>
              <Search size={48} style={{ color: '#bbb' }} />
              <p style={{ fontSize: 18, color: '#65676b', marginTop: 12 }}>No posts found</p>
              <p style={{ color: '#999', fontSize: 14 }}>Try a different search term</p>
            </div>
          ) : (
            <>
              {filtered.map((post: Post, i: number) => (
                <React.Fragment key={post.id}>
                  <PostCard post={post} index={i} />
                  {/* Premium promo every 3 posts (not for ad-free/Premium visitors) */}
                  {i % 3 === 2 && !sidebarAds.adFree && (
                    <div className="fb-post-card" style={{ ...styles.card, padding: 16 }}>
                      <div className="ad-title">Sponsored</div>
                      <div className="ad-content">
                        <div className="ad-placeholder">
                          <TrendingUp size={24} style={{ marginBottom: 8, opacity: 0.5 }} />
                          <strong>Boost your grades with Ofijan Premium</strong>
                          <span>Get unlimited access to all exams and gaming modes.</span>
                          <Link href="/pricing" style={{ marginTop: 12, padding: '8px 16px', background: '#594fb6', color: '#fff', borderRadius: 8, textDecoration: 'none', fontWeight: 600 }}>Upgrade Now</Link>
                        </div>
                      </div>
                    </div>
                  )}
                </React.Fragment>
              ))}
              {hasMore && (
                <button onClick={loadMore} disabled={loadingMore} style={styles.loadMoreBtn}>
                  {loadingMore ? (
                    <span style={styles.spinner} />
                  ) : (
                    <><ChevronDown size={18} /> Load more posts</>
                  )}
                </button>
              )}
            </>
          )}
        </main>

        {/* Right Sidebar (Ads) */}
        <aside className="blog-ads-column">
          {!sidebarAds.adFree && (
            <div className="ad-container">
              <div className="ad-title">Promoted</div>
              <div className="ad-content">
                {sidebarAds.status === 'ready' ? (
                  sidebarAds.items.map((ad) => (
                    <SponsoredCard key={String(ad.id)} item={ad} tracking={sidebarTracking} className="mb-3" />
                  ))
                ) : sidebarAds.status === 'empty' ? (
                  <div className="ad-placeholder" style={{ minHeight: 200 }}>
                    <Sparkles size={32} style={{ marginBottom: 12, opacity: 0.5 }} />
                    <p>Your Custom Ad Here</p>
                    <p style={{ fontSize: 11, opacity: 0.7 }}>Advertise with Ofijan to reach thousands of students.</p>
                    <Link href="/contact" style={{ display: 'inline-block', marginTop: 12, border: '1px solid #594fb6', color: '#594fb6', background: 'transparent', padding: '6px 12px', borderRadius: 6, fontSize: 12, fontWeight: 600 }}>Contact Us</Link>
                  </div>
                ) : (
                  <div aria-hidden="true" style={{ minHeight: 200 }} />
                )}
              </div>
            </div>
          )}

          <div style={{ background: '#fff', borderRadius: 12, padding: 16, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', marginTop: 16 }}>
            <h4 style={{ fontSize: 14, fontWeight: 700, color: '#65676b', marginBottom: 12 }}>Trending Categories</h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {categories.slice(0, 10).map((cat: any) => (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.slug)}
                  aria-pressed={selectedCategory === cat.slug}
                  style={{
                    background: selectedCategory === cat.slug ? 'rgba(89,79,182,0.1)' : '#f0f2f5',
                    padding: '6px 12px',
                    minHeight: 28,
                    border: 'none',
                    borderRadius: 16,
                    fontSize: 12,
                    color: selectedCategory === cat.slug ? '#594fb6' : '#1c1e21',
                    fontWeight: 500,
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default BlogListingPage;


/* ------------------------------------------------------------------ */
/*  Styles                                                             */
/* ------------------------------------------------------------------ */
const styles: Record<string, React.CSSProperties> = {
  pageWrap: { minHeight: '100vh', background: '#f0f2f5', paddingTop: 20, paddingBottom: 40 },
  feedContainer: { maxWidth: 680, margin: '0 auto', padding: '0 16px' },

  // Header card
  headerCard: { background: '#fff', borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', marginBottom: 16, overflow: 'hidden' },
  headerTop: { padding: '20px 20px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  pageTitle: { fontSize: 24, fontWeight: 700, color: '#1c1e21', margin: 0, display: 'flex', alignItems: 'center', gap: 8 },
  pageSubtitle: { fontSize: 14, color: '#65676b', margin: '4px 0 0' },

  // Search
  searchWrap: { margin: '0 20px 12px', display: 'flex', alignItems: 'center', gap: 10, background: '#f0f2f5', borderRadius: 20, padding: '8px 16px' },
  searchInput: { border: 'none', background: 'transparent', outline: 'none', flex: 1, fontSize: 15, color: '#1c1e21' },

  // Tabs
  tabRow: { display: 'flex', borderTop: '1px solid #e4e6eb' },
  tabBtn: { flex: 1, padding: '12px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 15, background: 'none', cursor: 'pointer' },

  // Post card
  card: { background: '#fff', borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', marginBottom: 16, transition: 'box-shadow 0.2s' },
  cardHeader: { display: 'flex', alignItems: 'center', gap: 10, padding: 16 },
  avatar: { width: 44, height: 44, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 15, fontWeight: 700, flexShrink: 0 },
  authorName: { fontSize: 15, fontWeight: 600, color: '#1c1e21' },
  metaRow: { display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: '#65676b', marginTop: 2 },
  dot: { fontSize: 8 },
  iconBtn: { background: 'none', border: 'none', cursor: 'pointer', color: '#65676b', borderRadius: '50%', width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center' },

  // Content
  contentArea: { padding: '0 16px 12px' },
  titleLink: { textDecoration: 'none', color: 'inherit' },
  postTitle: { fontSize: 17, fontWeight: 600, color: '#1c1e21', margin: '0 0 6px', lineHeight: 1.4 },
  postExcerpt: { fontSize: 15, color: '#333', lineHeight: 1.5, margin: 0 },
  seeMore: { background: 'none', border: 'none', color: '#65676b', fontWeight: 600, cursor: 'pointer', fontSize: 15, marginLeft: 4, padding: 0 },

  // Image
  imageWrap: { width: '100%', maxHeight: 400, overflow: 'hidden' },
  postImage: { width: '100%', height: '100%', objectFit: 'cover', display: 'block' },

  // Stats
  statsBar: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 16px', fontSize: 14, color: '#65676b' },
  statsLeft: { display: 'flex', alignItems: 'center', gap: 4 },
  statsRight: { display: 'flex', alignItems: 'center', gap: 12 },
  likeStat: { display: 'flex', alignItems: 'center', gap: 4 },
  likeEmoji: { fontSize: 16 },
  statBtn: { background: 'none', border: 'none', color: '#65676b', cursor: 'pointer', fontSize: 14 },

  // Actions
  actionBar: { display: 'flex', borderTop: '1px solid #e4e6eb', padding: '4px 8px' },
  actionBtn: { flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '8px 0', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 14, background: 'transparent', transition: 'all 0.15s' },

  // Comments
  commentsSection: { padding: '8px 16px 12px', borderTop: '1px solid #e4e6eb' },
  commentItem: { display: 'flex', gap: 8, marginBottom: 10 },
  commentAvatar: { width: 32, height: 32, borderRadius: '50%', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, flexShrink: 0 },
  commentBubble: { background: '#f0f2f5', borderRadius: 16, padding: '8px 12px', maxWidth: '85%' },
  commentInput: { display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 },
  inputWrap: { flex: 1, display: 'flex', alignItems: 'center', background: '#f0f2f5', borderRadius: 20, padding: '6px 12px' },
  input: { border: 'none', background: 'transparent', outline: 'none', flex: 1, fontSize: 14, color: '#1c1e21' },
  sendBtn: { background: 'none', border: 'none', cursor: 'pointer', color: '#594fb6', padding: 4, display: 'flex' },

  // Read more
  readMoreLink: { display: 'block', textAlign: 'center' as const, padding: '10px 16px', fontSize: 14, color: '#594fb6', fontWeight: 600, textDecoration: 'none', borderTop: '1px solid #f0f2f5' },

  // Load more
  loadMoreBtn: { width: '100%', padding: '14px', background: '#fff', border: 'none', borderRadius: 12, cursor: 'pointer', fontSize: 15, color: '#594fb6', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', marginTop: 8 },
  spinner: { width: 20, height: 20, border: '3px solid #e4e6eb', borderTopColor: '#594fb6', borderRadius: '50%', animation: 'spin 0.6s linear infinite', display: 'inline-block' },

  // Empty
  emptyState: { textAlign: 'center' as const, padding: '60px 20px', background: '#fff', borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' },

  // Navigation
  navItem: { display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 8, fontSize: 15, fontWeight: 500, border: 'none', cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s', width: '100%' },
};
