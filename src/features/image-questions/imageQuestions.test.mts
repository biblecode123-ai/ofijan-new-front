import test from "node:test";
import assert from "node:assert/strict";

interface MockQuestion {
  id: number;
  question_number: number;
  image_url: string;
}

interface MockComment {
  id: number;
  image_question_id: number;
  user_id: number;
  parent_id: number | null;
  comment: string;
  replies?: MockComment[];
}

function getNavigationState(currentIndex: number, totalQuestions: number) {
  return {
    isFirst: currentIndex === 0,
    isLast: currentIndex === totalQuestions - 1,
    canGoPrev: currentIndex > 0,
    canGoNext: currentIndex < totalQuestions - 1,
  };
}

function buildCommentTree(flatComments: MockComment[]): MockComment[] {
  const map = new Map<number, MockComment>();
  const roots: MockComment[] = [];

  flatComments.forEach((c) => {
    map.set(c.id, { ...c, replies: [] });
  });

  flatComments.forEach((c) => {
    const item = map.get(c.id)!;
    if (c.parent_id && map.has(c.parent_id)) {
      map.get(c.parent_id)!.replies!.push(item);
    } else {
      roots.push(item);
    }
  });

  return roots;
}

function normalizeImageUrl(path: string, baseUrl = "http://localhost:8000/storage/"): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  const cleanPath = path.replace(/^\/+/, "");
  return `${baseUrl.replace(/\/+$/, "")}/${cleanPath}`;
}

test("Question navigation bounds", async (t) => {
  await t.test("disables previous and enables next at Question 1", () => {
    const state = getNavigationState(0, 50);
    assert.equal(state.isFirst, true);
    assert.equal(state.isLast, false);
    assert.equal(state.canGoPrev, false);
    assert.equal(state.canGoNext, true);
  });

  await t.test("enables both previous and next at Question 25 of 50", () => {
    const state = getNavigationState(24, 50);
    assert.equal(state.isFirst, false);
    assert.equal(state.isLast, false);
    assert.equal(state.canGoPrev, true);
    assert.equal(state.canGoNext, true);
  });

  await t.test("disables next and enables previous at Question 50 of 50", () => {
    const state = getNavigationState(49, 50);
    assert.equal(state.isFirst, false);
    assert.equal(state.isLast, true);
    assert.equal(state.canGoPrev, true);
    assert.equal(state.canGoNext, false);
  });

  await t.test("single question exam disables both next and previous", () => {
    const state = getNavigationState(0, 1);
    assert.equal(state.isFirst, true);
    assert.equal(state.isLast, true);
    assert.equal(state.canGoPrev, false);
    assert.equal(state.canGoNext, false);
  });
});

test("Comment tree hierarchy", async (t) => {
  await t.test("nests replies under their parent comment", () => {
    const flat: MockComment[] = [
      { id: 1, image_question_id: 25, user_id: 10, parent_id: null, comment: "Root comment 1" },
      { id: 2, image_question_id: 25, user_id: 11, parent_id: 1, comment: "Reply to 1" },
      { id: 3, image_question_id: 25, user_id: 12, parent_id: 1, comment: "Another reply to 1" },
      { id: 4, image_question_id: 25, user_id: 13, parent_id: null, comment: "Root comment 2" },
    ];

    const tree = buildCommentTree(flat);
    assert.equal(tree.length, 2);
    assert.equal(tree[0].id, 1);
    assert.equal(tree[0].replies?.length, 2);
    assert.equal(tree[0].replies?.[0].id, 2);
    assert.equal(tree[0].replies?.[1].id, 3);
    assert.equal(tree[1].id, 4);
    assert.equal(tree[1].replies?.length, 0);
  });
});

test("Image URL normalization", async (t) => {
  await t.test("preserves existing full URLs", () => {
    const full = "https://cdn.ofijan.com/exams/5/q1.jpg";
    assert.equal(normalizeImageUrl(full), full);
  });

  await t.test("prepends storage base URL to relative storage paths", () => {
    const relative = "image-question-exams/5/question-001.jpg";
    assert.equal(
      normalizeImageUrl(relative, "http://localhost:8000/storage/"),
      "http://localhost:8000/storage/image-question-exams/5/question-001.jpg"
    );
  });
});
