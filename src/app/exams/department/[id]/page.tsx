import type { Metadata } from "next";
import { cache } from "react";
import { permanentRedirect } from "next/navigation";
import { getBlueprintDirectoryServer } from "@shared/lib/blueprintServer";
import DepartmentExamsPage from "@apps/exams/pages/DepartmentExamsPage";
import JsonLd from "@/components/SEO/JsonLd";
import DepartmentSeoSection from "@/components/SEO/DepartmentSeoSection";
import SponsorSlot from "@shared/components/ads/SponsorSlot";
import { getHomepageDataServer } from "@shared/lib/serverApi";
import { defaultSeoData, getDepartmentSeo } from "@shared/lib/departmentSeo";
import { EXAM_CATEGORY_NAMES, isFocusCategoryId } from "@shared/lib/examCategories";
import { breadcrumbJsonLd, buildPageMetadata } from "@shared/lib/seo";
import { EXIT_EXAM_CATEGORY_ID, buildExitExamDepartmentIndex, findById } from "@shared/lib/exitExamDepartments";
import { getDepartmentExamsServer } from "@shared/lib/exitExamServer";
import type { HomeExam } from "@apps/home/lib/homeTypes";

type Params = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Department + its exams from the cached homepage data (no extra backend calls). */
const getDepartment = cache(async (id: string) => {
  try {
    const data = await getHomepageDataServer();
    const department = data.departments.find((d) => String(d.id) === String(id));
    if (!department) return null;
    const catId = Number(department.exam_category_id ?? department.category_id);
    const categoryName = EXAM_CATEGORY_NAMES[catId] ?? null;
    // Exit exam departments now live at /exams/exit-exam/{slug}.
    const exitExamPath =
      catId === EXIT_EXAM_CATEGORY_ID ? findById(buildExitExamDepartmentIndex(data.departments), id)?.path ?? null : null;
    // The homepage bundle only carries the first page of exams, so most
    // departments had none; fetch this department's own list on the server.
    const serverExams = await getDepartmentExamsServer(String(id));
    const exams: HomeExam[] =
      serverExams.length > 0
        ? serverExams.map((e) => ({
            id: e.id,
            exam_title: e.title,
            category: categoryName ?? "",
            totalQuestions: e.questions ?? undefined,
          }))
        : data.exams.filter((e) => String(e.department_id ?? "") === String(id));
    return { department, categoryName, exams, exitExamPath };
  } catch {
    return null;
  }
});

function withQuery(path: string, query: Record<string, string | string[] | undefined>): string {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    for (const v of Array.isArray(value) ? value : value == null ? [] : [value]) qs.append(key, v);
  }
  const str = qs.toString();
  return str ? `${path}?${str}` : path;
}

export async function generateMetadata({ params, searchParams }: Params): Promise<Metadata> {
  const { id } = await params;
  const found = await getDepartment(id);
  const path = `/exams/department/${id}`;

  if (!found) {
    return buildPageMetadata({
      title: "Department Exams",
      description: "Practise past and model exam questions for your department on Ofijan, with answers and timed mock tests.",
      path,
      noIndex: true,
    });
  }

  const { department, categoryName } = found;
  // Redirect here too: metadata resolves before the page shell for crawlers
  // that need it in <head>, so they get a real 308 instead of a meta refresh.
  if (found.exitExamPath) permanentRedirect(withQuery(found.exitExamPath, await searchParams));
  const label = categoryName ? `${department.name} ${categoryName}` : department.name;
  const curated = getDepartmentSeo(department.name);
  return buildPageMetadata({
    title: `${label} Questions and Answers`,
    description:
      curated === defaultSeoData
        ? `Practise ${label} questions for ${department.name} on Ofijan: past and model exams with answers, explanations and timed mock tests.`
        : curated.description,
    path,
    keywords: curated.keywords,
    // Legacy numeric department URLs remain usable, but only Exit Exam and
    // NGAT department pages belong in Ofijan's public search index.
    noIndex: !isFocusCategoryId(department.exam_category_id ?? department.category_id),
  });
}

export default async function Page({ params, searchParams }: Params) {
  const { id } = await params;
  const found = await getDepartment(id);
  if (found?.exitExamPath) permanentRedirect(withQuery(found.exitExamPath, await searchParams));
  // Link the blueprint only when one is published; a failed lookup just drops the link.
  const hasBlueprint = await getBlueprintDirectoryServer()
    .then((list) => list.some((d) => String(d.id) === String(id)))
    .catch(() => false);
  return (
    <>
      {found && (
        <JsonLd
          data={breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Exams", path: "/exams" },
            {
              name: `${found.department.name} ${found.categoryName ?? "Exams"}`,
              path: `/exams/department/${id}`,
            },
          ])}
        />
      )}
      <DepartmentExamsPage
        id={id}
        {...(found
          ? {
              heading: `${[found.department.name, found.categoryName].filter(Boolean).join(" ")} Questions and Answers`,
              departmentName: found.department.name,
            }
          : {})}
      />
      <SponsorSlot placement="department_banner" departmentId={id} className="py-6" />
      {found && (
        <DepartmentSeoSection
          department={found.department}
          categoryName={found.categoryName}
          exams={found.exams}
          hasBlueprint={hasBlueprint}
        />
      )}
    </>
  );
}
