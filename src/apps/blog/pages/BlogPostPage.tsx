"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import { ArrowLeft, Calendar, Share2, Heart, MessageCircle, Send } from 'lucide-react';
import { apiClient } from '@shared/lib/apiClient';
import Loader from '@shared/components/Loader';
import { useTrafficTracker } from '@shared/hooks/useTraffic';

interface BlogPostPageProps {
  slug?: string;
}

const vsCodeContent = `<p>Whether you are just starting out or have years of experience, the right extensions change how fast and confidently you write code.</p>
<h2>1. Prettier – Code Formatter</h2>
<p>Auto-formats your files on save. Supports JS, TS, HTML, CSS, JSON, Markdown. Never manually indent code again.</p>
<h2>2. ESLint</h2>
<p>Catches bugs before you run your code — unused variables, undefined references, accessibility violations — right in the editor.</p>
<h2>3. GitLens</h2>
<p>See exactly <em>who</em> changed a line, <em>why</em>, and <em>when</em> — all inline without leaving your file.</p>
<h2>4. GitHub Copilot</h2>
<p>AI-powered code completion that suggests entire functions, writes boilerplate, and drafts tests based on context.</p>
<h2>5. Thunder Client</h2>
<p>A lightweight REST client built into VS Code. Test APIs, inspect responses, and save request collections — no Postman needed.</p>
<h2>6. Auto Rename Tag</h2>
<p>Rename an HTML/JSX opening tag and the matching closing tag updates automatically.</p>
<h2>7. Error Lens</h2>
<p>Displays error messages inline next to the problem line instead of making you hover over underlines.</p>
<h2>8. Path Intellisense</h2>
<p>Autocompletes file paths as you type import statements. No more <code>../../utils</code> typos.</p>
<h2>9. Tailwind CSS IntelliSense</h2>
<p>Class name autocomplete, hover CSS previews, and lint warnings for invalid Tailwind classes.</p>
<h2>10. Better Comments</h2>
<p>Color-codes comments by type: <code>!</code> important, <code>?</code> question, <code>TODO</code> task. Makes scanning code for notes much faster.</p>
<h2>Start here</h2>
<p>Install <strong>Prettier + ESLint</strong> first — clean, consistent, bug-free code is the foundation. Add GitLens next. Happy coding! 🚀</p>`;

const mockPosts: Record<string, any> = {
  '10-vs-code-extensions-every-developer-needs': {
    id: 4,
    title: '10 VS Code Extensions Every Developer Needs',
    slug: '10-vs-code-extensions-every-developer-needs',
    content: vsCodeContent,
    author: 'Ofijan Team',
    created_at: '2026-05-07T10:00:00Z',
    image: null,
    likes_count: 19,
    comments_count: 4
  },
  'understanding-react-server-components': {
    id: 1,
    title: 'Understanding React Server Components in 5 Minutes',
    slug: 'understanding-react-server-components',
    content: '<p>A simple breakdown of the latest tech trend...</p><p>React Server Components are a new way to build React applications...</p>',
    author: 'System Admin',
    created_at: '2026-05-07T10:00:00Z',
    image: null,
    likes_count: 0,
    comments_count: 0
  },
  'student-budgeting-2000-birr': {
    id: 2,
    title: 'Student Budgeting: How to Live on 2000 Birr a Month',
    slug: 'student-budgeting-2000-birr',
    content: '<p>Practical tips for managing your allowance in Addis Ababa...</p>',
    author: 'System Admin',
    created_at: '2026-05-07T10:00:00Z',
    image: null,
    likes_count: 0,
    comments_count: 0
  },
  'managing-exam-stress': {
    id: 3,
    title: 'Managing Exam Stress: 5 Science-Backed Relaxing Tips',
    slug: 'managing-exam-stress',
    content: '<p>Don\'t let anxiety ruin your grades. Try these proven methods...</p>',
    author: 'System Admin',
    created_at: '2026-05-07T10:00:00Z',
    image: null,
    likes_count: 0,
    comments_count: 0
  },
  'vs-code-extensions': {
    id: 4,
    title: '10 VS Code Extensions Every Developer Needs',
    slug: 'vs-code-extensions',
    content: '<p>Boost your productivity with these must-have extensions...</p>',
    author: 'System Admin',
    created_at: '2026-05-07T10:00:00Z',
    image: null,
    likes_count: 0,
    comments_count: 0
  },
  'championship-finals-2026': {
    id: 5,
    title: 'Breaking: Championship Finals Results 2026',
    slug: 'championship-finals-2026',
    content: '<p>Complete coverage of 2026 championship finals results and highlights.</p>',
    author: 'System Admin',
    created_at: '2026-04-24T10:00:00Z',
    image: null,
    likes_count: 0,
    comments_count: 1
  },
  'cancer-treatment-breakthrough': {
    id: 6,
    title: 'Scientific Breakthrough: New Cancer Treatment Shows Promise',
    slug: 'cancer-treatment-breakthrough',
    content: '<p>Revolutionary cancer treatment breakthrough shows promise with 85% success rate in clinical trials.</p>',
    author: 'System Admin',
    created_at: '2026-04-24T10:00:00Z',
    image: null,
    likes_count: 0,
    comments_count: 0
  }
};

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

