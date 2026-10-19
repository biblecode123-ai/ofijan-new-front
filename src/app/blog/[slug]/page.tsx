import { Suspense } from "react";
import type { Metadata } from 'next';
import { BACKEND_URL } from '@shared/lib/config';
import BlogPostPage from "@apps/blog/pages/BlogPostPage";

interface BlogPostProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: BlogPostProps): Promise<Metadata> {
  const { slug } = await params;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ofijan.com';
  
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

  const pageTitle = `${title} | Ofijan Blog`;

  return {
    title: pageTitle,
    description,
    alternates: {
      canonical: `${siteUrl}/blog/${slug}`,
    },
    openGraph: {
      title: pageTitle,
      description,
      url: `${siteUrl}/blog/${slug}`,
      siteName: 'Ofijan',
      images: [{ url: `${siteUrl}/images/olml.png`, width: 1200, height: 630, alt: title }],
      type: 'article',
    },
    twitter: {
      card: 'summary_large_image',
      title: pageTitle,
      description,
      images: [`${siteUrl}/images/olml.png`],
    },
  };
}

export default async function BlogPost({ params }: BlogPostProps) {
  const { slug } = await params;
  return (
    <Suspense fallback={<div>Loading Article...</div>}>
      <BlogPostPage slug={slug} />
    </Suspense>
  );
}
