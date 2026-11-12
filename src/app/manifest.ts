import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Ofijan Exams',
    short_name: 'Ofijan',
    description: 'Ofijan Exams — Your Exam Companion',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#594fb6',
    icons: [
      {
        src: '/ofijan-logo.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
