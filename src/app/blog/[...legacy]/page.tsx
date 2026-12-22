import { notFound, permanentRedirect, redirect } from "next/navigation";
import { getBlogPostServer } from "@shared/lib/blogServer";

interface LegacyBlogPostProps {
  params: Promise<{ legacy: string[] }>;
}

/**
 * Historical blog links used /blog/{category}/{article-slug}/full.
 * Resolve the article by its actual current slug before redirecting so
 * obsolete URLs do not all collapse onto the blog homepage.
 */
export default async function LegacyBlogPost({ params }: LegacyBlogPostProps) {
  const { legacy } = await params;
  if (!Array.isArray(legacy) || legacy.length < 3 || legacy.at(-1)?.toLowerCase() !== "full") {
    notFound();
  }

  const slug = legacy[legacy.length - 2]?.trim();
  if (!slug) notFound();

  const result = await getBlogPostServer(slug);
  if (result.status === "missing") notFound();

  if (result.status === "ok") {
    const canonicalSlug = String(result.post.slug ?? slug).trim();
    if (!canonicalSlug) notFound();
    permanentRedirect(`/blog/${encodeURIComponent(canonicalSlug)}`);
  }

  // A temporary backend outage must not turn an existing old article into a
  // permanent 404. Let the current article page retry the same slug client-side.
  redirect(`/blog/${encodeURIComponent(slug)}`);
}
