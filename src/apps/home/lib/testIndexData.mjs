// Raw backend-shaped fixture — deliberately dirty. Contains timestamps,
// deleted_at, nested relations and other fields the normalizer must strip,
// so the regression test actually has something to catch.
// (.mjs: no type-stripping needed; imported by the .test.mts suite.)

const rawExam = (id, overrides = {}) => ({
  id,
  exam_title: `Exit Exam ${2015 + (id % 8)}`,
  academic_year: id % 2 ? `${2015 + (id % 8)} E.C.` : null,
  description: "Full exit exam mock with explanations.",
  is_premium: id % 3 === 0,
  audience: id % 3 === 0 ? "premium" : "public",
  questions_count: 40 + id,
  total_time: 5400,
  department_id: 1 + (id % 4),
  category_id: 5,
  created_at: "2025-01-01T00:00:00.000000Z",
  updated_at: "2025-06-01T00:00:00.000000Z",
  real_exam_settings: { sections: 3, shuffle: true },
  ...overrides,
});

const rawDepartment = (id, overrides = {}) => ({
  id,
  name: `Department ${id}`,
  abbreviation: `DEP${id}`,
  college: { id: 1, name: "College of Testing", created_at: "2024-01-01" },
  exam_category_id: 5,
  exams_count: 3,
  questions_count: 120,
  created_at: "2023-05-01T00:00:00.000000Z",
  updated_at: "2024-02-01T00:00:00.000000Z",
  deleted_at: id === 4 ? "2025-01-01T00:00:00.000000Z" : null,
  ...overrides,
});

const rawPost = (id) => ({
  id,
  title: `Study tip #${id}`,
  slug: `study-tip-${id}`,
  body: "<p>Paragraph</p>",
  is_published: true,
  published_at: "2025-03-01T00:00:00.000000Z",
  created_at: "2025-02-01T00:00:00.000000Z",
  updated_at: "2025-02-02T00:00:00.000000Z",
});

const rawScholarship = (id) => ({
  id,
  title: `Scholarship ${id}`,
  university_name: "Test University",
  deadline: "2026-01-01",
  description: "Details…",
  created_at: "2025-01-15T00:00:00.000000Z",
  updated_at: "2025-01-16T00:00:00.000000Z",
});

const rawTestimonial = (id) => ({
  id,
  student_name: `Student ${id}`,
  course_or_exam: "Exit Exam",
  testimonial: "Great preparation platform.",
  is_approved: 1,
  created_at: "2025-04-01T00:00:00.000000Z",
  updated_at: "2025-04-02T00:00:00.000000Z",
});

const rawCategory = (id, slug) => ({
  id,
  name: `Category ${id}`,
  slug,
  exams_count: 4,
  created_at: "2023-01-01T00:00:00.000000Z",
  updated_at: "2023-01-02T00:00:00.000000Z",
});

export function buildTestIndexData() {
  return {
    categories: [
      rawCategory(1, "exit-exam"),
      rawCategory(2, "gat"),
      rawCategory(3, "grade-6"), // admin-only — must be filtered out
      rawCategory(4, "coc"), // admin-only — must be filtered out
    ],
    exams: Array.from({ length: 24 }, (_, i) => rawExam(i + 1)),
    posts: Array.from({ length: 6 }, (_, i) => rawPost(i + 1)),
    scholarships: Array.from({ length: 4 }, (_, i) => rawScholarship(i + 1)),
    testimonials: Array.from({ length: 3 }, (_, i) => rawTestimonial(i + 1)),
    departments: Array.from({ length: 12 }, (_, i) => rawDepartment(i + 1)),
    stats: {
      total_students: 2453,
      total_exams: 15750,
      total_questions: 15750,
    },
  };
}
