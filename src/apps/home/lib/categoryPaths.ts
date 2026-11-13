export function categoryNameToPath(categoryName: string): string {
  const slug = categoryName
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/exams?$/, "")
    .replace(/-$/, "");

  const routes: Record<string, string> = {
    "grade-6": "/grade-6",
    "grade-8": "/grade-8",
    "grade-12": "/grade-12",
    coc: "/coc",
    exit: "/exams/exit-exam",
    job: "/exams/job-exam",
    gat: "/gat",
  };

  return routes[slug] ?? `/${slug}`;
}

export function categoryToExamSlug(name: string, slug?: string): string {
  return (slug || name).toLowerCase().replace(/\s+/g, "-");
}
