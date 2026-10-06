import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ofijan.barakaagroplc.com';

  const staticPaths = [
    '',
    '/about',
    '/terms',
    '/privacy',
    '/pricing',
    '/exams',
    '/exams/grade-12',
    '/exams/grade-8',
    '/exams/grade-6',
    '/exams/coc',
    '/exams/gat',
    '/exams/exit-exam',
    '/blog',
    '/opportunities',
    '/scholarships',
  ];

  const staticSitemap = staticPaths.map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: path === '' ? 1 : 0.8,
  }));

  // TODO: Fetch dynamic exams and blogs from backend API to append to the sitemap here.
  // Example: 
  // const dynamicExams = await fetch(API_URL).then(res => res.json());
  // const dynamicSitemap = dynamicExams.map(exam => ({ url: `${baseUrl}/exam/${exam.id}`, ... }));

  return [...staticSitemap];
}
