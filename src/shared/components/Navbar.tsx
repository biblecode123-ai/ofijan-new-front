"use client";

import Link from 'next/link';
import Image from 'next/image';
import { Menu, X, LogOut, User as UserIcon, ChevronDown, AlertTriangle, Trophy, BookOpenText, Home, Layout, GraduationCap, FileText, Video, List, Ruler, Calendar } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { usePathname } from 'next/navigation';


interface NavbarProps {
  isLoggedIn?: boolean;
  userRole?: 'student' | 'admin' | 'encoder';
}

export default function Navbar({ userRole }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showExamsMenu, setShowExamsMenu] = useState(false);
  const [mobileExamsOpen, setMobileExamsOpen] = useState(false);
  const { logout, user, isLoggedIn, isLoading } = useAuth();
  const pathname = usePathname();
  const userMenuRef = useRef<HTMLDivElement>(null);
  const examsMenuRef = useRef<HTMLDivElement>(null);

  const [imagesLoaded, setImagesLoaded] = useState(() => {
    if (typeof window !== "undefined") {
      return !!(window as any).__bannerImagesLoaded;
    }
    return false;
  });

  useEffect(() => {
    setMounted(true);
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);

    const handleImagesLoaded = () => {
      setImagesLoaded(true);
    };
    window.addEventListener('banner-images-loaded', handleImagesLoaded);

    // Close user menu when clicking outside
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
      if (examsMenuRef.current && !examsMenuRef.current.contains(event.target as Node)) {
        setShowExamsMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('banner-images-loaded', handleImagesLoaded);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const isHomePage = pathname === '/';
  const isTransparent = isHomePage && !scrolled && imagesLoaded;

  // Check if user is on profile, dashboard, or exam pages
  const isUserPage = pathname.includes('/student/profile') || 
                     pathname.includes('/student/dashboard') || 
                     pathname.includes('/student/exam') ||
                     pathname.includes('/student/universities');

  // Check if user is on login or register pages
  const isAuthPage = pathname === '/login' || pathname === '/register';

  // Determine navigation items based on user status
  const isPremium = user?.is_premium || false;
  const isStudent = userRole === 'student';

  // Static nav items — hardcoded to avoid an extra API round-trip on every page load.
  // The nine exam categories are grouped by context into a single dropdown.
  const examCategoryGroups = [
    {
      title: 'School & National',
      items: [
        { label: 'Grade 8', path: '/exams/grade-8' },
        { label: 'Grade 12-natural', path: '/exams/grade-12-natural' },
        { label: 'Grade 12-social', path: '/exams/grade-12-social' },
      ],
    },
    {
      title: 'University & Career',
      items: [
        { label: 'Exit Exam', path: '/exams/exit-exam' },
        { label: 'Freshman', path: '/exams/freshman-exam' },
        { label: 'COC', path: '/exams/coc' },
        { label: 'Job Exam', path: '/exams/job-exam' },
      ],
    },
    {
      title: 'Admission & Practice',
      items: [
        { label: 'GAT', path: '/exams/gat' },
        { label: 'Quiz', path: '/exams/quiz' },
      ],
    },
  ];

  const premiumStudentNavItems = [
    { label: 'Dashboard', path: '/student/premium/dashboard' },
    { label: 'Study Plan', path: '/student/study-plan' },
    { label: 'Universities', path: '/student/universities' },
    { label: 'Notes', path: '/short-notes' },
    { label: 'Blueprint', path: '/student/blueprint' },
    { label: 'Study Material', path: '/study-materials' },
    { label: 'Tutorials', path: '/tutor-marketplace' },
    { label: 'Exams', path: '/student/exam' },
  ];

  // Public quick links shown for logged-out / non-premium users.
  const publicNavItems = [
    { label: 'Study Plan', path: '/student/study-plan' },
    { label: 'Universities', path: '/student/universities' },
    { label: 'Notes', path: '/short-notes' },
    { label: 'Tutorials', path: '/tutor-marketplace' },
  ];

  const isPremiumStudent = isLoggedIn && isStudent && isPremium;
  const navItems = isPremiumStudent ? premiumStudentNavItems : [];
  const isExamsActive = pathname.startsWith('/exams');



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
        <div className={`absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-white/40 to-transparent transition-opacity duration-700 pointer-events-none ${!imagesLoaded && isHomePage ? 'opacity-100 animate-pulse' : 'opacity-0'
          }`} />

        <div className="w-full px-3 sm:px-4 md:px-6 lg:px-8 xl:px-12">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-3 group">
              <div className="relative">
                <div className="w-10 h-10 flex items-center justify-center transform transition-transform group-hover:scale-110 group-hover:rotate-3 overflow-hidden rounded-xl bg-gradient-to-br from-primary/20 to-primary-dark/20 backdrop-blur-sm">
                  <Image
                    src="/images/olmlnew.png"
                    alt="Ofijan Logo"
                    width={40}
                    height={40}
                    className="w-full h-full object-contain"
                    priority
                  />
                </div>
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full animate-pulse z-10 shadow-lg shadow-green-500/50"></div>
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-white via-white to-gray-300 bg-clip-text text-transparent group-hover:from-white group-hover:to-white transition-all duration-300">Ofijan</span>
            </Link>

            <div className="hidden md:flex items-center gap-1">
              {isPremiumStudent ? (
                navItems.map((item) => {
                  const isActive = pathname === item.path;
                  return (
                    <Link
                      key={item.path}
                      href={item.path}
                      className={`px-4 py-2 text-sm font-medium rounded-xl transition-all duration-300 relative group ${isActive
                          ? 'text-white'
                          : 'text-gray-300 hover:text-white hover:bg-white/10'
                        }`}
                    >
                      {item.label}
                      {isActive && (
                        <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-[70%] h-0.5 bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 rounded-full shadow-[0_0_8px_rgba(234,179,8,0.6),0_0_16px_rgba(234,179,8,0.4)] animate-pulse"></div>
                      )}
                    </Link>
                  );
                })
              ) : (
                <>
                  <Link
                    href="/"
                    className={`px-4 py-2 text-sm font-medium rounded-xl transition-all duration-300 relative group ${pathname === '/'
                        ? 'text-white'
                        : 'text-gray-300 hover:text-white hover:bg-white/10'
                      }`}
                  >
                    Home
                    {pathname === '/' && (
                      <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-[70%] h-0.5 bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 rounded-full shadow-[0_0_8px_rgba(234,179,8,0.6),0_0_16px_rgba(234,179,8,0.4)] animate-pulse"></div>
                    )}
                  </Link>

                  <Link
                    href="/student/exam"
                    className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl transition-all duration-300 relative group ${pathname.startsWith('/student/exam')
                      ? 'text-white'
                      : 'text-gray-300 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    Quiz Engine
                    {pathname.startsWith('/student/exam') && (
                      <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-[70%] h-0.5 bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 rounded-full shadow-[0_0_8px_rgba(234,179,8,0.6),0_0_16px_rgba(234,179,8,0.4)] animate-pulse"></div>
                    )}
                  </Link>

                  {/* Exam Categories dropdown */}
                  <div className="relative" ref={examsMenuRef}>
                    <button
                      onClick={() => setShowExamsMenu(!showExamsMenu)}
                      className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-xl transition-all duration-300 relative group ${isExamsActive || showExamsMenu
                          ? 'text-white'
                          : 'text-gray-300 hover:text-white hover:bg-white/10'
                        }`}
                      aria-expanded={showExamsMenu}
                      aria-haspopup="true"
                    >
                      Exams
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-300 ${showExamsMenu ? 'rotate-180' : ''}`} />
                      {isExamsActive && (
                        <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-[70%] h-0.5 bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 rounded-full shadow-[0_0_8px_rgba(234,179,8,0.6),0_0_16px_rgba(234,179,8,0.4)] animate-pulse"></div>
                      )}
                    </button>

                    {showExamsMenu && (
                      <div className="absolute left-1/2 -translate-x-1/2 top-full mt-3 w-[21rem] bg-gray-900/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl p-5 z-50">
                        <div className="space-y-4">
                          {examCategoryGroups.map((group) => (
                            <div key={group.title}>
                              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1.5 px-2">{group.title}</p>
                              <div className="space-y-0.5">
                                {group.items.map((item) => {
                                  const isActive = pathname === item.path;
                                  return (
                                    <Link
                                      key={item.path}
                                      href={item.path}
                                      onClick={() => setShowExamsMenu(false)}
                                      className={`flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-all duration-200 ${isActive
                                          ? 'text-white bg-white/10'
                                          : 'text-gray-300 hover:text-white hover:bg-white/10'
                                        }`}
                                    >
                                      {item.label}
                                      {isActive && (
                                        <span className="w-1.5 h-1.5 rounded-full bg-gradient-to-r from-yellow-400 to-yellow-600 shadow-[0_0_8px_rgba(234,179,8,0.6)]"></span>
                                      )}
                                    </Link>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <Link
                    href="/blueprint"
                    className={`px-4 py-2 text-sm font-medium rounded-xl transition-all duration-300 relative group ${pathname === '/blueprint'
                        ? 'text-white'
                        : 'text-gray-300 hover:text-white hover:bg-white/10'
                      }`}
                  >
                    Blueprint
                    {pathname === '/blueprint' && (
                      <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-[70%] h-0.5 bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 rounded-full shadow-[0_0_8px_rgba(234,179,8,0.6),0_0_16px_rgba(234,179,8,0.4)] animate-pulse"></div>
                    )}
                  </Link>

                  {publicNavItems.map((item) => {
                    const isActive = pathname === item.path;
                    return (
                      <Link
                        key={item.path}
                        href={item.path}
                        className={`px-4 py-2 text-sm font-medium rounded-xl transition-all duration-300 relative group ${isActive
                            ? 'text-white'
                            : 'text-gray-300 hover:text-white hover:bg-white/10'
                          }`}
                      >
                        {item.label}
                        {isActive && (
                          <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-[70%] h-0.5 bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 rounded-full shadow-[0_0_8px_rgba(234,179,8,0.6),0_0_16px_rgba(234,179,8,0.4)] animate-pulse"></div>
                        )}
                      </Link>
                    );
                  })}
                </>
              )}

              {isLoading ? (
                <div className="flex items-center gap-2 ml-2">
                  <div className="w-16 h-8 bg-white/10 rounded-lg animate-pulse"></div>
                  <div className="w-20 h-8 bg-white/10 rounded-xl animate-pulse"></div>
                </div>
              ) : !isLoggedIn ? (
                <div className="flex items-center gap-2 ml-2">
                  <Link
                    href="/login"
                    className={`px-5 py-2 text-sm font-medium rounded-xl transition-all duration-300 relative ${pathname === '/login' ? 'text-white' : 'text-gray-300 hover:text-white hover:bg-white/10'}`}
                  >
                    Login
                    {pathname === '/login' && (
                      <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-[70%] h-0.5 bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 rounded-full shadow-[0_0_8px_rgba(234,179,8,0.6),0_0_16px_rgba(234,179,8,0.4)] animate-pulse"></div>
                    )}
                  </Link>
                  <Link
                    href="/register"
                    className="px-5 py-2.5 bg-gradient-to-r from-primary to-primary-dark text-white rounded-xl font-bold hover:shadow-lg hover:shadow-primary/30 hover:scale-105 transition-all duration-300 text-sm relative"
                  >
                    Sign Up
                    {pathname === '/register' && (
                      <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-[70%] h-0.5 bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 rounded-full shadow-[0_0_8px_rgba(234,179,8,0.6),0_0_16px_rgba(234,179,8,0.4)] animate-pulse"></div>
                    )}
                  </Link>
                </div>
              ) : (
                <div className="flex items-center gap-2 ml-2 relative">
                  <div className="flex items-center gap-3 relative" ref={userMenuRef}>
                  <div 
                    className={`flex items-center gap-2 px-3 py-1.5 bg-white/10 rounded-xl hover:bg-white/15 transition-all cursor-pointer hover:scale-105 relative ${isUserPage ? 'text-white' : ''}`}
                    onClick={() => setShowUserMenu(!showUserMenu)}
                  >
                    {user?.avatar ? (
                      <Image
                        src={user.avatar}
                        alt={user.name}
                        width={32}
                        height={32}
                        className="w-8 h-8 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center text-white font-bold text-sm">
                        {user?.name?.charAt(0).toUpperCase() || 'U'}
                      </div>
                    )}
                    <span className="text-sm font-medium text-white hidden sm:block">{user?.name}</span>
                    <ChevronDown className={`w-4 h-4 text-white transition-transform ${showUserMenu ? 'rotate-180' : ''}`} />
                    {isUserPage && (
                      <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-[70%] h-0.5 bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 rounded-full shadow-[0_0_8px_rgba(234,179,8,0.6),0_0_16px_rgba(234,179,8,0.4)] animate-pulse"></div>
                    )}
                  </div>
                  
                  {/* User Dropdown Menu */}
                  {showUserMenu && (
                    <div className="absolute right-0 top-full mt-3 w-72 bg-gray-900/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl py-4 z-50 overflow-hidden">
                      {/* User Info Section with gradient background */}
                      <div className="px-5 pb-4 border-b border-white/10 bg-gradient-to-r from-primary/20 to-primary-dark/20">
                        <div className="flex items-center gap-4">
                          {user?.avatar ? (
                            <div className="relative flex-shrink-0 flex items-center justify-center">
                              <Image
                                src={user.avatar}
                                alt={user.name}
                                width={56}
                                height={56}
                                className="w-14 h-14 rounded-full object-cover ring-2 ring-primary/50 ring-offset-2 ring-offset-gray-900"
                              />
                              <div className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 rounded-full border-2 border-gray-900"></div>
                            </div>
                          ) : (
                            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center text-white font-bold text-xl ring-2 ring-primary/50 ring-offset-2 ring-offset-gray-900 flex-shrink-0 mt-2">
                              {user?.name?.charAt(0).toUpperCase() || 'U'}
                            </div>
                          )}
                          <div className="flex-1 min-w-0 flex flex-col justify-center">
                            <p className="text-white font-semibold text-base truncate">{user?.name}</p>
                            <p className="text-gray-400 text-sm truncate">{user?.email}</p>
                          </div>
                        </div>
                      </div>
                      
                      {/* Menu Items */}
                      <div className="py-2">
                        <Link
                          href="/student/profile"
                          className="flex items-center gap-3 px-5 py-3 text-sm text-gray-300 hover:text-white hover:bg-white/10 transition-all duration-200 group"
                          onClick={() => setShowUserMenu(false)}
                        >
                          <div className="w-8 h-8 rounded-lg bg-blue-500/20 group-hover:bg-blue-500/30 flex items-center justify-center transition-colors">
                            <UserIcon className="w-4 h-4 text-blue-400 group-hover:text-blue-300" />
                          </div>
                          <span className="font-medium">My Profile</span>
                        </Link>
                        <Link
                          href="/student/leaderboard"
                          className="flex items-center gap-3 px-5 py-3 text-sm text-gray-300 hover:text-white hover:bg-white/10 transition-all duration-200 group"
                          onClick={() => setShowUserMenu(false)}
                        >
                          <div className="w-8 h-8 rounded-lg bg-amber-500/20 group-hover:bg-amber-500/30 flex items-center justify-center transition-colors">
                            <Trophy className="w-4 h-4 text-amber-400 group-hover:text-amber-300" />
                          </div>
                          <span className="font-medium">Leaderboard</span>
                        </Link>
                      </div>
                      
                      {/* Divider */}
                      <div className="my-2 border-t border-white/10"></div>
                      
                      {/* Logout Button */}
                      <button
                        onClick={() => {
                          setShowUserMenu(false);
                          setShowLogoutModal(true);
                        }}
                        className="w-full flex items-center gap-3 px-5 py-3 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all duration-200 group"
                      >
                        <div className="w-8 h-8 rounded-lg bg-red-500/20 group-hover:bg-red-500/30 flex items-center justify-center transition-colors">
                          <LogOut className="w-4 h-4 text-red-400 group-hover:text-red-300" />
                        </div>
                        <span className="font-medium">Logout</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
              )}
            </div>

            {/* Mobile menu button */}
            <button
              className="md:hidden p-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors duration-300"
              onClick={() => {
                setMobileMenuOpen(!mobileMenuOpen);
                if (mobileMenuOpen) setMobileExamsOpen(false);
              }}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/10 bg-gray-900/95 backdrop-blur-xl">
            <div className="px-3 py-4 space-y-1">
              {isPremiumStudent ? (
                navItems.map((item) => {
                  const isActive = pathname === item.path;
                  const getIcon = () => {
                    switch (item.label) {
                      case 'Study Plan':
                        return <Calendar className="w-5 h-5" />;
                      case 'Universities':
                        return <GraduationCap className="w-5 h-5" />;
                      case 'Notes':
                        return <FileText className="w-5 h-5" />;
                      case 'Blueprint':
                        return <Ruler className="w-5 h-5" />;
                      case 'Study Material':
                        return <FileText className="w-5 h-5" />;
                      case 'Tutorials':
                        return <Video className="w-5 h-5" />;
                      case 'Exams':
                        return <BookOpenText className="w-5 h-5" />;
                      default:
                        return null;
                    }
                  };
                  return (
                    <Link
                      key={item.path}
                      href={item.path}
                      className={`flex items-center gap-3 px-4 py-3 font-medium rounded-xl transition-all duration-300 ${isActive
                          ? 'text-white'
                          : 'text-gray-300 hover:text-white hover:bg-white/10'
                        }`}
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      {getIcon()}
                      {item.label}
                      {isActive && (
                        <div className="ml-auto w-2 h-2 bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 rounded-full shadow-[0_0_8px_rgba(234,179,8,0.6),0_0_16px_rgba(234,179,8,0.4)] animate-pulse"></div>
                      )}
                    </Link>
                  );
                })
              ) : (
                <>
                  <Link
                    href="/"
                    className={`flex items-center gap-3 px-4 py-3 font-medium rounded-xl transition-all duration-300 ${pathname === '/'
                        ? 'text-white'
                        : 'text-gray-300 hover:text-white hover:bg-white/10'
                      }`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Home className="w-5 h-5" />
                    Home
                    {pathname === '/' && (
                      <div className="ml-auto w-2 h-2 bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 rounded-full shadow-[0_0_8px_rgba(234,179,8,0.6),0_0_16px_rgba(234,179,8,0.4)] animate-pulse"></div>
                    )}
                  </Link>

                  <Link
                    href="/student/exam"
                    className={`flex items-center gap-3 px-4 py-3 font-medium rounded-xl transition-all duration-300 ${pathname.startsWith('/student/exam')
                        ? 'text-white'
                        : 'text-gray-300 hover:text-white hover:bg-white/10'
                      }`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <BookOpenText className="w-5 h-5" />
                    Quiz Engine
                    {pathname.startsWith('/student/exam') && (
                      <div className="ml-auto w-2 h-2 bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 rounded-full shadow-[0_0_8px_rgba(234,179,8,0.6),0_0_16px_rgba(234,179,8,0.4)] animate-pulse"></div>
                    )}
                  </Link>

                  {/* Exam Categories accordion */}
                  <div>
                    <button
                      onClick={() => setMobileExamsOpen(!mobileExamsOpen)}
                      className={`w-full flex items-center justify-between px-4 py-3 font-medium rounded-xl transition-all duration-300 ${isExamsActive || mobileExamsOpen
                          ? 'text-white'
                          : 'text-gray-300 hover:text-white hover:bg-white/10'
                        }`}
                      aria-expanded={mobileExamsOpen}
                    >
                      <span className="flex items-center gap-3">
                        <List className="w-5 h-5" />
                        Exams
                        {isExamsActive && (
                          <span className="w-2 h-2 rounded-full bg-gradient-to-r from-yellow-400 to-yellow-600 shadow-[0_0_8px_rgba(234,179,8,0.6)]"></span>
                        )}
                      </span>
                      <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${mobileExamsOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {mobileExamsOpen && (
                      <div className="pl-3 mt-1 space-y-3 border-l border-white/10 ml-4">
                        {examCategoryGroups.map((group) => (
                          <div key={group.title}>
                            <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1 px-2">{group.title}</p>
                            {group.items.map((item) => {
                              const isActive = pathname === item.path;
                              const getExamIcon = () => {
                                switch (item.label) {
                                  case 'Grade 6':
                                  case 'Grade 8':
                                  case 'Grade 12-natural':
                                  case 'Grade 12-social':
                                    return <GraduationCap className="w-4 h-4" />;
                                  case 'Exit Exam':
                                    return <Trophy className="w-4 h-4" />;
                                  case 'COC':
                                    return <AlertTriangle className="w-4 h-4" />;
                                  case 'GAT':
                                    return <BookOpenText className="w-4 h-4" />;
                                  case 'Job Exam':
                                    return <Layout className="w-4 h-4" />;
                                  case 'Freshman Exam':
                                    return <GraduationCap className="w-4 h-4" />;
                                  default:
                                    return <BookOpenText className="w-4 h-4" />;
                                }
                              };
                              return (
                                <Link
                                  key={item.path}
                                  href={item.path}
                                  onClick={() => {
                                    setMobileMenuOpen(false);
                                    setMobileExamsOpen(false);
                                  }}
                                  className={`flex items-center justify-between px-4 py-2.5 font-medium rounded-xl transition-all duration-200 ${isActive
                                      ? 'text-white bg-white/10'
                                      : 'text-gray-300 hover:text-white hover:bg-white/10'
                                    }`}
                                >
                                  <span className="flex items-center gap-3">
                                    {getExamIcon()}
                                    {item.label}
                                  </span>
                                  {isActive && (
                                    <span className="w-1.5 h-1.5 rounded-full bg-gradient-to-r from-yellow-400 to-yellow-600 shadow-[0_0_8px_rgba(234,179,8,0.6)]"></span>
                                  )}
                                </Link>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <Link
                    href="/blueprint"
                    className={`flex items-center gap-3 px-4 py-3 font-medium rounded-xl transition-all duration-300 ${pathname === '/blueprint'
                        ? 'text-white'
                        : 'text-gray-300 hover:text-white hover:bg-white/10'
                      }`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Layout className="w-5 h-5" />
                    Blueprint
                    {pathname === '/blueprint' && (
                      <div className="ml-auto w-2 h-2 bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 rounded-full shadow-[0_0_8px_rgba(234,179,8,0.6),0_0_16px_rgba(234,179,8,0.4)] animate-pulse"></div>
                    )}
                  </Link>

                  {publicNavItems.map((item) => {
                    const isActive = pathname === item.path;
                    const getIcon = () => {
                      switch (item.label) {
                        case 'Study Plan':
                          return <Calendar className="w-5 h-5" />;
                        case 'Universities':
                          return <GraduationCap className="w-5 h-5" />;
                        case 'Notes':
                          return <FileText className="w-5 h-5" />;
                        case 'Tutorials':
                          return <Video className="w-5 h-5" />;
                        default:
                          return null;
                      }
                    };
                    return (
                      <Link
                        key={item.path}
                        href={item.path}
                        className={`flex items-center gap-3 px-4 py-3 font-medium rounded-xl transition-all duration-300 ${isActive
                            ? 'text-white'
                            : 'text-gray-300 hover:text-white hover:bg-white/10'
                          }`}
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        {getIcon()}
                        {item.label}
                        {isActive && (
                          <div className="ml-auto w-2 h-2 bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 rounded-full shadow-[0_0_8px_rgba(234,179,8,0.6),0_0_16px_rgba(234,179,8,0.4)] animate-pulse"></div>
                        )}
                      </Link>
                    );
                  })}
                </>
              )}

              <div className="pt-3 mt-3 border-t border-white/10">
                {!isLoggedIn ? (
                  <div className="grid grid-cols-2 gap-2">
                    <Link 
                      href="/login" 
                      className={`py-2.5 text-center border border-white/20 rounded-xl font-medium transition text-sm relative ${pathname === '/login' ? 'text-white border-yellow-500/50' : 'text-gray-300 hover:bg-white/5 hover:border-white/30'}`} 
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Login
                      {pathname === '/login' && (
                        <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-[70%] h-0.5 bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 rounded-full shadow-[0_0_8px_rgba(234,179,8,0.6),0_0_16px_rgba(234,179,8,0.4)] animate-pulse"></div>
                      )}
                    </Link>
                    <Link 
                      href="/register" 
                      className="py-2.5 text-center bg-gradient-to-r from-primary to-primary-dark rounded-xl font-bold text-white hover:shadow-lg hover:shadow-primary/30 transition text-sm relative"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Sign Up
                      {pathname === '/register' && (
                        <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-[70%] h-0.5 bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-600 rounded-full shadow-[0_0_8px_rgba(234,179,8,0.6),0_0_16px_rgba(234,179,8,0.4)] animate-pulse"></div>
                      )}
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center gap-3 px-4 py-3 bg-white/5 rounded-xl">
                      {user?.avatar ? (
                        <Image
                          src={user.avatar}
                          alt={user.name}
                          width={40}
                          height={40}
                          className="w-10 h-10 rounded-full object-cover ring-2 ring-primary/50"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center text-white font-bold">
                          {user?.name?.charAt(0).toUpperCase() || 'U'}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-white font-medium truncate">{user?.name}</p>
                        <p className="text-gray-400 text-xs truncate">{user?.email}</p>
                      </div>
                    </div>
                    <Link href="/student/profile" className="block px-4 py-2.5 text-gray-300 hover:text-white hover:bg-white/10 rounded-xl transition flex items-center gap-3" onClick={() => setMobileMenuOpen(false)}>
                      <UserIcon className="w-4 h-4" />
                      Profile
                    </Link>
                    <Link href="/student/leaderboard" className="block px-4 py-2.5 text-gray-300 hover:text-white hover:bg-white/10 rounded-xl transition flex items-center gap-3" onClick={() => setMobileMenuOpen(false)}>
                      <Trophy className="w-4 h-4 text-amber-400" />
                      Leaderboard
                    </Link>
                    <button onClick={() => { setMobileMenuOpen(false); setShowLogoutModal(true); }} className="w-full py-2.5 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 font-medium hover:bg-red-500/20 transition text-sm flex items-center justify-center gap-3">
                      <LogOut className="w-4 h-4" />
                      Logout
                    </button>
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


