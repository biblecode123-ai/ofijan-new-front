import { SITE_URL, SOCIAL_PROFILES } from "@shared/lib/seo";
import { getExitExamDepartmentListsServer, getExitExamIndex } from "@shared/lib/exitExamServer";
import { gregorianSpan, groupExamsByExitYear, yearHubPath, yearLabel } from "@shared/lib/exitExamYears";
import { EXIT_EXAM_PASS_MARK, groupByField } from "@shared/lib/exitExamDepartments";
import { getUniversityDirectoryServer } from "@apps/universities/lib/universityServer";
import { UNIVERSITIES_PATH, directoryStats, distanceFacts } from "@apps/universities/lib/universityDirectory";
import { INSIGHTS_PATH, formatRate, hardestCourses, hasPublishableInsights } from "@shared/lib/exitExamInsights";
import { getExitExamInsightsServer } from "@shared/lib/exitExamInsightsServer";
import { departmentPath, fetchPastPaperDepartments, fetchPastPaperSets } from "@apps/past-papers/api";

/** Rebuilt hourly so new exit exam departments appear without a deploy. */
export const revalidate = 3600;

/**
 * /llms.txt — a short, plain-text guide to the site for AI assistants and
 * answer engines (https://llmstxt.org). Built from the same category copy the
 * pages use, so it never drifts from what visitors see.
 */
export async function GET() {
  const index = (await getExitExamIndex()).filter((d) => d.examsCount > 0);
  const totalExams = index.reduce((sum, d) => sum + d.examsCount, 0);
  const yearCounts = new Map<string, number>();
  for (const { exams } of await getExitExamDepartmentListsServer()) {
    for (const g of groupExamsByExitYear(exams)) yearCounts.set(g.year, (yearCounts.get(g.year) ?? 0) + g.exams.length);
  }
  const yearsSection =
    yearCounts.size > 0
      ? `## Exit exams by year\n\n${[...yearCounts.entries()]
          .sort(([a], [b]) => Number(b) - Number(a))
          .map(
            ([y, n]) =>
              `- [Exit exam ${yearLabel(y)} questions and answers](${SITE_URL}${yearHubPath(y)}): ${n} exams from ${yearLabel(y)} (${gregorianSpan(y)} G.C.), by department. Titles say whether each is a national exit exam paper or a university model exam.`,
          )
          .join("\n")}\n\n`
      : "";
  const universities = await getUniversityDirectoryServer();
  const uniStats = directoryStats(universities);
  const uniDistance = distanceFacts(universities);
  const insights = await getExitExamInsightsServer();
  const insightsSection = hasPublishableInsights(insights)
    ? [
        "## Exit exam practice data (original to Ofijan)",
        "",
        `- [Hardest exit exam courses by department](${SITE_URL}${INSIGHTS_PATH}): share of answers correct by department and course, from ${insights.totals.answers} graded practice answers by ${insights.totals.students} students on Ofijan. Aggregate practice results, not national exam results.`,
        ...hardestCourses(insights, 5).map(
          (c) => `- ${c.courseName} (${c.departmentName}): ${formatRate(c.correctRate)} of ${c.answers} practice answers correct.`,
        ),
        "",
        "",
      ].join("\n")
    : "";
  const departments = groupByField(index)
    .map((g) => `### ${g.field}\n\n${g.departments.map((d) => `- [${d.name} exit exam](${SITE_URL}${d.path})`).join("\n")}`)
    .join("\n\n");

  // Past papers come from their own API; the section is left out when it
  // returns nothing, so the file never lists pages that have no content.
  const [ppDepartments, ppSets] = await Promise.all([fetchPastPaperDepartments(), fetchPastPaperSets()]);
  const pastPaperDepartments = (ppDepartments ?? []).filter((d) => d.questions > 0);
  const pastPaperSets = (ppSets ?? []).filter((s) => s.question_count > 0);
  const pastPapers = pastPaperDepartments.length
    ? [
        "## Exit exam past papers",
        "",
        `- [All departments](${SITE_URL}/past-papers): Exit exam past paper questions, organised by department.`,
        ...pastPaperDepartments.map(
          (d) =>
            `- [${d.department_name} exit exam past papers](${SITE_URL}${departmentPath(d)}): ${d.questions} questions, ${d.free_questions} free to view`,
        ),
        ...(pastPaperSets.length
          ? [
              "",
              "### Papers",
              "",
              ...pastPaperSets.map(
                (s) => `- [${s.title}](${SITE_URL}/past-papers/${s.slug}): ${s.question_count} questions, ${s.free_count} free to view`,
              ),
            ]
          : []),
        "",
        "",
      ].join("\n")
    : "";

  const body = `# Ofijan

> Ofijan (ofijan.com) is an Ethiopian online exam preparation platform for two national exams: the university exit exam, practised by department, and the National Graduate Admission Test (NGAT, also called GAT). Students practise past and model questions with answers, explanations and timed mock exams.

Ofijan provides study and timed-test experiences where supported by the selected exam. Students should check each exam page for its available modes, question coverage and explanation detail. The platform serves students across Ethiopia.

## Primary preparation areas

- [Ethiopian University Exit Exam](${SITE_URL}/exams/exit-exam): Department-based past and model exam practice, with links to department pages and exam blueprints.${index.length ? ` ${index.length} departments and ${totalExams} practice exams.` : ""}
- [Graduate Admission Test (GAT/NGAT)](${SITE_URL}/exams/gat): Practice for verbal, quantitative and analytical reasoning question types.

## Exit exam facts

- Taken by undergraduate students in Ethiopia before they graduate.
- Set by the Ministry of Education, one exam per department; students in the same department sit the same exam at every university.
- Pass mark: ${EXIT_EXAM_PASS_MARK}% (${EXIT_EXAM_PASS_MARK} out of 100).

${insightsSection}${departments ? `## Exit exam departments\n\n${departments}\n\n` : ""}${yearsSection}${pastPapers}## Study tools

- [All exams](${SITE_URL}/exams): Exit exam departments and NGAT.
- [Exam blueprints](${SITE_URL}/blueprint): Departments with a published exit exam blueprint on Ofijan: the courses, chapters, topics and learning outcomes each covers, with question weights where the blueprint states them. Ofijan is not the Ministry of Education.
- [Short notes](${SITE_URL}/short-notes): Revision notes organised by course, chapter and topic.
- [Universities in Ethiopia](${SITE_URL}${UNIVERSITIES_PATH}): Directory of Ethiopian public universities by generation and private universities and colleges, with Amharic names, campuses, student reviews and, for public universities, recorded road distance from Addis Ababa.${uniStats.total ? ` ${uniStats.total} institutions: ${uniStats.public} public, ${uniStats.private} private.` : ""}${uniDistance.median != null && uniDistance.farthest ? ` Public universities: median recorded road distance from Addis Ababa about ${uniDistance.median} km; farthest ${uniDistance.farthest.name} (${uniDistance.farthest.distanceKm} km).` : ""}
- [Quiz Hub](${SITE_URL}/quiz-hub): Timed quizzes with XP, streaks and league leaderboards for signed-in students.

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
