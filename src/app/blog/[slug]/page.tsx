import { Suspense } from "react";
import BlogPostPage from "@apps/blog/pages/BlogPostPage";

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
