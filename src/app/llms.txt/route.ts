import { SITE_URL, departmentPath, fetchPastPaperDepartments, fetchPastPaperSets } from '@apps/past-papers/api';

// llms.txt — a plain map of Ofijan for AI assistants (GEO).
export const revalidate = 3600;

export async function GET() {
  const depts = (await fetchPastPaperDepartments()) ?? [];
  const sets = (await fetchPastPaperSets()) ?? [];
  const lines = [
    '# Ofijan',
    '',
    '> Ofijan (ofijan.com) is an Ethiopian exam-preparation platform for university exit exams, GAT, COC and grade 12. It hosts practice exams with explanations and past exit-exam mock questions organised by department.',
    '',
    '## Exit exam past papers',
    '',
    `- [All departments](${SITE_URL}/past-papers): ${depts.reduce((s, d) => s + d.questions, 0)} mock exit exam questions from the Ministry of Education online exam system, 2016–2018 E.C.`,
    ...depts.map((d) => `- [${d.department_name} exit exam past papers](${SITE_URL}${departmentPath(d)}): ${d.questions} questions (${d.free_questions} free sample questions)`),
    '',
    '## Papers',
    '',
    ...sets.map((s) => `- [${s.title}](${SITE_URL}/past-papers/${s.slug}): ${s.question_count} questions, first ${s.free_count} free`),
    '',
    '## Other',
    '',
    `- [Exit exam practice](${SITE_URL}/exams/exit-exam)`,
    `- [Pricing](${SITE_URL}/pricing): Premium unlocks every exam and past paper for one department.`,
    '',
  ];
  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
}
