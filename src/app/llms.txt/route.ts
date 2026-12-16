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

> Ofijan Exams (ofijan.com) is an Ethiopian study companion focused on university Exit Exam and Graduate Admission Test (GAT) preparation. Students can find department-based past and model practice, exam blueprints, timed practice and question explanations where available. Coverage and explanation availability vary by department and exam.

Ofijan provides study and timed-test experiences where supported by the selected exam. Students should check each exam page for its available modes, question coverage and explanation detail. The platform serves students across Ethiopia.

## Primary preparation areas

- [Ethiopian University Exit Exam](${SITE_URL}/exams/exit-exam): Department-based past and model exam practice, with links to department pages and exam blueprints.
- [Graduate Admission Test (GAT/NGAT)](${SITE_URL}/exams/gat): Practice for verbal, quantitative and analytical reasoning question types.

## Additional exam categories

${categories}

## Study tools

- [All exams](${SITE_URL}/exams): Browse the other exam categories and available department resources.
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
