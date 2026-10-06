'use client';

import {
  Globe,
  Facebook,
  Send,
  Music2,
  Instagram,
  Youtube,
  Linkedin,
} from 'lucide-react';
import type { SocialMedia } from '../lib/universityTypes';

interface SocialMediaSectionProps {
  socialMedia?: SocialMedia;
}

const socialLinks = [
  { key: 'website', label: 'Website', icon: Globe, color: 'bg-gray-100 text-gray-700 hover:bg-gray-200' },
  { key: 'facebook', label: 'Facebook', icon: Facebook, color: 'bg-blue-50 text-blue-600 hover:bg-blue-100' },
  { key: 'telegram', label: 'Telegram', icon: Send, color: 'bg-sky-50 text-sky-600 hover:bg-sky-100' },
  { key: 'tiktok', label: 'TikTok', icon: Music2, color: 'bg-gray-900 text-white hover:bg-gray-800' },
  { key: 'instagram', label: 'Instagram', icon: Instagram, color: 'bg-pink-50 text-pink-600 hover:bg-pink-100' },
  { key: 'youtube', label: 'YouTube', icon: Youtube, color: 'bg-red-50 text-red-600 hover:bg-red-100' },
  { key: 'linkedin', label: 'LinkedIn', icon: Linkedin, color: 'bg-blue-50 text-blue-700 hover:bg-blue-100' },
];

export default function SocialMediaSection({ socialMedia }: SocialMediaSectionProps) {
  if (!socialMedia) return null;

  const availableLinks = socialLinks.filter(
    (link) => socialMedia[link.key as keyof SocialMedia]
  );

  if (availableLinks.length === 0) return null;

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6">
      <h3 className="text-lg font-bold text-gray-900 mb-4">Connect</h3>
      <div className="flex flex-wrap gap-3">
        {availableLinks.map((link) => {
          const Icon = link.icon;
          const url = socialMedia[link.key as keyof SocialMedia] as string;
          return (
            <a
              key={link.key}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${link.color}`}
            >
              <Icon className="w-4 h-4" />
              {link.label}
            </a>
          );
        })}
      </div>
    </div>
  );
}
