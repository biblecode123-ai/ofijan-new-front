import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import BlogListingPage from "@apps/blog/pages/BlogListingPage";
import { toPostListItem } from "@shared/lib/blogContent";
import { getBlogPostsServer } from "@shared/lib/blogServer";

export const metadata: Metadata = buildPageMetadata({
  title: "Exam News, Study Tips and Updates",
  description: "Exit exam news, study tips, scholarship updates and exam preparation advice for Ethiopian students from the Ofijan team.",
  path: "/blog",
});

/** Posts change when the team publishes; refresh every 10 minutes. */
export const revalidate = 600;

/**
 * The first page of posts is fetched here so the heading and the article
 * links are in the server HTML. When the backend can't be reached the page
 * loads the posts in the browser, as it did before.
 */
export default async function Blog() {
  const firstPage = await getBlogPostsServer();
  return (
    <BlogListingPage
      initialPosts={firstPage ? firstPage.posts.map((post) => toPostListItem(post)) : null}
      initialHasMore={firstPage?.hasMore}
    />
  );
}
