import { Metadata } from 'next';
import { getDepartmentSeo, generateMetaKeywords } from '@shared/lib/departmentSeo';

interface PageSEOProps {
  title?: string;
  description?: string;
  department?: string;
  canonical?: string;
  ogImage?: string;
  noIndex?: boolean;
}

export function generatePageMetadata({
  title,
  description,
  department,
  canonical,
  ogImage,
  noIndex = false,
}: PageSEOProps): Metadata {
  const seoData = getDepartmentSeo(department);
  const pageTitle = title || seoData.title;
  const pageDescription = description || seoData.description;
  const keywords = generateMetaKeywords(department);

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ofijan.com';
  const defaultOgImage = '/images/ofijan-share.png';

  return {
    title: pageTitle,
    description: pageDescription,
    keywords,
    authors: [{ name: 'Ofijan' }],
    creator: 'Ofijan',
    publisher: 'Ofijan',
    robots: {
      index: !noIndex,
      follow: !noIndex,
      googleBot: {
        index: !noIndex,
        follow: !noIndex,
        'max-image-preview': 'large',
        'max-video-preview': -1,
        'max-snippet': -1,
      },
    },
    openGraph: {
      type: 'website',
      title: pageTitle,
      description: pageDescription,
      url: canonical,
      siteName: 'Ofijan',
      images: [
        {
          url: ogImage || defaultOgImage,
          width: 1200,
          height: 630,
          alt: pageTitle,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: pageTitle,
      description: pageDescription,
      images: [ogImage || defaultOgImage],
    },
    alternates: {
      canonical: canonical,
    },
  };
}
