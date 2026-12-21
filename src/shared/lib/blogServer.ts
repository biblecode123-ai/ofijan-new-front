import "server-only";

import { cache } from "react";
import { API_BASE_URL_WITH_VERSION } from "./config";
import {
  blogListingState,
  extractPost,
  extractPostList,
  type BlogListingState,
  type BlogPostLike,
  type PostListPage,
} from "./blogContent";

const FETCH_TIMEOUT_MS = 8_000;
/** Posts change when the team publishes; ten minutes is fresh enough. */
export const BLOG_REVALIDATE_SECONDS = 600;

async function getJson(path: string): Promise<{ status: number; json: unknown } | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(`${API_BASE_URL_WITH_VERSION}${path}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      next: { revalidate: BLOG_REVALIDATE_SECONDS },
    });
    if (!res.ok) return { status: res.status, json: null };
    return { status: res.status, json: await res.json() };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * The first page of posts (GET /v1/posts?page=1, the endpoint the listing
 * page calls in the browser), fetched on the server so the article links are
 * in the first HTML. Null when the backend can't be reached; the page then
 * loads the posts in the browser as before.
 */
export const getBlogPostsServer = cache(async (): Promise<PostListPage | null> => {
  const res = await getJson("/posts?page=1");
  if (!res || res.json == null) return null;
  return extractPostList(res.json);
});

export const getBlogListingState = cache(async (): Promise<BlogListingState> => {
  const res = await getJson("/posts?page=1");
  const count = res?.json != null ? extractPostList(res.json).posts.length : 0;
  return blogListingState(res, count);
});

export type BlogPostLookup =
  | { status: "ok"; post: BlogPostLike }
  /** The backend says the post does not exist. */
  | { status: "missing" }
  /** The backend could not be reached or answered with an error. */
  | { status: "error" };

/**
 * One post by slug (GET /v1/posts/{slug}, the endpoint the post page calls in
 * the browser). "missing" only when the backend answers 404, or answers with
 * an explicit null post, so an outage or an unexpected response shape never
 * turns real articles into 404s.
 */
export const getBlogPostServer = cache(async (slug: string): Promise<BlogPostLookup> => {
  const res = await getJson(`/posts/${encodeURIComponent(slug)}`);
  if (!res) return { status: "error" };
  if (res.status === 404) return { status: "missing" };
  if (res.json == null) return { status: "error" };
  const post = extractPost(res.json);
  if (post) return { status: "ok", post };
  return isExplicitlyEmpty(res.json) ? { status: "missing" } : { status: "error" };
});

function isExplicitlyEmpty(json: unknown): boolean {
  if (!json || typeof json !== "object") return false;
  const rec = json as Record<string, unknown>;
  const data = rec.data as Record<string, unknown> | null | undefined;
  return rec.post === null || data === null || (data != null && typeof data === "object" && data.post === null);
}
