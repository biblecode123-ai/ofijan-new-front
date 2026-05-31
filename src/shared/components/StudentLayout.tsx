"use client";

import { ReactNode, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Footer from '@shared/components/Footer';
import { useAuth } from '@shared/contexts/AuthContext';
import {
  LayoutDashboard,
  BookOpen,
  Trophy,
  User,
  LogOut,
  Menu,
  X,
  FileText,
  Building2,
  Home,
  Crown
} from 'lucide-react';

interface StudentLayoutProps {
  children: ReactNode;
}

const studentNavItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/student/premium/dashboard' },
  { icon: Trophy, label: 'Leaderboard', path: '/student/leaderboard' },
  { icon: FileText, label: 'Study Material', path: '/study-materials' },
  { icon: BookOpen, label: 'Exams', path: '/student/exam' },
  { icon: User, label: 'Profile', path: '/student/profile' },
];

const publicNavItems = [
  { icon: Home, label: 'Home', path: '/' },
  { icon: Crown, label: 'Pricing', path: '/pricing' },
  { icon: Building2, label: 'About', path: '/about' },
  { icon: User, label: 'Profile', path: '/student/profile' },
];

export default function StudentLayout({ children }: StudentLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user } = useAuth();
  
  // Use student navigation only for premium students, otherwise use public navigation
  const isPremium = user?.is_premium || false;
  const navItems = isPremium ? studentNavItems : publicNavItems;

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Top Navbar */}
      <header className="bg-[#1E293B] text-white sticky top-0 z-50">
        <div className="px-4 lg:px-6">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-3 shrink-0">
              <div className="w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center">
                <img 
                  src="/ofijan-logo.svg" 
                  alt="Ofijan Logo" 
                  className="w-full h-full object-contain"
                />
              </div>
              <span className="text-lg font-bold text-white">Ofijan</span>
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden lg:flex items-center gap-1 overflow-x-auto">
              {navItems.map((item) => {
                const isActive = pathname === item.path;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition whitespace-nowrap ${
                      isActive
                        ? 'bg-[#594fb6] text-white'
                        : 'text-gray-300 hover:bg-[#334155] hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Desktop Logout */}
            <button
              onClick={handleLogout}
              className="hidden lg:flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-gray-300 hover:bg-red-600 hover:text-white transition"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>

            {/* Mobile hamburger */}
            <button
              className="lg:hidden p-2 hover:bg-[#334155] rounded-lg"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#475569]">
            <nav className="px-4 py-3 space-y-1">
              {navItems.map((item) => {
                const isActive = pathname === item.path;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                      isActive
                        ? 'bg-[#594fb6] text-white'
                        : 'text-gray-300 hover:bg-[#334155] hover:text-white'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-300 hover:bg-red-600 hover:text-white transition w-full"
              >
                <LogOut className="w-5 h-5" />
                <span>Logout</span>
              </button>
            </nav>
          </div>
        )}
      </header>

      {/* Page Content */}
      <main className="flex-1 p-4 lg:p-6">
        {children}
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
