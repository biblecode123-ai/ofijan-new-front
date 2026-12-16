import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import { Suspense } from "react";
import Loader from "@shared/components/Loader";
import BlogListingPage from "@apps/blog/pages/BlogListingPage";

export const metadata: Metadata = buildPageMetadata({
  title: "Exam News, Study Tips and Updates",
  description: "Exit exam news, study tips, scholarship updates and exam preparation advice for Ethiopian students from the Ofijan team.",
  path: "/blog",
});

export default function Blog() {
  return (
    <Suspense fallback={<Loader />}>
      <BlogListingPage />
    </Suspense>
  );
}
