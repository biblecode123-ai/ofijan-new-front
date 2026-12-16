import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Ofijan Exams',
    short_name: 'Ofijan',
    description: 'Ethiopian Exit Exam and NGAT (GAT) practice questions and timed tests',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#594fb6',
    icons: [
      {
        src: '/images/olml.png',
        sizes: '794x794',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/ofijan-logo.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
