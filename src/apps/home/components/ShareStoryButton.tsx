"use client";

import React from 'react';
import Link from 'next/link';
import { MessageSquare } from 'lucide-react';
import { useAuth } from '@shared/contexts/AuthContext';
import { withReturnParam } from '@shared/lib/authRedirect';

interface ShareStoryButtonProps {
  className?: string;
  variant?: 'primary' | 'outline';
  text?: string;
}

/** Where students write a review when the popup can't open. */
const TESTIMONY_PATH = '/student/testimony';

/**
 * "Share your story": a real link to the testimony page, upgraded to open the
 * site's testimonial popup when it is mounted. The popup acknowledges the
 * event by calling preventDefault() on it; if nothing does (popup not loaded
 * yet, or failed to load), the link navigates as normal. Guests are sent to
 * sign in first, since /student/testimony is for signed-in students.
 */
export default function ShareStoryButton({
  className = '',
  variant = 'primary',
  text = 'Share your experience',
}: ShareStoryButtonProps) {
  const { isLoggedIn } = useAuth();
  const href = isLoggedIn ? TESTIMONY_PATH : withReturnParam('/login', TESTIMONY_PATH);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    // Let modified clicks (new tab, etc.) behave like a normal link.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const event = new CustomEvent('open-testimonial-popup', {
      detail: { view: 'form' },
      cancelable: true,
    });
    const handled = !window.dispatchEvent(event);
    if (handled) e.preventDefault();
  };

  const baseStyle =
    variant === 'primary'
      ? 'bg-[#594fb6] text-white hover:bg-[#4a409d] shadow-sm'
      : 'border border-[#594fb6] text-[#594fb6] hover:bg-[#594fb6]/10';

  return (
    <Link
      href={href}
      onClick={handleClick}
      prefetch={false}
      className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full font-semibold text-sm transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#594fb6] ${baseStyle} ${className}`}
    >
      <MessageSquare className="w-4 h-4" aria-hidden="true" />
      <span>{text}</span>
    </Link>
  );
}
