import type { MetadataRoute } from 'next';
import { BACKEND_URL } from '@shared/lib/config';
import { SITE_URL } from '@shared/lib/seo';
import { getHomepageDataServer } from '@shared/lib/serverApi';
import { getBlueprintDirectoryServer } from '@shared/lib/blueprintServer';
import { isFocusCategoryId, isGatDepartment } from '@shared/lib/examCategories';
import { EXIT_EXAM_CATEGORY_ID, buildExitExamDepartmentIndex } from '@shared/lib/exitExamDepartments';
import { getDepartmentExamsServer, getExamSampleServer, getPublicExamServer, isFreeServerExam } from '@shared/lib/exitExamServer';
import { departmentYearPath, groupExamsByExitYear, yearHubPath } from '@shared/lib/exitExamYears';
import { INSIGHTS_PATH, hasPublishableInsights } from '@shared/lib/exitExamInsights';
import { getExitExamInsightsServer } from '@shared/lib/exitExamInsightsServer';
import { isFocusExamCategory, isIndexableFocusExam } from '@shared/lib/seoExamVisibility';
import { getUniversityDirectoryServer } from '@apps/universities/lib/universityServer';
import { isIndexableProfile } from '@apps/universities/lib/universityDirectory';

export const revalidate = 3600; // Revalidate sitemap hourly

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = SITE_URL;

  // Only public, indexable pages. Login/registration, per-user pages
  // (history, performance, custom practice) and pages that redirect
  // (/exams/coc, /exams/grade-8, /exams/grade-6) are left out: listing them
  // wastes crawl budget and shows up as errors in Search Console. Ofijan is
  // now only for the exit exam and NGAT, so the other category pages (Grade
  // 12, job exam, freshman) are noindexed and left out too. Pages outside
  // that focus (scholarships, opportunities, thin university profile pages,
  // leaderboard, leagues), the hidden real-exam category and the sign-in-only tutorial are
  // left out as well; they stay reachable from the site's own links.
  const staticPaths = [
    { path: '', priority: 1.0, changeFrequency: 'daily' as const },
    { path: '/exams', priority: 0.9, changeFrequency: 'daily' as const },
    { path: '/exams/exit-exam', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/best-exam-preparation-platforms-ethiopia', priority: 0.7, changeFrequency: 'monthly' as const },
    { path: '/exams/gat', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/quiz', priority: 0.7, changeFrequency: 'weekly' as const },
    { path: '/guides', priority: 0.8, changeFrequency: 'weekly' as const },
    { path: '/guides/ethiopian-exit-exam-study-plan', priority: 0.75, changeFrequency: 'monthly' as const },
    { path: '/guides/how-to-use-exit-exam-blueprint', priority: 0.75, changeFrequency: 'monthly' as const },
    { path: '/guides/ethiopian-exit-exam-questions-and-answers-practice', priority: 0.75, changeFrequency: 'monthly' as const },
    { path: '/guides/ngat-gat-verbal-quantitative-analytical-preparation', priority: 0.75, changeFrequency: 'monthly' as const },
    { path: '/guides/ngat-verbal-reasoning-preparation', priority: 0.75, changeFrequency: 'monthly' as const },
    { path: '/guides/ngat-quantitative-reasoning-preparation', priority: 0.75, changeFrequency: 'monthly' as const },
    { path: '/guides/ngat-analytical-reasoning-preparation', priority: 0.75, changeFrequency: 'monthly' as const },
    { path: '/guides/how-to-practise-exit-exam-questions-with-answers', priority: 0.75, changeFrequency: 'monthly' as const },
    { path: '/guides/find-and-save-exit-exam-blueprint-pdf', priority: 0.75, changeFrequency: 'monthly' as const },
    { path: '/blueprint', priority: 0.8, changeFrequency: 'weekly' as const },
    // University directory hub and useful public/private collection pages.
    { path: '/student/universities', priority: 0.8, changeFrequency: 'weekly' as const },
    // /short-notes is intentionally omitted while the feature is hidden/incomplete.
  // The blog has been retired; no blog URLs are published in the sitemap.
    { path: '/study-plan', priority: 0.6, changeFrequency: 'weekly' as const },
    { path: '/pricing', priority: 0.7, changeFrequency: 'monthly' as const },
    { path: '/about', priority: 0.6, changeFrequency: 'monthly' as const },
    { path: '/contact', priority: 0.6, changeFrequency: 'monthly' as const },
    { path: '/terms', priority: 0.3, changeFrequency: 'yearly' as const },
    { path: '/privacy', priority: 0.3, changeFrequency: 'yearly' as const },
  ];

  const focusDepartmentIds = new Set<string>();
  // Exam pages to list, with their last change when the backend gives one.
  // Each is checked against its sample before listing: an exam page with no
  // public sample is noindex, and a sitemap should list only indexable pages.
  const examCandidates = new Map<string, string | null>();
  const addExamCandidate = (id: string, updatedAt: string | null) => {
    const known = examCandidates.get(id);
    if (!examCandidates.has(id) || (updatedAt && (!known || updatedAt > known))) examCandidates.set(id, updatedAt);
  };

  const sitemapEntries: MetadataRoute.Sitemap = staticPaths.map((item) => ({
    url: `${baseUrl}${item.path}`,
    changeFrequency: item.changeFrequency,
    priority: item.priority,
  }));

  // Include individual university profiles only when their real CMS content is
  // substantive enough: narrative sections, structured programmes/campuses,
  // or verified source records. Thin placeholder profiles stay out of search.
  try {
    const universities = await getUniversityDirectoryServer();
    if (universities.some((university) => university.type === 'public')) {
      sitemapEntries.push({ url: `${baseUrl}/student/universities/public`, changeFrequency: 'weekly', priority: 0.7 });
    }
    if (universities.some((university) => university.type === 'private')) {
      sitemapEntries.push({ url: `${baseUrl}/student/universities/private`, changeFrequency: 'weekly', priority: 0.7 });
    }
    for (const university of universities) {
      if (!isIndexableProfile(university)) continue;
      sitemapEntries.push({
        url: `${baseUrl}${university.path}`,
        ...(university.updatedAt ? { lastModified: new Date(university.updatedAt) } : {}),
        changeFrequency: 'monthly',
        priority: 0.55,
      });
    }
  } catch {
    // University entries are skipped while the directory API is unavailable.
  }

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
        // NGAT/GAT rows duplicate /exams/gat (which redirects them there), so
        // their numeric URLs never go into the sitemap.
        if (isGatDepartment(dept)) continue;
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
          // Premium and locked exams show no questions to guests, so their
          // pages are noindex; listing them would only waste crawl budget.
          if (exam.is_premium || (exam.audience && exam.audience !== 'public')) continue;
          addExamCandidate(
            String(exam.id),
            typeof exam.updated_at === 'string' && !Number.isNaN(Date.parse(exam.updated_at)) ? exam.updated_at : null,
          );
        }
        const lastPage = Number(examsData?.meta?.last_page ?? examsData?.last_page ?? 0);
        examPage++;
        hasMoreExams = lastPage > 0 ? examPage <= lastPage : exams.length > 0;
      } else {
        hasMoreExams = false;
      }
    }

    // Original practice data page, only once it has something to show.
    try {
      const insights = await getExitExamInsightsServer();
      if (hasPublishableInsights(insights)) {
        sitemapEntries.push({
          url: `${baseUrl}${INSIGHTS_PATH}`,
          ...(insights.generatedAt ? { lastModified: new Date(insights.generatedAt) } : {}),
          changeFrequency: 'weekly',
          priority: 0.8,
        });
      }
    } catch {
      // Skipped while the backend is unreachable.
    }

    // 2b. Free exit exam exams from each department's own list. /allexams
    // returns only a small subset, so most exam pages were never listed.
    try {
      const { departments } = await getHomepageDataServer();
      const withExams = buildExitExamDepartmentIndex(departments).filter((d) => d.examsCount > 0);
      const examYears = new Set<string>();
      for (let i = 0; i < withExams.length; i += 8) {
        const batch = withExams.slice(i, i + 8);
        const lists = await Promise.all(batch.map((d) => getDepartmentExamsServer(d.id)));
        lists.forEach((exams, j) => {
          // A department page changes when one of its exams does.
          const newest = exams.reduce<string | null>(
            (max, exam) => (exam.updatedAt && (!max || exam.updatedAt > max) ? exam.updatedAt : max),
            null,
          );
          const entry = newest ? sitemapEntries.find((e) => e.url === `${baseUrl}${batch[j].path}`) : undefined;
          if (entry && newest) entry.lastModified = new Date(newest);
          for (const exam of exams) {
            if (!isFreeServerExam(exam)) continue;
            if (!isIndexableFocusExam(
              { id: exam.id, category_id: exam.categoryId, department_id: exam.departmentId ?? batch[j].id },
              focusDepartmentIds,
            )) continue;
            addExamCandidate(exam.id, exam.updatedAt);
          }
          // One page per year the department has exams from
          // (/exams/exit-exam/{department}/2016), and the all-departments
          // page for that year (/exams/exit-exam/2016).
          for (const group of groupExamsByExitYear(exams)) {
            const yearNewest = group.exams.reduce<string | null>(
              (max, exam) => (exam.updatedAt && (!max || exam.updatedAt > max) ? exam.updatedAt : max),
              null,
            );
            sitemapEntries.push({
              url: `${baseUrl}${departmentYearPath(batch[j].path, group.year)}`,
              ...(yearNewest ? { lastModified: new Date(yearNewest) } : {}),
              changeFrequency: 'weekly',
              priority: 0.7,
            });
            examYears.add(group.year);
          }
        });
      }
      for (const year of [...examYears].sort((a, b) => Number(b) - Number(a))) {
        sitemapEntries.push({ url: `${baseUrl}${yearHubPath(year)}`, changeFrequency: 'weekly', priority: 0.8 });
      }
    } catch {
      // Department exam lists are skipped while the backend is unreachable.
    }

    // List an exam page only when it is indexable: the backend must not have
    // said "no public sample" (that page is noindex). An outage or an older
    // backend keeps the page listed, matching the page's own robots rule.
    try {
      const ids = [...examCandidates.keys()];
      for (let i = 0; i < ids.length; i += 8) {
        const batch = ids.slice(i, i + 8);
        const lookups = await Promise.all(batch.map((id) => getExamSampleServer(id)));
        // The exam page also marks pages noindex when the exam has an explicit
        // non-focus category, so mirror that here instead of relying on the
        // department category alone.
        const publicLookups = await Promise.all(batch.map((id) => getPublicExamServer(id)));
        lookups.forEach((lookup, j) => {
          if (lookup.status === 'none') return;
          const publicLookup = publicLookups[j];
          if (publicLookup?.status === 'ok') {
            const categoryId = publicLookup.exam.categoryId;
            const hasExplicitCategory = Boolean(categoryId && categoryId !== '0');
            const inFocus = hasExplicitCategory
              ? isFocusExamCategory(categoryId as string)
              : publicLookup.exam.departmentId != null && focusDepartmentIds.has(String(publicLookup.exam.departmentId));
            if (!inFocus) return;
          }
          const updatedAt = examCandidates.get(batch[j]);
          sitemapEntries.push({
            url: `${baseUrl}/exam/${batch[j]}`,
            ...(updatedAt ? { lastModified: new Date(updatedAt) } : {}),
            changeFrequency: 'weekly',
            priority: 0.7,
          });
        });
      }
    } catch {
      // Exam pages are skipped if the sample checks fail unexpectedly.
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

  // Final safety gate: dynamic API data must never publish placeholder,
  // malformed, external, or non-canonical URLs to search engines.
  const validEntries = sitemapEntries.filter((entry) => {
    try {
      const url = new URL(entry.url);
      const base = new URL(baseUrl);
      if (url.origin !== base.origin || url.search || url.hash) return false;
      const decodedPath = decodeURIComponent(url.pathname);
      const segments = decodedPath.split('/').filter(Boolean);
      if (segments.some((segment) => ['undefined', 'null', 'nan'].includes(segment.trim().toLowerCase()))) {
        return false;
      }
      if (url.pathname.includes('//')) return false;
      if (entry.lastModified && Number.isNaN(new Date(entry.lastModified).getTime())) return false;
      return true;
    } catch {
      return false;
    }
  });

  // Avoid duplicate URLs if the API returns overlapping pages or duplicate records.
  return Array.from(new Map(validEntries.map((entry) => [entry.url, entry])).values());
}
