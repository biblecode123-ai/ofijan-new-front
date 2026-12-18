import type { MetadataRoute } from 'next';
import { BACKEND_URL } from '@shared/lib/config';
import { SITE_URL } from '@shared/lib/seo';
import { getHomepageDataServer } from '@shared/lib/serverApi';
import { getBlueprintDirectoryServer } from '@shared/lib/blueprintServer';
import { isFocusCategoryId } from '@shared/lib/examCategories';
import { EXIT_EXAM_CATEGORY_ID, buildExitExamDepartmentIndex } from '@shared/lib/exitExamDepartments';
import { isIndexableFocusExam } from '@shared/lib/seoExamVisibility';
import { getPublicQuizzesServer } from '@shared/lib/quizServer';
import { groupQuizzes } from '@shared/lib/quizSchedule';

export const revalidate = 3600; // Revalidate sitemap hourly

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = SITE_URL;

  // Only public, indexable pages. Login/registration, per-user pages
  // (history, performance, custom practice) and pages that redirect
  // (/exams/coc, /exams/grade-8, /exams/grade-6) are left out: listing them
  // wastes crawl budget and shows up as errors in Search Console. Ofijan is
  // now only for the exit exam and NGAT, so the other category pages (Grade
  // 12, job exam, freshman) are noindexed and left out too. Pages outside
  // that focus (scholarships, opportunities, universities, leaderboard,
  // leagues), the hidden real-exam category and the sign-in-only tutorial are
  // left out as well; they stay reachable from the site's own links.
  const staticPaths = [
    { path: '', priority: 1.0, changeFrequency: 'daily' as const },
    { path: '/exams', priority: 0.9, changeFrequency: 'daily' as const },
    { path: '/exams/exit-exam', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/exams/gat', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/blueprint', priority: 0.8, changeFrequency: 'weekly' as const },
    { path: '/short-notes', priority: 0.7, changeFrequency: 'weekly' as const },
    { path: '/blog', priority: 0.8, changeFrequency: 'daily' as const },
    { path: '/study-plan', priority: 0.6, changeFrequency: 'weekly' as const },
    { path: '/pricing', priority: 0.7, changeFrequency: 'monthly' as const },
    { path: '/about', priority: 0.6, changeFrequency: 'monthly' as const },
    { path: '/contact', priority: 0.6, changeFrequency: 'monthly' as const },
    { path: '/terms', priority: 0.3, changeFrequency: 'yearly' as const },
    { path: '/privacy', priority: 0.3, changeFrequency: 'yearly' as const },
  ];

  const focusDepartmentIds = new Set<string>();

  const sitemapEntries: MetadataRoute.Sitemap = staticPaths.map((item) => ({
    url: `${baseUrl}${item.path}`,
    changeFrequency: item.changeFrequency,
    priority: item.priority,
  }));

  // Bounded timeout prevents an unavailable API from blocking sitemap generation.
  const safeFetch = async (url: string) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        next: { revalidate: 3600 },
      });
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    } finally {
      clearTimeout(timeoutId);
    }
  };

  try {
    // 1. Departments of the focus categories (exit exam and NGAT) from the
    // cached homepage data, which carries each department's category. Exit
    // exam departments are listed at their readable /exams/exit-exam/{slug}
    // URL; their old numeric URLs redirect there.
    try {
      const { departments } = await getHomepageDataServer();
      const exitIndex = buildExitExamDepartmentIndex(departments);
      for (const dept of exitIndex) {
        focusDepartmentIds.add(dept.id);
        if (dept.examsCount <= 0) continue;
        sitemapEntries.push({ url: `${baseUrl}${dept.path}`, changeFrequency: 'weekly', priority: 0.8 });
      }
      for (const dept of departments) {
        if (!dept?.id) continue;
        const cat = Number(dept.exam_category_id ?? dept.category_id);
        if (isFocusCategoryId(cat)) focusDepartmentIds.add(String(dept.id));
        if (cat === EXIT_EXAM_CATEGORY_ID || !isFocusCategoryId(cat) || !(dept.exams_count > 0)) continue;
        sitemapEntries.push({ url: `${baseUrl}/exams/department/${dept.id}`, changeFrequency: 'weekly', priority: 0.8 });
      }
    } catch {
      // Departments are skipped if the backend is unreachable.
    }

    // Department blueprint pages: only departments with a published (active,
    // non-empty) blueprint. Empty, missing and restricted pages are noindex and
    // left out; if the blueprint list can't be loaded, none are listed.
    try {
      for (const dept of await getBlueprintDirectoryServer()) {
        sitemapEntries.push({ url: `${baseUrl}/blueprint/department/${dept.id}`, changeFrequency: 'weekly', priority: 0.6 });
      }
    } catch {
      // Skipped while the backend is unreachable.
    }

    // 2. Fetch public exams (paginate to get all exams)
    let examPage = 1;
    let hasMoreExams = true;
    while (hasMoreExams && examPage <= 100) { // Safety ceiling; follow API pagination metadata when available
      const examsData = await safeFetch(`${BACKEND_URL}/api/v1/allexams?page=${examPage}`);
      const exams = examsData?.data || (Array.isArray(examsData) ? examsData : []);
      if (Array.isArray(exams) && exams.length > 0) {
        for (const exam of exams) {
          // Only include exams positively identified as Exit Exam or NGAT.
          // Unknown/missing categories are included only when their department
          // is present in the verified focus-department list above.
          if (!exam?.id || !isIndexableFocusExam(exam, focusDepartmentIds)) continue;
          sitemapEntries.push({
            url: `${baseUrl}/exam/${exam.id}`,
            ...(exam.updated_at ? { lastModified: new Date(exam.updated_at) } : {}),
            changeFrequency: 'weekly',
            priority: 0.7,
          });
        }
        const lastPage = Number(examsData?.meta?.last_page ?? examsData?.last_page ?? 0);
        examPage++;
        hasMoreExams = lastPage > 0 ? examPage <= lastPage : exams.length > 0;
      } else {
        hasMoreExams = false;
      }
    }

    // Timed quizzes are an Exit Exam/NGAT support feature. Include the hub
    // only while the public schedule has open or upcoming quizzes; its page
    // deliberately returns noindex when the schedule is empty or unavailable.
    try {
      const quizPage = await getPublicQuizzesServer();
      if (quizPage) {
        const quizGroups = groupQuizzes(quizPage.quizzes);
        if (quizGroups.open.length > 0 || quizGroups.upcoming.length > 0) {
          sitemapEntries.push({ url: `${baseUrl}/quizzes`, changeFrequency: 'daily', priority: 0.7 });
        }
      }
    } catch {
      // Do not list an empty or unavailable quiz schedule.
    }

    // 3. Fetch blog posts
    // Same endpoint the blog pages use (GET /v1/posts); the old unversioned
    // path is kept as a fallback.
    const blogData =
      (await safeFetch(`${BACKEND_URL}/api/v1/posts`)) ?? (await safeFetch(`${BACKEND_URL}/api/posts`));
    const posts = blogData?.data?.data || blogData?.data || (Array.isArray(blogData) ? blogData : []);
    if (Array.isArray(posts)) {
      for (const post of posts) {
        const identifier = post?.slug || post?.id;
        if (identifier) {
          sitemapEntries.push({
            url: `${baseUrl}/blog/${identifier}`,
            ...(post.updated_at ? { lastModified: new Date(post.updated_at) } : {}),
            changeFrequency: 'monthly',
            priority: 0.7,
          });
        }
      }
    }

    // 4. Exit exam past papers: one page per department and per paper. Both
    // lists are skipped quietly when the past-papers API is not available.
    // The /past-papers index is listed only when there are past papers, since
    // the page is hidden (404) until the backend serves them.
    const ppDeptsRaw = (await safeFetch(`${BACKEND_URL}/api/v1/past-papers/departments`))?.data;
    const ppDepts = Array.isArray(ppDeptsRaw)
      ? ppDeptsRaw.filter((d) => d?.department_id != null && focusDepartmentIds.has(String(d.department_id)))
      : [];
    if (ppDepts.some((d) => Number(d?.questions) > 0)) {
      sitemapEntries.push({ url: `${baseUrl}/past-papers`, changeFrequency: 'weekly', priority: 0.9 });
      for (const d of ppDepts) {
        if (d?.department_id == null || !d?.department_slug) continue;
        sitemapEntries.push({
          url: `${baseUrl}/past-papers/department/${d.department_id}-${d.department_slug}`,
          changeFrequency: 'weekly',
          priority: 0.8,
        });
      }
    }
    const ppSetsRaw = (await safeFetch(`${BACKEND_URL}/api/v1/past-papers`))?.data;
    const ppSets = Array.isArray(ppSetsRaw)
      ? ppSetsRaw.filter((set) => {
          const departmentId = set?.department_id ?? set?.department?.id;
          return departmentId != null && focusDepartmentIds.has(String(departmentId));
        })
      : [];
    if (ppSets.length > 0) {
      for (const set of ppSets) {
        if (!set?.slug) continue;
        sitemapEntries.push({
          url: `${baseUrl}/past-papers/${set.slug}`,
          ...(set.updated_at ? { lastModified: new Date(set.updated_at) } : {}),
          changeFrequency: 'monthly',
          priority: 0.8,
        });
      }
    }
  } catch {
    // If dynamic fetching encounters any failure, continue with static entries
  }

  // Avoid duplicate URLs if the API returns overlapping pages or duplicate records.
  return Array.from(new Map(sitemapEntries.map((entry) => [entry.url, entry])).values());
}
