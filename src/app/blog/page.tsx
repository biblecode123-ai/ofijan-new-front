import { Suspense } from "react";
import BlogListingPage from "@apps/blog/pages/BlogListingPage";
import type { Metadata } from 'next';
import { BACKEND_URL } from '@shared/lib/config';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ofijan.com';
const title = 'Ofijan Blog – Ethiopian Exam Tips, News & Study Guides';
const description = 'Read insightful articles, exam updates, study tips, and guides for exit exams, GAT, COC, and national exams in Ethiopia.';
const canonicalUrl = `${siteUrl}/blog`;

export async function generateMetadata(): Promise<Metadata> {
  let hasPosts = true;
  try {
    const res = await fetch(`${BACKEND_URL}/api/posts`, {
      headers: { 'Content-Type': 'application/json' },
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const json = await res.json();
      const posts = json?.data?.data || json?.data || (Array.isArray(json) ? json : []);
      if (Array.isArray(posts) && posts.length === 0) {
        hasPosts = false;
      }
    }
  } catch {
    hasPosts = false;
  }

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    robots: hasPosts ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: {
      title: `${title} | Ofijan`,
      description,
      url: canonicalUrl,
      siteName: 'Ofijan',
      images: [{ url: `${siteUrl}/images/olml.png`, width: 1200, height: 630, alt: title }],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | Ofijan`,
      description,
      images: [`${siteUrl}/images/olml.png`],
    },
  };
}

export default async function Blog() {
  let posts: any[] = [];
  try {
    const res = await fetch(`${BACKEND_URL}/api/posts`, {
      headers: { 'Content-Type': 'application/json' },
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const json = await res.json();
      posts = json?.data?.data || json?.data || (Array.isArray(json) ? json : []);
    }
  } catch {}

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": siteUrl },
      { "@type": "ListItem", "position": 2, "name": "Blog", "item": canonicalUrl }
    ]
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <div className="sr-only">
        <h1>{title}</h1>
        <p>{description}</p>
        <nav aria-label="Blog Posts">
          <ul>
            {posts.map((post: any) => {
              const slug = post.slug || post.id;
              return (
                <li key={post.id || slug}>
                  <a href={`/blog/${slug}`}>{post.title}</a>
                </li>
              );
            })}
          </ul>
        </nav>
        {posts.length === 0 && <p>No blog posts available at the moment. Check back soon for study tips and exam updates.</p>}
      </div>
      <Suspense fallback={<div>Loading Blog...</div>}>
        <BlogListingPage />
      </Suspense>
    </>
  );
}
