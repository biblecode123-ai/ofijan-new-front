"use client";

import Link from 'next/link';
import Image from 'next/image';
import { Trophy, Menu, X, LogOut, User as UserIcon, ChevronDown, AlertTriangle, LayoutDashboard, FileText, BookOpen } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { usePathname } from 'next/navigation';


interface NavbarProps {
  isLoggedIn?: boolean;
  userRole?: 'student' | 'admin' | 'encoder';
}

export default function Navbar({ isLoggedIn = false, userRole }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const { logout, user } = useAuth();
  const pathname = usePathname();

  const [imagesLoaded, setImagesLoaded] = useState(() => {
    if (typeof window !== "undefined") {
      return !!(window as any).__bannerImagesLoaded;
    }
    return false;
  });

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);

    const handleImagesLoaded = () => {
      setImagesLoaded(true);
    };
    window.addEventListener('banner-images-loaded', handleImagesLoaded);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('banner-images-loaded', handleImagesLoaded);
    };
  }, []);

  const isHomePage = pathname === '/';
  const isTransparent = isHomePage && !scrolled && imagesLoaded;

  // Determine navigation items based on user status
  const isPremium = user?.is_premium || false;
  const isStudent = userRole === 'student';

  const publicNavItems = [
    { label: 'Home', path: '/' },
    { label: 'Model Exams', path: '/exams' },
    { label: 'MOE Exit Exam', path: '/exit-exam' },
    { label: 'EUEE', path: '/euee' },
    { label: 'Blueprint', path: '/blueprint' },
    // { label: 'Blog', path: '/blog' },
    // { label: 'Scholarship', path: '/scholarships' },
  ];

  const premiumStudentNavItems = [
    { label: 'Dashboard', path: '/student/premium/dashboard' },
    { label: 'Leaderboard', path: '/student/leaderboard' },
    { label: 'Study Material', path: '/study-materials' },
    { label: 'Exams', path: '/student/exam' },
  ];

  const navItems = isLoggedIn && isStudent && isPremium ? premiumStudentNavItems : publicNavItems;

  
  
  return (
    <>
      {/* Main Navigation */}
      <nav className={`
        fixed top-0 left-0 right-0 z-50 transition-all duration-500 ease-out
        ${isTransparent
          ? 'bg-gradient-to-b from-black/60 to-transparent backdrop-blur-none shadow-none'
          : 'bg-[#594fb6]/90 backdrop-blur-lg shadow-[0_8px_32px_rgba(89,79,182,0.15)]'
        }
      `}>
        {/* Shimmer/Pulse indicator at bottom of navbar during load */}
        <div className={`absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-white/40 to-transparent transition-opacity duration-700 pointer-events-none ${
          !imagesLoaded && isHomePage ? 'opacity-100 animate-pulse' : 'opacity-0'
        }`} />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-3 group">
              <div className="relative">
                <div className="w-10 h-10 flex items-center justify-center transform transition-transform group-hover:scale-110 overflow-hidden rounded-xl">
                  <Image
                    src="/images/olmlnew.png"
                    alt="Ofijan Logo"
                    width={40}
                    height={40}
                    className="w-full h-full object-contain"
                    priority
                  />
                </div>
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full animate-pulse z-10"></div>
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent group-hover:from-white group-hover:to-white transition-all duration-300">Ofijan</span>
            </Link>

            <div className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const isActive = pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    className={`px-4 py-2 text-sm font-medium rounded-lg transition-all duration-300 ${
                      isActive 
                        ? 'text-white bg-white/15 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]' 
                        : 'text-gray-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}

              {!isLoggedIn ? (
                <div className="flex items-center gap-2 ml-2">
                  <Link
                    href="/login"
                    className="px-4 py-2 text-sm font-medium text-gray-300 hover:text-white transition-colors duration-300"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    className="px-5 py-2.5 bg-gradient-to-r from-primary to-primary-dark text-white rounded-xl font-bold hover:shadow-lg hover:shadow-primary/25 transition-all transform hover:scale-105 text-sm"
                  >
                    Sign Up
                  </Link>
                </div>
              ) : (
                <div className="flex items-center gap-3 ml-2">
                  <Link
                    href="/student/profile"
                    className={`px-4 py-2 text-sm font-medium rounded-lg transition-all duration-300 ${
                      pathname === '/student/profile'
                        ? 'text-white bg-white/15 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]'
                        : 'text-gray-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    Profile
                  </Link>
                  <button
                    onClick={() => setShowLogoutModal(true)}
                    className="px-4 py-2 text-sm font-medium text-gray-300 hover:text-red-400 rounded-lg hover:bg-white/10 transition-all duration-300"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>

            {/* Mobile menu button */}
            <button
              className="md:hidden p-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors duration-300"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/10 bg-black/95 backdrop-blur-xl">
            <div className="px-3 py-4 space-y-1">
              {navItems.map((item) => {
                const isActive = pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    className={`block px-4 py-3 font-medium rounded-xl transition-all duration-300 ${
                      isActive
                        ? 'text-white bg-white/15'
                        : 'text-gray-300 hover:text-white hover:bg-white/10'
                    }`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {item.label}
                  </Link>
                );
              })}

              <div className="pt-3 mt-3 border-t border-white/10">
                {!isLoggedIn ? (
                  <div className="grid grid-cols-2 gap-2">
                    <Link href="/login" className="py-2.5 text-center border border-white/20 rounded-xl text-gray-300 font-medium hover:bg-white/5 transition text-sm" onClick={() => setMobileMenuOpen(false)}>Login</Link>
                    <Link href="/register" className="py-2.5 text-center bg-primary rounded-xl font-bold text-white hover:bg-primary-dark transition text-sm" onClick={() => setMobileMenuOpen(false)}>Sign Up</Link>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Link href={`/${userRole}/profile`} className="block px-4 py-2.5 text-gray-300 hover:text-white hover:bg-white/10 rounded-xl transition" onClick={() => setMobileMenuOpen(false)}>Profile</Link>
                    <button onClick={() => { setMobileMenuOpen(false); setShowLogoutModal(true); }} className="w-full py-2.5 bg-white/5 rounded-xl text-red-400 font-medium hover:bg-white/10 transition text-sm">Logout</button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowLogoutModal(false)} />
          <div className="relative bg-gray-900 border border-white/10 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center mb-4">
                <AlertTriangle className="w-6 h-6 text-red-400" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Logout</h3>
              <p className="text-sm text-gray-400 mb-6">Are you sure you want to logout?</p>
              <div className="flex gap-3 w-full">
                <button
                  onClick={() => setShowLogoutModal(false)}
                  className="flex-1 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl font-medium transition text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    setShowLogoutModal(false);
                    logout();
                  }}
                  className="flex-1 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl font-bold transition text-sm"
                >
                  Logout
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}


