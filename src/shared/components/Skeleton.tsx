import React from 'react';
import { cn } from '@shared/components/ui/utils';

interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className }) => {
  return (
    <div className={cn('animate-pulse bg-gray-200/20 rounded', className)} />
  );
};

export const StatsSkeleton = () => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
    {[...Array(4)].map((_, i) => (
      <div key={i} className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm h-32">
        <div className="flex items-start justify-between mb-4">
          <Skeleton className="w-12 h-12 rounded-2xl" />
        </div>
        <Skeleton className="w-24 h-4 mb-2" />
        <Skeleton className="w-16 h-8" />
      </div>
    ))}
  </div>
);

export const ChartSkeleton = () => (
  <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm h-[400px]">
    <div className="flex items-center justify-between mb-8">
      <div>
        <Skeleton className="w-48 h-6 mb-2" />
        <Skeleton className="w-64 h-4" />
      </div>
    </div>
    <Skeleton className="w-full h-[280px]" />
  </div>
);

export const ListSkeleton = ({ count = 3 }: { count?: number }) => (
  <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
    <div className="p-6 border-b border-slate-50">
      <Skeleton className="w-32 h-6" />
    </div>
    <div className="divide-y divide-slate-50">
      {[...Array(count)].map((_, i) => (
        <div key={i} className="p-6 flex items-center gap-4">
          <Skeleton className="w-12 h-12 rounded-2xl flex-shrink-0" />
          <div className="flex-1">
            <Skeleton className="w-1/2 h-5 mb-2" />
            <Skeleton className="w-1/3 h-4" />
          </div>
          <Skeleton className="w-16 h-8 flex-shrink-0" />
        </div>
      ))}
    </div>
  </div>
);
