import { SITE_URL, SOCIAL_PROFILES } from "@shared/lib/seo";
import { CATEGORY_SEO, categoryPath } from "@shared/lib/categorySeo";

export const dynamic = "force-static";

/**
 * /llms.txt — a short, plain-text guide to the site for AI assistants and
 * answer engines (https://llmstxt.org). Built from the same category copy the
 * pages use, so it never drifts from what visitors see.
 */
export function GET() {
  const categories = Object.values(CATEGORY_SEO)
    .map((c) => `- [${c.name}](${SITE_URL}${categoryPath(c)}): ${c.description}`)
    .join("\n");

  const body = `# Ofijan

> Ofijan (ofijan.com) is an Ethiopian online exam preparation platform. Students practise past and model questions for the national university exit exam, the Graduate Admission Test (GAT), the Grade 12 national exam, job exams and first-year university courses, with answers, explanations and timed mock exams.

Every exam can be taken in study mode (answer and explanation after each question) or timed test mode (scored at the end, like the real exam). A free account includes a limited number of exams per day; Premium unlocks unlimited exams and every study mode. The site is in English and serves students across Ethiopia.

## Exam categories

${categories}

## Study tools

- [All exams](${SITE_URL}/exams): Every exam category and department.
- [Exam blueprints](${SITE_URL}/blueprint): The courses, chapters and topics each department's exam covers, with question weights.
- [Short notes](${SITE_URL}/short-notes): Revision notes organised by course, chapter and topic.
- [Quizzes](${SITE_URL}/quizzes): Short timed quizzes.
- [Universities](${SITE_URL}/student/universities): Profiles of Ethiopian universities.
- [Scholarships](${SITE_URL}/scholarships): Current scholarship opportunities.

## About

- [About Ofijan](${SITE_URL}/about)
- [Pricing](${SITE_URL}/pricing)
- [Contact](${SITE_URL}/contact): support@ofijan.com
- [Blog](${SITE_URL}/blog)

## Official profiles

${SOCIAL_PROFILES.map((u) => `- ${u}`).join("\n")}
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
