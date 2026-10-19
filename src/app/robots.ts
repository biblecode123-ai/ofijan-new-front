import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ofijan.com';

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/api/',
        '/student/',
        '/admin/',
        '/auth/',
        '/attempts/',
        '/quizzes/*/attempt/',
        '/practice/custom',
        '/onboarding/',
        '/verify-email',
        '/reset-password',
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
