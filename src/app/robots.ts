import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ofijan.barakaagroplc.com';

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/student/messages', '/auth/'],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
