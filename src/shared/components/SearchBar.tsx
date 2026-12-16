"use client";
import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';

interface SearchBarProps {
  placeholder?: string;
  className?: string;
  compact?: boolean;
}

export default function SearchBar({ placeholder = 'Search exams, departments, topics...', className = '', compact = false }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const router = useRouter();

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  }, [query, router]);

  return (
    <form onSubmit={handleSubmit} role="search" className={`w-full ${className}`}>
      <div className="relative">
        <Search className={`absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 ${compact ? 'w-4 h-4' : 'w-5 h-5'}`} aria-hidden="true" />
        <input
          type="search"
          name="q"
          aria-label="Search exams, departments and topics"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={placeholder}
          suppressHydrationWarning
          className={`w-full ${isFocused ? 'bg-white' : 'bg-transparent'} border border-gray-200 text-gray-900 placeholder-gray-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all ${
            compact
              ? 'pl-10 pr-4 py-2.5 rounded-xl text-sm'
              : 'pl-12 pr-5 py-4 rounded-2xl text-base'
          }`}
        />
      </div>
    </form>
  );
}
