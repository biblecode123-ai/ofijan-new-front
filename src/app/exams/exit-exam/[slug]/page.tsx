import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DepartmentExamsPage from "@apps/exams/pages/DepartmentExamsPage";
import ExitExamDepartmentSection from "@/components/SEO/ExitExamDepartmentSection";
import { findBySlug } from "@shared/lib/exitExamDepartments";
import { getDepartmentExamsServer, getExitExamIndex } from "@shared/lib/exitExamServer";
import { peekBlueprintDirectory } from "@shared/lib/blueprintServer";
import { buildPageMetadata } from "@shared/lib/seo";

type Params = { params: Promise<{ slug: string }> };

/**
 * Compact redundant or long department labels for the search title only.
 * The visible H1 and department name remain unchanged on the page.
 */
function departmentSeoTitle(name: string): string {
  const compactName = name
    .replace(/\\s*\\/\\s*Business Management$/i, "")
    .replace(/^Life Long Learning/i, "Lifelong Learning")
    .replace(/\\s*\\/\\s*/g, " & ")
    .replace(/\\s+and\\s+/gi, " & ")
    .replace(/\\s+/g, " ")
    .trim();
  const withExam = `${compactName} Exit Exam`;
  if (withExam.length <= 51) return withExam;
  if (compactName.length <= 51) return compactName;
  const candidate = compactName.slice(0, 50);
  const lastSpace = candidate.lastIndexOf(" ");
  return `${(lastSpace > 30 ? candidate.slice(0, lastSpace) : candidate).trim()}…`;
}

/** Department exam lists change when encoders publish; refresh hourly. */
export const revalidate = 3600;

async function resolve(slug: string) {
  const index = await getExitExamIndex();
  // An empty index means the backend was unreachable: fail this render
  // instead of caching a "not found" page for every department.
  if (index.length === 0) throw new Error("Exit exam departments are unavailable");
  const department = findBySlug(index, slug);
  return department ? { department, index } : null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const found = await resolve(slug);
  if (!found) notFound();

  const { department } = found;
  // The index already contains the published exam count. Avoid an additional
  // department API request during metadata generation; the page body fetches
  // the actual exam list once below.
  const count = department.examsCount;
  return buildPageMetadata({
    // Keep the department name and core search intent; remove the redundant
    // "Questions and Answers" phrase so most department titles fit SERP limits.
    title: departmentSeoTitle(department.name),
    description:
      count > 0
        ? `Practise ${count} ${department.name} exit exam questions with answers and explanations on Ofijan.`
        : `${department.name} exit exam preparation, practice questions and answers for Ethiopian university students.`,
    path: department.path,
    keywords: [
      `${department.name} exit exam`,
      `${department.name} exit exam questions and answers`,
      `${department.name} exit exam pdf`,
      `${department.name} model exit exam`,
      `${department.name} exit exam past papers`,
    ],
    noIndex: count === 0,
  });
}

export default async function Page({ params }: Params) {
  const { slug } = await params;
  const found = await resolve(slug);
  if (!found) notFound();

  const { department, index } = found;
  const exams = await getDepartmentExamsServer(String(department.id));
  const related = index.filter((d) => d.field === department.field && d.id !== department.id);
  // Non-blocking: links to the department's blueprint only once the blueprint
  // list is known to include it; otherwise the page links to the directory.
  const hasBlueprint = (peekBlueprintDirectory() ?? []).some((d) => String(d.id) === String(department.id));

  return (
    <>
      <DepartmentExamsPage
        id={String(department.id)}
        heading={`${department.name} Exit Exam`}
        departmentName={department.name}
        initialExams={exams.length > 0 ? exams : undefined}
      />
      <ExitExamDepartmentSection department={department} exams={exams} related={related} hasBlueprint={hasBlueprint} />
    </>
  );
}
