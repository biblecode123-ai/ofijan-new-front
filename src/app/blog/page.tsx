import { Suspense } from "react";
import BlogListingPage from "@apps/blog/pages/BlogListingPage";

export default function Blog() {
  return (
    <Suspense fallback={<div>Loading Blog...</div>}>
      <BlogListingPage />
    </Suspense>
  );
}
