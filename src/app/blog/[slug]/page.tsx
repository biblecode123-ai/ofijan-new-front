import { Suspense } from "react";
import type { Metadata } from 'next';
import BlogPostPage from "@apps/blog/pages/BlogPostPage";

export async function generateMetadata({ params }: BlogPostProps): Promise<Metadata> {
  const { slug } = await params;
  
  // Fetch blog metadata (placeholder for backend API)
  // const post = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/blogs/${slug}`).then(res => res.json());

  return {
    title: `Blog Post`, // Replace with: post.title
    description: `Read this article on Ofijan`, // Replace with: post.excerpt
    openGraph: {
      title: `Blog Post | Ofijan`,
      description: `Read this article on Ofijan to learn more!`,
    }
  };
}

interface BlogPostProps {
  params: Promise<{ slug: string }>;
}

export default async function BlogPost({ params }: BlogPostProps) {
  const { slug } = await params;
  return (
    <Suspense fallback={<div>Loading Article...</div>}>
      <BlogPostPage slug={slug} />
    </Suspense>
  );
}
