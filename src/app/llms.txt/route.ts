import { SITE_URL, SOCIAL_PROFILES } from "@shared/lib/seo";
import { CATEGORY_SEO, categoryPath } from "@shared/lib/categorySeo";
import { getExitExamIndex } from "@shared/lib/exitExamServer";
import { groupByField } from "@shared/lib/exitExamDepartments";

/** Rebuilt hourly so new exit exam departments appear without a deploy. */
export const revalidate = 3600;

/** Ofijan is only for these two exams; other category pages are not listed. */
const FOCUS_SLUGS = ["exit-exam", "gat"];

/**
 * /llms.txt — a short, plain-text guide to the site for AI assistants and
 * answer engines (https://llmstxt.org). Built from the same category copy the
 * pages use, so it never drifts from what visitors see.
 */
export async function GET() {
  const categories = FOCUS_SLUGS.map((slug) => CATEGORY_SEO[slug])
    .filter(Boolean)
    .map((c) => `- [${c.name}](${SITE_URL}${categoryPath(c)}): ${c.description}`)
    .join("\n");

  const index = (await getExitExamIndex()).filter((d) => d.examsCount > 0);
  const departments = groupByField(index)
    .map((g) => `### ${g.field}\n\n${g.departments.map((d) => `- [${d.name} exit exam](${SITE_URL}${d.path})`).join("\n")}`)
    .join("\n\n");

  const body = `# Ofijan

> Ofijan (ofijan.com) is an Ethiopian online exam preparation platform for two national exams: the university exit exam, practised by department, and the National Graduate Admission Test (NGAT, also called GAT). Students practise past and model questions with answers, explanations and timed mock exams.

Every exam can be taken in study mode (answer and explanation after each question) or timed test mode (scored at the end, like the real exam). A free account includes a limited number of exams per day; Premium unlocks unlimited exams and every study mode. The site is in English and serves students across Ethiopia.

## Exam categories

${categories}
${departments ? `\n## Exit exam departments\n\n${departments}\n` : ""}
## Study tools

- [All exams](${SITE_URL}/exams): Exit exam departments and NGAT.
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
