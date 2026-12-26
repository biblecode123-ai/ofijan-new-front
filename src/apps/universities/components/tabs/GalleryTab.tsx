'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ImageIcon, X } from 'lucide-react';
import type { University } from '../../lib/universityTypes';

interface GalleryTabProps {
  university: University;
}

export default function GalleryTab({ university }: GalleryTabProps) {
  const images = (university as any).gallery || [];
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  if (!images || images.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <ImageIcon className="w-8 h-8 text-gray-400" />
        </div>
        <h2 className="text-lg font-semibold text-gray-900 mb-2">No images available</h2>
        <p className="text-sm text-gray-500">
          The gallery for this university is empty.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">\n        <h2 className="sr-only">University gallery</h2>
        {images.map((image: string, i: number) => (
          <button
            key={i}
            onClick={() => setSelectedImage(image)}
            className="relative aspect-square rounded-xl overflow-hidden bg-gray-100 hover:ring-2 hover:ring-[#594fb6] transition-all group"
          >
            <Image
              src={image}
              alt={`${university.name} gallery ${i + 1}`}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
          </button>
        ))}
      </div>

      {/* Lightbox */}
      {selectedImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setSelectedImage(null)}
        >
          <button
            onClick={() => setSelectedImage(null)}
            className="absolute top-4 right-4 p-2 bg-white/20 hover:bg-white/30 rounded-full text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
          <div className="relative max-w-4xl max-h-[80vh] w-full aspect-video">
            <Image
              src={selectedImage}
              alt="Gallery preview"
              fill
              className="object-contain rounded-lg"
            />
          </div>
        </div>
      )}
    </>
  );
}
