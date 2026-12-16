import type { Metadata } from "next";
import { cache } from "react";
import DepartmentExamsPage from "@apps/exams/pages/DepartmentExamsPage";
import DepartmentSeoSection from "@/components/SEO/DepartmentSeoSection";
import { getHomepageDataServer } from "@shared/lib/serverApi";
import { getDepartmentSeo } from "@shared/lib/departmentSeo";
import { EXAM_CATEGORY_NAMES } from "@shared/lib/examCategories";
import { buildPageMetadata } from "@shared/lib/seo";

type Params = { params: Promise<{ id: string }> };

/** Department + its exams from the cached homepage data (no extra backend calls). */
const getDepartment = cache(async (id: string) => {
  try {
    const data = await getHomepageDataServer();
    const department = data.departments.find((d) => String(d.id) === String(id));
    if (!department) return null;
    const catId = Number(department.exam_category_id ?? department.category_id);
    const categoryName = EXAM_CATEGORY_NAMES[catId] ?? null;
    const exams = data.exams.filter((e) => String(e.department_id ?? "") === String(id));
    return { department, categoryName, exams };
  } catch {
    return null;
  }
});

export async function generateMetadata({ params }: Params): Promise<Metadata> {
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
  const label = categoryName ? `${department.name} ${categoryName}` : department.name;
  const curated = getDepartmentSeo(department.name);
  return buildPageMetadata({
    title: `${label} Questions and Answers`,
    description:
      curated === undefined || curated.title === "Ethiopian University Exit Exam Preparation | Ofijan"
        ? `Practise ${label} questions for ${department.name} on Ofijan: past and model exams with answers, explanations and timed mock tests.`
        : curated.description,
    path,
    keywords: curated.keywords,
  });
}

export default async function Page({ params }: Params) {
  const { id } = await params;
  const found = await getDepartment(id);
  return (
    <>
      <DepartmentExamsPage id={id} />
      {found && (
        <DepartmentSeoSection
          department={found.department}
          categoryName={found.categoryName}
          exams={found.exams}
        />
      )}
    </>
  );
}
