'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  GraduationCap,
  LayoutDashboard,
  BookOpen,
  Trophy,
  Brain,
  User,
  CreditCard,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useState } from 'react';
import { cn } from '@shared/components/ui/utils';

const navItems = [
  { label: 'Home', path: '/', icon: LayoutDashboard },
  { label: 'Study Plan', path: '/student/study-plan', icon: BookOpen },
  { label: 'Exams', path: '/student/exam', icon: Brain },
  { label: 'Universities', path: '/student/universities', icon: GraduationCap },
  { label: 'AI Tutor', path: '/ai-tutor', icon: Brain },
  { label: 'Leaderboard', path: '/student/leaderboard', icon: Trophy },
  { label: 'Subscription', path: '/student/premium', icon: CreditCard },
  { label: 'Profile', path: '/student/profile', icon: User },
];

export default function UniversitySidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        'hidden lg:flex flex-col h-[calc(100vh-4rem)] sticky top-16 bg-white border-r border-gray-200 transition-all duration-300 z-40',
        collapsed ? 'w-[68px]' : 'w-[240px]'
      )}
    >
      <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = pathname === item.path || pathname.startsWith(item.path + '/');
          const Icon = item.icon;
          return (
            <Link
              key={item.path}
              href={item.path}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group',
                isActive
                  ? 'bg-gradient-to-r from-[#594fb6] to-[#7c6fd4] text-white shadow-md shadow-[#594fb6]/20'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              )}
              title={collapsed ? item.label : undefined}
            >
              <Icon
                className={cn(
                  'w-5 h-5 flex-shrink-0',
                  isActive ? 'text-white' : 'text-gray-400 group-hover:text-gray-600'
                )}
              />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="p-2 border-t border-gray-200">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-all duration-200"
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <>
              <ChevronLeft className="w-4 h-4" />
              <span>Collapse</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
