import type { MetadataRoute } from 'next';
import { BACKEND_URL } from '@shared/lib/config';

export const revalidate = 3600; // Revalidate sitemap hourly

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ofijan.com';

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
    { path: '/scholarships', priority: 0.7, changeFrequency: 'weekly' as const },
    { path: '/opportunities', priority: 0.7, changeFrequency: 'weekly' as const },
    { path: '/pricing', priority: 0.7, changeFrequency: 'monthly' as const },
    { path: '/about', priority: 0.6, changeFrequency: 'monthly' as const },
    { path: '/contact', priority: 0.6, changeFrequency: 'monthly' as const },
    { path: '/terms', priority: 0.4, changeFrequency: 'yearly' as const },
    { path: '/privacy', priority: 0.4, changeFrequency: 'yearly' as const },
    { path: '/tutorial', priority: 0.6, changeFrequency: 'monthly' as const },
  ];

  const sitemapEntries: MetadataRoute.Sitemap = staticPaths.map((item) => ({
    url: `${baseUrl}${item.path}`,
    changeFrequency: item.changeFrequency,
    priority: item.priority,
  }));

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
          const entry: any = {
            url: `${baseUrl}/exams/department/${dept.id}`,
            changeFrequency: 'weekly',
            priority: 0.8,
          };
          if (dept.updated_at) entry.lastModified = new Date(dept.updated_at);
          sitemapEntries.push(entry);

          const blueprintEntry: any = {
            url: `${baseUrl}/blueprint/department/${dept.id}`,
            changeFrequency: 'weekly',
            priority: 0.7,
          };
          if (dept.updated_at) blueprintEntry.lastModified = new Date(dept.updated_at);
          sitemapEntries.push(blueprintEntry);
        }
      }
    }

    // 2. Fetch public exams (paginate to get all exams)
    let examPage = 1;
    let hasMoreExams = true;
    while (hasMoreExams && examPage <= 10) {
      const examsData = await safeFetch(`${BACKEND_URL}/api/v1/allexams?page=${examPage}`);
      const exams = examsData?.data || (Array.isArray(examsData) ? examsData : []);
      if (Array.isArray(exams) && exams.length > 0) {
        for (const exam of exams) {
          if (exam?.id) {
            const entry: any = {
              url: `${baseUrl}/exam/${exam.id}`,
              changeFrequency: 'weekly',
              priority: 0.7,
            };
            if (exam.updated_at) entry.lastModified = new Date(exam.updated_at);
            sitemapEntries.push(entry);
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
          const entry: any = {
            url: `${baseUrl}/blog/${identifier}`,
            changeFrequency: 'monthly',
            priority: 0.7,
          };
          if (post.updated_at) entry.lastModified = new Date(post.updated_at);
          sitemapEntries.push(entry);
        }
      }
    }
  } catch {
    // If dynamic fetching fails, continue with static entries
  }

  return sitemapEntries;
}
