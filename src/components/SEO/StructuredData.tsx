import React from 'react';

type StructuredDataProps = {
  data: Record<string, any>;
};

export default function StructuredData({ data }: StructuredDataProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export const getOrganizationSchema = (baseUrl: string) => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Ofijan',
  url: baseUrl,
  logo: `${baseUrl}/images/olml.png`,
  sameAs: [
    'https://www.facebook.com/ofijanedu',
    'https://twitter.com/ofijanedu',
    'https://www.linkedin.com/company/ofijan'
  ],
});

export const getEducationalOrganizationSchema = (baseUrl: string) => ({
  '@context': 'https://schema.org',
  '@type': 'EducationalOrganization',
  name: 'Ofijan',
  url: baseUrl,
  description: 'Providing quality educational resources for Ethiopian university students',
  logo: `${baseUrl}/images/olml.png`,
  sameAs: [
    'https://www.facebook.com/ofijanedu',
    'https://twitter.com/ofijanedu',
    'https://www.linkedin.com/company/ofijan'
  ]
});

export const getBreadcrumbSchema = (items: { name: string; item: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: item.item,
  })),
});

export const getWebPageSchema = (url: string, title: string, description: string) => ({
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: title,
  description,
  url,
  mainEntityOfPage: {
    '@type': 'WebPage',
    '@id': url,
  },
  publisher: {
    '@type': 'Organization',
    name: 'Ofijan',
    logo: {
      '@type': 'ImageObject',
      url: `${url}/images/olml.png`,
    },
  },
});

export const getCourseSchema = (name: string, description: string, provider: string) => ({
  '@context': 'https://schema.org',
  '@type': 'Course',
  name,
  description,
  provider: {
    '@type': 'Organization',
    name: provider,
  },
});

export const getFAQSchema = (faqs: { question: string; answer: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map(faq => ({
    '@type': 'Question',
    name: faq.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: faq.answer,
    },
  })),
});
