import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DepartmentExamsPage from "@apps/exams/pages/DepartmentExamsPage";
import ExitExamDepartmentSection from "@/components/SEO/ExitExamDepartmentSection";
import { findBySlug } from "@shared/lib/exitExamDepartments";
import { getDepartmentExamsServer, getExitExamIndex } from "@shared/lib/exitExamServer";
import { buildPageMetadata } from "@shared/lib/seo";

type Params = { params: Promise<{ slug: string }> };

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
  const exams = await getDepartmentExamsServer(String(department.id));
  const count = exams.length || department.examsCount;
  return buildPageMetadata({
    title: `${department.name} Exit Exam Questions and Answers`,
    description:
      count > 0
        ? `Practise ${count} ${department.name} exit exam past papers and model exams with answers and explanations. Free questions, timed mock tests and the official blueprint for Ethiopian university students.`
        : `${department.name} exit exam preparation for Ethiopian university students: the official blueprint, what the exam covers and practice questions with answers on Ofijan.`,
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

  return (
    <>
      <DepartmentExamsPage id={String(department.id)} heading={`${department.name} Exit Exam`} />
      <ExitExamDepartmentSection department={department} exams={exams} related={related} />
    </>
  );
}
