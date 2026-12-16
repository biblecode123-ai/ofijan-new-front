"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import { ArrowLeft, Calendar, Share2, Heart, MessageCircle, Send } from 'lucide-react';
import { apiClient } from '@shared/lib/apiClient';
import Loader from '@shared/components/Loader';
import { useTrafficTracker } from '@shared/hooks/useTraffic';
import {
  extractPost,
  postAuthorName,
  postImageUrl,
  sanitizeArticleHtml,
  type BlogPostLike,
} from '@shared/lib/blogContent';

interface BlogPostPageProps {
  slug?: string;
  /**
   * The post as the server fetched it, so the article is in the first HTML.
   * null when the server couldn't reach the backend: the post is then loaded
   * in the browser. Left out, the page also loads it in the browser.
   */
  initialPost?: BlogPostLike | null;
}

type LoadState = 'ready' | 'loading' | 'missing' | 'error';

/** Same date on the server and in the browser, so hydration matches. */
function formatPostDate(value: unknown): string | null {
  if (typeof value !== 'string' || !value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'Africa/Addis_Ababa' });
}

const BlogPostPage: React.FC<BlogPostPageProps> = ({ slug: propSlug, initialPost }) => {
  const params = useParams<{ slug: string }>();
  const slug = propSlug || params?.slug;
  const [post, setPost] = useState<BlogPostLike | null>(initialPost ?? null);
  const [state, setState] = useState<LoadState>(initialPost ? 'ready' : 'loading');
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(Number(initialPost?.likes_count) || 0);
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [shareSuccess, setShareSuccess] = useState(false);

  useTrafficTracker('blog', slug);

  // The post itself comes from the server when it could be fetched there.
  // Only when it couldn't is it loaded here; a failure shows a plain error
  // (never placeholder articles).
  useEffect(() => {
    if (initialPost || !slug) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await apiClient.blog.getBySlug(slug);
        if (cancelled) return;
        const found = extractPost(res);
        setPost(found);
        setLikesCount(Number(found?.likes_count) || 0);
        setState(found ? 'ready' : 'missing');
      } catch (err) {
        if (cancelled) return;
        setState(Number((err as { status?: unknown })?.status) === 404 ? 'missing' : 'error');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [initialPost, slug]);

  // Comments and the reader's own like are per-visitor, so they always load here.
  const postId = post?.id;
  useEffect(() => {
    if (postId == null) return;
    fetchComments(postId);
    checkIfLiked(postId);
  }, [postId]);

   const fetchComments = async (postId: number | string) => {
     try {
        const res = await apiClient.blog.getComments(postId);
        if (Array.isArray(res)) {
          setComments(res);
        } else if (res && (res as any).comments) {
          setComments((res as any).comments);
        }
     } catch (err) {
       // Comments fetch failed - UI will show empty state
     }
   };

   const checkIfLiked = async (postId: number | string) => {
     try {
       const res = await apiClient.blog.checkLike(postId);
       if (res) {
         setLiked(res.liked);
       }
     } catch (err) {
       // User might not be logged in
     }
   };

   const handleLike = async () => {
     if (post?.id == null) return;
     try {
       const res = await apiClient.blog.toggleLike(post.id);
       if (res) {
         setLiked(res.liked);
         setLikesCount(res.likes_count);
       }
      } catch (err) {
        // Like toggle failed - optimistic update already applied
        setLiked(!liked);
        setLikesCount(liked ? likesCount - 1 : likesCount + 1);
      }
   };

   const handleShare = async () => {
     const url = window.location.href;
     try {
       if (navigator.share) {
         await navigator.share({
           title: post?.title || 'Ofijan Blog',
           url: url
         });
       } else {
         await navigator.clipboard.writeText(url);
         setShareSuccess(true);
         setTimeout(() => setShareSuccess(false), 2000);
       }
      } catch (err) {
        // Share failed - silently ignore
      }
   };

   const handleSubmitComment = async (e: React.FormEvent) => {
     e.preventDefault();
     if (post?.id == null || !newComment.trim()) return;
     
     setIsSubmittingComment(true);
     try {
        const res = await apiClient.blog.addComment(post.id, newComment.trim());
        // Handle both direct comment return or wrapped in data/comment
        const commentData = (res as any).comment || (res as any).data || res;
        if (commentData) {
          setComments([...comments, commentData]);
          setNewComment('');
        }
      } catch (err) {
        // Comment add failed - show error to user
        alert('Failed to add comment. Please make sure you are logged in.');
      } finally {
       setIsSubmittingComment(false);
     }
   };

  if (state === 'loading') return <Loader />;
  if (!post) return (
    <div className="max-w-7xl mx-auto px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">
        {state === 'missing' ? 'Post not found' : 'This article could not be loaded'}
      </h1>
      {state === 'error' && (
        <p className="text-gray-600 mt-3">Please check your connection and try again in a moment.</p>
      )}
      <Link href="/blog" className="text-primary hover:underline mt-4 inline-block">Back to Blog</Link>
    </div>
  );

  const authorName = postAuthorName(post, 'Ofijan Team');
  const imageUrl = postImageUrl(post);
  const publishedOn = formatPostDate(post.created_at);
  const articleHtml = sanitizeArticleHtml(post.content);

  return (
    <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
       <Link 
         href="/blog" 
         className="inline-flex items-center gap-2 text-gray-600 hover:text-primary mb-8 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Blog
      </Link>

      <header className="mb-12">
        <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6 leading-tight">
          {post.title}
        </h1>
        
        <div className="flex flex-wrap items-center gap-6 text-sm text-gray-500">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center text-primary font-bold">
              {authorName[0] || 'O'}
            </div>
            <div>
              <p className="font-semibold text-gray-900">{authorName}</p>
              <p className="text-xs">Author</p>
            </div>
          </div>
          
          {publishedOn && (
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              <time dateTime={String(post.created_at)}>{publishedOn}</time>
            </div>
          )}

          <button 
            onClick={handleLike}
            className={`flex items-center gap-2 transition-colors ${liked ? 'text-red-500' : 'hover:text-red-500'}`}
          >
            <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
            <span>{likesCount}</span>
          </button>
          
          <button className="flex items-center gap-2 hover:text-primary transition-colors">
            <MessageCircle className="w-4 h-4" />
            <span>{comments.length}</span>
          </button>
          
          <button 
            onClick={handleShare}
            className="flex items-center gap-2 hover:text-primary transition-colors ml-auto"
          >
            <Share2 className="w-4 h-4" />
            <span>{shareSuccess ? 'Copied!' : 'Share'}</span>
          </button>
        </div>
      </header>

      {imageUrl && (
        <div className="relative w-full h-[400px] rounded-3xl mb-12 shadow-sm overflow-hidden">
          <Image 
            src={imageUrl} 
            alt={post.title} 
            fill
            sizes="(max-width: 768px) 100vw, 800px"
            className="object-cover"
          />
        </div>
      )}

      <div 
        className="prose prose-lg max-w-none prose-primary text-gray-700 leading-relaxed"
        dangerouslySetInnerHTML={{ __html: articleHtml }}
      />
      
      {/* Comments Section */}
      <section className="mt-16 pt-8 border-t border-gray-100">
        <h2 className="text-2xl font-bold mb-8 flex items-center gap-2">
          <MessageCircle className="w-6 h-6" />
          Comments ({comments.length})
        </h2>
        
        {/* Add Comment Form */}
        <form onSubmit={handleSubmitComment} className="mb-8">
          <div className="flex gap-3">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Add a comment..."
              className="flex-1 px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
            <button
              type="submit"
              disabled={isSubmittingComment || !newComment.trim()}
              className="px-6 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary-dark transition disabled:opacity-50 flex items-center gap-2"
            >
              <Send className="w-4 h-4" />
              {isSubmittingComment ? 'Sending...' : 'Post'}
            </button>
          </div>
        </form>
        
        {/* Comments List */}
        {comments.length > 0 ? (
          <div className="space-y-6">
            {comments.map((comment) => (
              <div key={comment.id} className="flex gap-4 p-4 bg-gray-50 rounded-xl">
                <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center text-primary font-bold shrink-0">
                  {comment.user?.name?.[0] || 'U'}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-gray-900">{comment.user?.name || 'User'}</span>
                    <span className="text-xs text-gray-500">
                      {new Date(comment.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-gray-700">{comment.content}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-center py-8">No comments yet. Be the first to comment!</p>
        )}
      </section>

      <footer className="mt-16 pt-8 border-t border-gray-100">
        <div className="bg-gray-50 rounded-2xl p-8 text-center">
          <h3 className="text-xl font-bold mb-4">Did you find this helpful?</h3>
          <p className="text-gray-600 mb-6">Subscribe to our newsletter for more study tips and exam updates.</p>
          <div className="flex max-w-md mx-auto gap-2">
            <input 
              type="email" 
              placeholder="Enter your email" 
              className="flex-1 px-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
            <button className="px-6 py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary-dark transition">
              Subscribe
            </button>
          </div>
        </div>
      </footer>
    </article>
  );
};

export default BlogPostPage;


