"use client";
import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';

interface SearchBarProps {
  placeholder?: string;
  className?: string;
  compact?: boolean;
  showSubmitButton?: boolean;
  mobilePlaceholder?: string;
}

export default function SearchBar({
  placeholder = 'Search exams, departments, topics...',
  className = '',
  compact = false,
  showSubmitButton = false,
  mobilePlaceholder,
}: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [isSmallScreen, setIsSmallScreen] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 639px)');
    const updateScreenSize = () => setIsSmallScreen(mediaQuery.matches);
    updateScreenSize();
    mediaQuery.addEventListener('change', updateScreenSize);
    return () => mediaQuery.removeEventListener('change', updateScreenSize);
  }, []);
  const router = useRouter();

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  }, [query, router]);

  return (
    <form onSubmit={handleSubmit} role="search" className={`w-full ${className}`}>
      <div className={showSubmitButton ? "relative flex w-full items-center gap-2" : "relative w-full"}>
        <Search className={`pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-gray-400 ${compact ? 'h-4 w-4' : 'h-5 w-5'}`} aria-hidden="true" />
        <input
          type="search"
          name="q"
          aria-label="Search exams, departments and topics"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={isSmallScreen && mobilePlaceholder ? mobilePlaceholder : placeholder}
          suppressHydrationWarning
          className={showSubmitButton
            ? `min-w-0 flex-1 border-0 bg-transparent py-3 pl-11 pr-2 text-[13px] text-gray-900 placeholder-gray-400 shadow-none focus:outline-none focus:ring-0 sm:pl-12 sm:pr-3 sm:text-base ${isFocused ? 'bg-white' : ''}`
            : `w-full ${isFocused ? 'bg-white' : 'bg-transparent'} border border-gray-200 text-gray-900 placeholder-gray-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all ${
                compact
                  ? 'pl-10 pr-4 py-2.5 rounded-xl text-sm'
                  : 'pl-12 pr-5 py-4 rounded-2xl text-base'
              }`}
        />
        {showSubmitButton && (
          <button
            type="submit"
            className="min-h-11 shrink-0 rounded-full bg-primary px-2.5 py-3 text-xs font-semibold text-white transition-colors hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:px-8 sm:text-sm"
          >
            Search
          </button>
        )}
      </div>
    </form>
  );
}
