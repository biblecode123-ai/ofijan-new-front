import type { MetadataRoute } from 'next';
import { BACKEND_URL } from '@shared/lib/config';

export const revalidate = 3600; // Revalidate sitemap hourly

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ofijan.com';
  const now = new Date();

  const staticPaths = [
    { path: '', priority: 1.0, changeFrequency: 'daily' as const },
    { path: '/exams', priority: 0.9, changeFrequency: 'daily' as const },
    { path: '/exams/exit-exam', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/exams/gat', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/exams/coc', priority: 0.8, changeFrequency: 'weekly' as const },
    { path: '/exams/grade-12', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/exams/grade-12-natural', priority: 0.8, changeFrequency: 'weekly' as const },
    { path: '/exams/grade-12-social', priority: 0.8, changeFrequency: 'weekly' as const },
    { path: '/exams/grade-8', priority: 0.8, changeFrequency: 'weekly' as const },
    { path: '/exams/grade-6', priority: 0.8, changeFrequency: 'weekly' as const },
    { path: '/exams/job-exam', priority: 0.8, changeFrequency: 'weekly' as const },
    { path: '/exams/freshman-exam', priority: 0.8, changeFrequency: 'weekly' as const },
    { path: '/blog', priority: 0.8, changeFrequency: 'daily' as const },
    { path: '/blueprint', priority: 0.8, changeFrequency: 'weekly' as const },
    { path: '/short-notes', priority: 0.7, changeFrequency: 'weekly' as const },
    { path: '/past-papers', priority: 0.9, changeFrequency: 'weekly' as const },
    { path: '/scholarships', priority: 0.7, changeFrequency: 'weekly' as const },
    { path: '/opportunities', priority: 0.7, changeFrequency: 'weekly' as const },
    { path: '/pricing', priority: 0.7, changeFrequency: 'monthly' as const },
    { path: '/about', priority: 0.6, changeFrequency: 'monthly' as const },
    { path: '/contact', priority: 0.6, changeFrequency: 'monthly' as const },
    { path: '/terms', priority: 0.4, changeFrequency: 'yearly' as const },
    { path: '/privacy', priority: 0.4, changeFrequency: 'yearly' as const },
    { path: '/login', priority: 0.5, changeFrequency: 'monthly' as const },
    { path: '/register', priority: 0.5, changeFrequency: 'monthly' as const },
    { path: '/forgot-password', priority: 0.3, changeFrequency: 'yearly' as const },
    { path: '/real-exam', priority: 0.7, changeFrequency: 'weekly' as const },
    { path: '/quizzes', priority: 0.7, changeFrequency: 'weekly' as const },
    { path: '/quizzes/history', priority: 0.6, changeFrequency: 'weekly' as const },
    { path: '/quizzes/performance', priority: 0.6, changeFrequency: 'weekly' as const },
    { path: '/practice/custom', priority: 0.6, changeFrequency: 'weekly' as const },
    { path: '/leaderboard', priority: 0.7, changeFrequency: 'daily' as const },
    { path: '/leagues', priority: 0.6, changeFrequency: 'weekly' as const },
    { path: '/search', priority: 0.6, changeFrequency: 'daily' as const },
    { path: '/study-plan', priority: 0.7, changeFrequency: 'weekly' as const },
    { path: '/tutorial', priority: 0.6, changeFrequency: 'monthly' as const },
    { path: '/tutorial-package', priority: 0.6, changeFrequency: 'monthly' as const },
    { path: '/templates', priority: 0.5, changeFrequency: 'monthly' as const },
    { path: '/delete_my_data', priority: 0.3, changeFrequency: 'yearly' as const },
  ];

  const sitemapEntries: MetadataRoute.Sitemap = staticPaths.map((item) => ({
    url: `${baseUrl}${item.path}`,
    lastModified: now,
    changeFrequency: item.changeFrequency,
    priority: item.priority,
  }));

  // Helper with 10-second timeout to safely fetch dynamic routes without slowing down build/SSR
  const safeFetch = async (url: string) => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        next: { revalidate: 3600 },
      });
      clearTimeout(timeoutId);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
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
            lastModified: now,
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
    while (hasMoreExams && examPage <= 10) { // Limit to 10 pages to prevent timeout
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
        examPage++;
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
    // 4. Exit-exam past papers: one page per department and per paper (SEO/GEO).
    const ppDepts = (await safeFetch(`${BACKEND_URL}/api/v1/past-papers/departments`))?.data;
    if (Array.isArray(ppDepts)) {
      for (const d of ppDepts) {
        sitemapEntries.push({ url: `${baseUrl}/past-papers/department/${d.department_id}-${d.department_slug}`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 });
      }
    }
    const ppSets = (await safeFetch(`${BACKEND_URL}/api/v1/past-papers`))?.data;
    if (Array.isArray(ppSets)) {
      for (const s of ppSets) {
        sitemapEntries.push({ url: `${baseUrl}/past-papers/${s.slug}`, lastModified: s.updated_at ? new Date(s.updated_at) : now, changeFrequency: 'monthly', priority: 0.8 });
      }
    }
  } catch {
    // If dynamic fetching encounters any failure, continue with static entries
  }

  return sitemapEntries;
}
