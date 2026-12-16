import type { MetadataRoute } from 'next';
import { BACKEND_URL } from '@shared/lib/config';
import { SITE_URL } from '@shared/lib/seo';

export const revalidate = 3600; // Revalidate sitemap hourly

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = SITE_URL;

  // Only public, indexable pages. Login/registration, per-user pages
  // (history, performance, custom practice) and pages that redirect
  // (/exams/coc, /exams/grade-8, /exams/grade-6) are left out: listing them
  // wastes crawl budget and shows up as errors in Search Console.
  const staticPaths = [
    { path: '', priority: 1.0, changeFrequency: 'daily' as const },
    { path: '/exams', priority: 0.9, changeFrequency: 'daily' as const },
    { path: '/exams/exit-exam', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/exams/gat', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/exams/grade-12', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/exams/grade-12-natural', priority: 0.8, changeFrequency: 'weekly' as const },
    { path: '/exams/grade-12-social', priority: 0.8, changeFrequency: 'weekly' as const },
    { path: '/exams/job-exam', priority: 0.8, changeFrequency: 'weekly' as const },
    { path: '/exams/freshman-exam', priority: 0.8, changeFrequency: 'weekly' as const },
    { path: '/real-exam', priority: 0.7, changeFrequency: 'weekly' as const },
    { path: '/blueprint', priority: 0.8, changeFrequency: 'weekly' as const },
    { path: '/short-notes', priority: 0.7, changeFrequency: 'weekly' as const },
    { path: '/quizzes', priority: 0.7, changeFrequency: 'weekly' as const },
    { path: '/blog', priority: 0.8, changeFrequency: 'daily' as const },
    { path: '/scholarships', priority: 0.7, changeFrequency: 'weekly' as const },
    { path: '/opportunities', priority: 0.7, changeFrequency: 'weekly' as const },
    { path: '/student/universities', priority: 0.6, changeFrequency: 'monthly' as const },
    { path: '/leaderboard', priority: 0.6, changeFrequency: 'daily' as const },
    { path: '/leagues', priority: 0.5, changeFrequency: 'weekly' as const },
    { path: '/study-plan', priority: 0.6, changeFrequency: 'weekly' as const },
    { path: '/tutorial', priority: 0.5, changeFrequency: 'monthly' as const },
    { path: '/pricing', priority: 0.7, changeFrequency: 'monthly' as const },
    { path: '/about', priority: 0.6, changeFrequency: 'monthly' as const },
    { path: '/contact', priority: 0.6, changeFrequency: 'monthly' as const },
    { path: '/terms', priority: 0.3, changeFrequency: 'yearly' as const },
    { path: '/privacy', priority: 0.3, changeFrequency: 'yearly' as const },
  ];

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
    // 1. Fetch departments
    const deptData = await safeFetch(`${BACKEND_URL}/api/dept-list`);
    const departments = Array.isArray(deptData) ? deptData : (deptData?.data || []);
    if (Array.isArray(departments)) {
      for (const dept of departments) {
        if (dept?.id) {
          sitemapEntries.push({
            url: `${baseUrl}/exams/department/${dept.id}`,
            changeFrequency: 'weekly',
            priority: 0.8,
          });
          sitemapEntries.push({
            url: `${baseUrl}/blueprint/department/${dept.id}`,
            lastModified: now,
            changeFrequency: 'weekly',
            priority: 0.7,
          });
        }
      }
    }

    // 2. Fetch public exams (paginate to get all exams)
    let examPage = 1;
    let hasMoreExams = true;
    while (hasMoreExams && examPage <= 100) { // Safety ceiling; follow API pagination metadata when available
      const examsData = await safeFetch(`${BACKEND_URL}/api/v1/allexams?page=${examPage}`);
      const exams = examsData?.data || (Array.isArray(examsData) ? examsData : []);
      if (Array.isArray(exams) && exams.length > 0) {
        for (const exam of exams) {
          if (exam?.id) {
            sitemapEntries.push({
              url: `${baseUrl}/exam/${exam.id}`,
              lastModified: exam.updated_at ? new Date(exam.updated_at) : now,
              changeFrequency: 'weekly',
              priority: 0.7,
            });
          }
        }
        const lastPage = Number(examsData?.meta?.last_page ?? examsData?.last_page ?? 0);
        examPage++;
        hasMoreExams = lastPage > 0 ? examPage <= lastPage : exams.length > 0;
      } else {
        hasMoreExams = false;
      }
    }

    // 3. Fetch blog posts
    const blogData = await safeFetch(`${BACKEND_URL}/api/posts`);
    const posts = blogData?.data?.data || blogData?.data || (Array.isArray(blogData) ? blogData : []);
    if (Array.isArray(posts)) {
      for (const post of posts) {
        const identifier = post?.slug || post?.id;
        if (identifier) {
          sitemapEntries.push({
            url: `${baseUrl}/blog/${identifier}`,
            lastModified: post.updated_at ? new Date(post.updated_at) : now,
            changeFrequency: 'monthly',
            priority: 0.7,
          });
        }
      }
    }
  } catch {
    // If dynamic fetching encounters any failure, continue with static entries
  }

  // Avoid duplicate URLs if the API returns overlapping pages or duplicate records.
  return Array.from(new Map(sitemapEntries.map((entry) => [entry.url, entry])).values());
}
