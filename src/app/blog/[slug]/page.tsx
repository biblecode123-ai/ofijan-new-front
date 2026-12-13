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
  const canonicalUrl = `${siteUrl}/blog/${slug}`;

  return {
    title: pageTitle,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: pageTitle,
      description,
      url: canonicalUrl,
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
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ofijan.com';
  
  let postTitle = `Blog Article`;
  let postExcerpt = '';
  let updatedAt = new Date().toISOString();

  try {
    const res = await fetch(`${BACKEND_URL}/api/posts/${slug}`, {
      headers: { 'Content-Type': 'application/json' },
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const json = await res.json();
      const post = json.data || json;
      if (post?.title) {
        postTitle = post.title;
        postExcerpt = post.excerpt || '';
        updatedAt = post.updated_at || updatedAt;
      }
    }
  } catch {}

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": postTitle,
    "description": postExcerpt,
    "image": `${siteUrl}/images/olml.png`,
    "author": {
      "@type": "Organization",
      "name": "Ofijan"
    },
    "publisher": {
      "@type": "Organization",
      "name": "Ofijan",
      "logo": {
        "@type": "ImageObject",
        "url": `${siteUrl}/images/olml.png`
      }
    },
    "datePublished": updatedAt,
    "dateModified": updatedAt,
    "mainEntityOfPage": `${siteUrl}/blog/${slug}`
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": siteUrl },
      { "@type": "ListItem", "position": 2, "name": "Blog", "item": `${siteUrl}/blog` },
      { "@type": "ListItem", "position": 3, "name": postTitle, "item": `${siteUrl}/blog/${slug}` }
    ]
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <div className="sr-only">
        <h1>{postTitle}</h1>
        <p>{postExcerpt}</p>
        <p><a href="/blog">Back to Blog Listing</a></p>
      </div>
      <Suspense fallback={<div>Loading Article...</div>}>
        <BlogPostPage slug={slug} />
      </Suspense>
    </>
  );
}
