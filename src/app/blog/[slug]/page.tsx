import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BlogPostPage from "@apps/blog/pages/BlogPostPage";
import JsonLd from "@/components/SEO/JsonLd";
import { postAuthorName, postImageUrl, postSummary } from "@shared/lib/blogContent";
import { getBlogPostServer } from "@shared/lib/blogServer";
import { absoluteUrl, breadcrumbJsonLd, buildPageMetadata, SITE_NAME } from "@shared/lib/seo";

interface BlogPostProps {
  params: Promise<{ slug: string }>;
}

/** Posts change when the team publishes; refresh every 10 minutes. */
export const revalidate = 600;

const isAbsolute = (url: string | null): url is string => Boolean(url && /^https?:\/\//i.test(url));

export async function generateMetadata({ params }: BlogPostProps): Promise<Metadata> {
  const { slug } = await params;
  const found = await getBlogPostServer(slug);
  if (found.status === "missing") notFound();

  if (found.status !== "ok") {
    return buildPageMetadata({
      title: "Blog Article",
      description: "Exam news, study tips and updates for Ethiopian students from the Ofijan team.",
      path: `/blog/${slug}`,
      type: "article",
    });
  }

  const { post } = found;
  const image = postImageUrl(post);
  return buildPageMetadata({
    title: post.title,
    description: postSummary(post) || `${post.title} on the Ofijan blog.`,
    path: `/blog/${slug}`,
    type: "article",
    ...(isAbsolute(image) ? { image } : {}),
  });
}

export default async function BlogPost({ params }: BlogPostProps) {
  const { slug } = await params;
  const found = await getBlogPostServer(slug);
  // Only a definite "doesn't exist" from the backend is a 404. When the
  // backend can't be reached the page loads the post in the browser instead,
  // and shows a plain error if that fails too.
  if (found.status === "missing") notFound();
  if (found.status !== "ok") return <BlogPostPage slug={slug} initialPost={null} />;

  const { post } = found;
  const image = postImageUrl(post);
  const published = typeof post.created_at === "string" ? post.created_at : undefined;
  const updated = typeof post.updated_at === "string" ? post.updated_at : published;
  const summary = postSummary(post);
  const authorName = postAuthorName(post, "");

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Blog", path: "/blog" },
            { name: post.title, path: `/blog/${slug}` },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: post.title,
            ...(summary ? { description: summary } : {}),
            url: absoluteUrl(`/blog/${slug}`),
            mainEntityOfPage: absoluteUrl(`/blog/${slug}`),
            ...(published ? { datePublished: published } : {}),
            ...(updated ? { dateModified: updated } : {}),
            ...(isAbsolute(image) ? { image } : {}),
            author: authorName
              ? { "@type": "Person", name: authorName }
              : { "@type": "Organization", name: SITE_NAME },
            publisher: { "@type": "Organization", name: SITE_NAME },
          },
        ]}
      />
      <BlogPostPage slug={slug} initialPost={post} />
    </>
  );
}
