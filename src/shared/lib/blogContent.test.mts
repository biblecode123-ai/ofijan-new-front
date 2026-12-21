import { test } from "node:test";
import assert from "node:assert/strict";
import {
  blogListingState,
  extractPost,
  extractPostList,
  htmlToPlainText,
  postAuthorName,
  postImageUrl,
  postSummary,
  sanitizeArticleHtml,
} from "./blogContent.ts";

const post = { id: 7, title: "Exit exam tips", slug: "exit-exam-tips", content: "<p>Hi</p>" };

test("extractPost reads every response shape the backend has used", () => {
  assert.deepEqual(extractPost({ data: { post } }), post);
  assert.deepEqual(extractPost({ post }), post);
  assert.deepEqual(extractPost({ data: post }), post);
  assert.deepEqual(extractPost(post), post);
});

test("extractPost returns null when no post is in the response", () => {
  assert.equal(extractPost(null), null);
  assert.equal(extractPost({ data: null }), null);
  assert.equal(extractPost({ message: "Not found" }), null);
  assert.equal(extractPost({ data: { post: { id: 1, title: "  " } } }), null);
});

test("extractPostList reads a paginator and its page info", () => {
  const page = extractPostList({ data: { data: [post, { id: 8, title: "B" }], current_page: 1, last_page: 3 } });
  assert.equal(page.posts.length, 2);
  assert.equal(page.hasMore, true);
  const last = extractPostList({ data: { data: [post], current_page: 3, last_page: 3 } });
  assert.equal(last.hasMore, false);
});

test("extractPostList falls back to a full page of 10 without a paginator", () => {
  const ten = Array.from({ length: 10 }, (_, i) => ({ id: i, title: `P${i}` }));
  assert.equal(extractPostList({ data: ten }).hasMore, true);
  assert.equal(extractPostList([post]).hasMore, false);
  assert.deepEqual(extractPostList({ nothing: true }), { posts: [], hasMore: false });
});

test("extractPostList drops items that are not posts", () => {
  const page = extractPostList({ data: [post, null, { id: 2 }, "x"] });
  assert.deepEqual(page.posts, [post]);
});

test("postAuthorName handles string and object authors", () => {
  assert.equal(postAuthorName({ author: "Abebe" }), "Abebe");
  assert.equal(postAuthorName({ author: { name: "Sara" } }), "Sara");
  assert.equal(postAuthorName({ author: null }), "Ofijan Team");
});

test("postImageUrl prefers image, then the first media item", () => {
  assert.equal(postImageUrl({ ...post, image: "https://x/a.png" }), "https://x/a.png");
  assert.equal(postImageUrl({ ...post, media: [{ media_url: "https://x/b.png" }] }), "https://x/b.png");
  assert.equal(postImageUrl(post), null);
});

test("sanitizeArticleHtml keeps allowed formatting", () => {
  assert.equal(
    sanitizeArticleHtml('<h2>Title</h2><p>Some <strong>bold</strong> and <a href="https://ofijan.com/x">link</a></p>'),
    '<h2>Title</h2><p>Some <strong>bold</strong> and <a href="https://ofijan.com/x">link</a></p>',
  );
  assert.equal(sanitizeArticleHtml('<img src="/a.png" alt="A">'), '<img src="/a.png" alt="A">');
});

test("sanitizeArticleHtml removes scripts, handlers and unsafe URLs", () => {
  assert.equal(sanitizeArticleHtml("<p>a<script>alert(1)</script>b</p>"), "<p>ab</p>");
  assert.equal(sanitizeArticleHtml('<p onclick="x()">a</p>'), "<p>a</p>");
  assert.equal(sanitizeArticleHtml('<a href="javascript:alert(1)">x</a>'), "<a>x</a>");
  assert.equal(sanitizeArticleHtml('<a href="jav&#x09;ascript:alert(1)">x</a>'), "<a>x</a>");
  assert.equal(sanitizeArticleHtml('<img src="data:image/svg+xml,x" onerror="x()">'), "<img>");
  assert.equal(sanitizeArticleHtml("<iframe src=x></iframe><style>p{}</style>ok"), "ok");
  assert.equal(sanitizeArticleHtml("<svg><script>x</script></svg>t"), "t");
});

test("sanitizeArticleHtml escapes text and keeps entities readable", () => {
  assert.equal(sanitizeArticleHtml("a < b && c > d"), "a &lt; b &amp;&amp; c &gt; d");
  assert.equal(sanitizeArticleHtml("&lt;script&gt;"), "&lt;script&gt;");
  assert.equal(sanitizeArticleHtml('<p title="&quot;x&quot;">y</p>'), '<p title="&quot;x&quot;">y</p>');
});

test("sanitizeArticleHtml balances tags so a post can't break the page", () => {
  assert.equal(sanitizeArticleHtml("<div><p>open"), "<div><p>open</p></div>");
  assert.equal(sanitizeArticleHtml("</div>text</p>"), "text");
  assert.equal(sanitizeArticleHtml("<ul><li>a</ul>"), "<ul><li>a</li></ul>");
});

test("sanitizeArticleHtml adds rel to links that open a new tab", () => {
  assert.equal(
    sanitizeArticleHtml('<a href="https://x.com" target="_blank">x</a>'),
    '<a href="https://x.com" target="_blank" rel="noopener noreferrer">x</a>',
  );
});

test("htmlToPlainText and postSummary give clean text", () => {
  assert.equal(htmlToPlainText("<p>Hello&nbsp;<b>world</b></p><script>x</script>"), "Hello world");
  assert.equal(postSummary({ excerpt: "", content: "<p>Short</p>" }), "Short");
  const long = postSummary({ content: `<p>${"word ".repeat(60)}</p>` }, 50);
  assert.ok(long.length <= 50);
  assert.ok(long.endsWith("…"));
});

test("toPostListItem drops the article body but keeps what a card shows", async () => {
  const { toPostListItem } = await import("./blogContent.ts");
  const withExcerpt = toPostListItem({ ...post, excerpt: "Short", content: "<p>Long body</p>" });
  assert.equal(withExcerpt.content, "");
  assert.equal(withExcerpt.excerpt, "Short");
  const noExcerpt = toPostListItem({ ...post, content: `<h2>Hi</h2><p>${"a ".repeat(400)}</p>` }, 20);
  assert.equal(noExcerpt.content, "Hi a a a a a a a a a");
  assert.equal(noExcerpt.title, post.title);
});

test("blog listing state: posts, empty and unreachable", () => {
  assert.equal(blogListingState({ status: 200, json: {} }, 3), "has-posts");
  assert.equal(blogListingState({ status: 200, json: {} }, 0), "empty");
  // The API has no posts endpoint today: a 404 means there is nothing to show.
  assert.equal(blogListingState({ status: 404, json: null }, 0), "empty");
  // An outage must not take a real blog out of search.
  assert.equal(blogListingState(null, 0), "unreachable");
  assert.equal(blogListingState({ status: 503, json: null }, 0), "unreachable");
});
