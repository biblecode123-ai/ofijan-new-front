import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ofijan.com';

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/student/',
          '/admin/',
          '/auth/',
          '/attempts/',
          '/quizzes/history',
          '/quizzes/performance',
          '/practice/custom',
          '/onboarding/',
          '/verify-email',
          '/reset-password',
          '/delete_my_data',
          '/login',
          '/register',
          '/forgot-password',
          '/templates',
          '/real-exam',
          '/tutorial-package',
          '/study-plan',
          '/search',
        ],
      },
      {
        userAgent: ['OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User'],
        allow: '/',
        disallow: [
          '/api/',
          '/student/',
          '/admin/',
          '/auth/',
          '/attempts/',
          '/quizzes/history',
          '/quizzes/performance',
          '/practice/custom',
          '/onboarding/',
          '/verify-email',
          '/reset-password',
          '/delete_my_data',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
