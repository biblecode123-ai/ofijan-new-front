import type { Metadata } from "next";
import Link from "next/link";
import { buildPageMetadata } from "@shared/lib/seo";
import BlogListingPage from "@apps/blog/pages/BlogListingPage";
import { toPostListItem } from "@shared/lib/blogContent";
import { getBlogListingState, getBlogPostsServer } from "@shared/lib/blogServer";

/**
 * While the blog has no posts the page is only a heading and an empty list,
 * which search engines count as a thin page, so it stays out of search until
 * the first post is published (and is left out of the sitemap the same way).
 */
export async function generateMetadata(): Promise<Metadata> {
  const state = await getBlogListingState();
  return buildPageMetadata({
    title: "Ethiopian Exit Exam and NGAT News and Study Tips",
    description:
      "Read Ofijan updates, Ethiopian Exit Exam and NGAT preparation tips, study guidance and education news for university students.",
    path: "/blog",
    noIndex: state === "empty",
  });
}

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
    <>
      <BlogListingPage
        initialPosts={firstPage ? firstPage.posts.map((post) => toPostListItem(post)) : null}
        initialHasMore={firstPage?.hasMore}
      />
      <section aria-labelledby="ofijan-blog-guide" className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
          <h2 id="ofijan-blog-guide" className="text-xl font-bold text-gray-900">
            Exam preparation updates and practical study guidance
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-gray-700">
            The Ofijan blog shares updates and learning guidance for students preparing for university examinations
            in Ethiopia. Use the articles to support your revision, stay informed about relevant education topics
            and build a more organised preparation routine. Always confirm registration dates, examination rules
            and official announcements with the responsible university or government authority.
          </p>
          <p className="mt-4 text-sm leading-relaxed text-gray-700">
            For direct practice, visit the <Link href="/exams/exit-exam" className="font-semibold text-purple-700 underline">Exit Exam question directory</Link>
            {" "}or the <Link href="/exams/gat" className="font-semibold text-purple-700 underline">NGAT (GAT) practice page</Link>.
            {" "}You can also use the <Link href="/blueprint" className="font-semibold text-purple-700 underline">Exit Exam blueprint directory</Link>
            {" "}to understand the course areas covered by available department blueprints.
          </p>
        </div>
      </section>
    </>
  );
}
