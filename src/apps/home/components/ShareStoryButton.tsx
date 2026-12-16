"use client";

import React from 'react';
import { MessageSquare } from 'lucide-react';

interface ShareStoryButtonProps {
  className?: string;
  variant?: 'primary' | 'outline';
  text?: string;
}

export default function ShareStoryButton({
  className = '',
  variant = 'primary',
  text = 'Share your experience',
}: ShareStoryButtonProps) {
  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('open-testimonial-popup', { detail: { view: 'form' } })
      );
    }
  };

  const baseStyle =
    variant === 'primary'
      ? 'bg-[#594fb6] text-white hover:bg-[#4a409d] shadow-sm'
      : 'border border-[#594fb6] text-[#594fb6] hover:bg-[#594fb6]/10';

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full font-semibold text-sm transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#594fb6] ${baseStyle} ${className}`}
    >
      <MessageSquare className="w-4 h-4" />
      <span>{text}</span>
    </button>
  );
}