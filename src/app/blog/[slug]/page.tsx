import { Suspense } from "react";
import type { Metadata } from 'next';
import { BACKEND_URL } from '@shared/lib/config';
import BlogPostPage from "@apps/blog/pages/BlogPostPage";
import { buildPageMetadata } from "@shared/lib/seo";

interface BlogPostProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: BlogPostProps): Promise<Metadata> {
  const { slug } = await params;
  let title = `Blog Article`;
  let description = `Read insightful articles, exam updates, and study tips on Ofijan Ethiopia.`;

  try {
    const res = await fetch(`${BACKEND_URL}/api/posts/${slug}`, {
      headers: { 'Content-Type': 'application/json' },
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const json = await res.json();
      const post = json.data || json;
      if (post?.title) {
        title = post.title;
        description = post.excerpt || post.content?.substring(0, 160) || description;
      }
    }
  } catch {
    // Fall back to clean default
  }

  return buildPageMetadata({
    title,
    description: String(description).replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().slice(0, 160),
    path: `/blog/${slug}`,
    type: "article",
  });
}

export default async function BlogPost({ params }: BlogPostProps) {
  const { slug } = await params;
  return (
    <Suspense fallback={<div>Loading Article...</div>}>
      <BlogPostPage slug={slug} />
    </Suspense>
  );
}