const BlogPostPage: React.FC<BlogPostPageProps> = ({ slug: propSlug }) => {
  const params = useParams<{ slug: string }>();
  const slug = propSlug || params?.slug;
  const [post, setPost] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [shareSuccess, setShareSuccess] = useState(false);

  useTrafficTracker('blog', slug);

   useEffect(() => {
     const fetchPost = async () => {
       if (!slug) return;
       try {
         const res = await apiClient.blog.getBySlug(slug);
         // Handle different response formats: { post: {} } or { data: { post: {} } }
         let postData = null;
         if (res && (res as any).post) {
           postData = (res as any).post;
         } else if (res && (res as any).data && (res as any).data.post) {
           postData = (res as any).data.post;
         }
         setPost(postData);
         if (postData) {
           setLikesCount(postData.likes_count || 0);
           // Fetch comments for this post
           fetchComments(postData.id);
           // Check if user liked this post
           checkIfLiked(postData.id);
         }
       } catch (err) {
         // Try to find in mock data when API fails
         const mockPost = mockPosts[slug];
         if (mockPost) {
           setPost(mockPost);
           setLikesCount(mockPost.likes_count || 0);
         }
       } finally {
         setLoading(false);
       }
     };
     fetchPost();
   }, [slug]);

   const fetchComments = async (postId: number) => {
     try {
        const res = await apiClient.blog.getComments(postId);
        if (Array.isArray(res)) {
          setComments(res);
        } else if (res && (res as any).comments) {
          setComments((res as any).comments);
        }
     } catch (err) {
       console.warn('Failed to fetch comments');
     }
   };

   const checkIfLiked = async (postId: number) => {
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
     if (!post?.id) return;
     try {
       const res = await apiClient.blog.toggleLike(post.id);
       if (res) {
         setLiked(res.liked);
         setLikesCount(res.likes_count);
       }
     } catch (err) {
       console.warn('Failed to toggle like');
       // Optimistic update fallback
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
       console.warn('Share failed');
     }
   };

   const handleSubmitComment = async (e: React.FormEvent) => {
     e.preventDefault();
     if (!post?.id || !newComment.trim()) return;
     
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
       console.warn('Failed to add comment');
       // Show error to user
       alert('Failed to add comment. Please make sure you are logged in.');
     } finally {
       setIsSubmittingComment(false);
     }
   };

  if (loading) return <Loader />;
  if (!post) return (
    <div className="max-w-7xl mx-auto px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">Post not found</h1>
       <Link href="/blog" className="text-primary hover:underline mt-4 inline-block">Back to Blog</Link>
    </div>
  );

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
              {post.author?.[0] || 'A'}
            </div>
            <div>
              <p className="font-semibold text-gray-900">{post.author || 'Admin'}</p>
              <p className="text-xs">Author</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            <span>{new Date(post.created_at).toLocaleDateString(undefined, { dateStyle: 'long' })}</span>
          </div>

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

      {post.image && (
        <div className="relative w-full h-[400px] rounded-3xl mb-12 shadow-sm overflow-hidden">
          <Image 
            src={post.image} 
            alt={post.title} 
            fill
            sizes="(max-width: 768px) 100vw, 800px"
            className="object-cover"
          />
        </div>
      )}

      <div 
        className="prose prose-lg max-w-none prose-primary text-gray-700 leading-relaxed"
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(post.content || '') }}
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


