"use client";

import Link from 'next/link';
import Image from 'next/image';
import {
  Menu,
  X,
  LogOut,
  User as UserIcon,
  ChevronDown,
  AlertTriangle,
  Trophy,
  Home,
  FileText,
  Ruler,
  Calendar,
  Award,
  BookOpen,
  ListChecks,
  School,
  TrendingUp,
  Crown,
  type LucideIcon,
} from 'lucide-react';
import { memo, useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useDialogA11y } from './ui/useDialogA11y';
import { usePathname } from 'next/navigation';
import {
  PREMIUM_PRIMARY_LINKS,
  PREMIUM_STUDY_GROUP,
  PUBLIC_PRIMARY_LINKS,
  avatarInitial,
  firstName,
  isNavGroupActive,
  isNavLinkActive,
  type NavIconKey,
  type NavLink,
} from '../lib/navLinks';

const NAV_ICONS: Record<NavIconKey, LucideIcon> = {
  home: Home,
  exitExam: Award,
  gat: BookOpen,
  quizzes: ListChecks,
  blueprint: Ruler,
  studyPlan: Calendar,
  notes: FileText,
  performance: TrendingUp,
  universities: School,
};

interface NavbarProps {
  isLoggedIn?: boolean;
  userRole?: 'student' | 'admin' | 'encoder';
}

interface AvatarProps {
  src?: string | null;
  name?: string | null;
  size: number;
  failed: boolean;
  onFail: () => void;
  className?: string;
}

/**
 * Profile photo, or the first letter of the name when there is no photo or it
 * fails to load. Photos come from Google (googleusercontent.com) or backend
 * storage; through the Next image optimizer an off-list host answered 400 and
 * a missing file 404, so they load directly (unoptimized).
 */
function Avatar({ src, name, size, failed, onFail, className = '' }: AvatarProps) {
  if (src && !failed) {
    return (
      <Image
        src={src}
        alt={name ?? 'Profile photo'}
        unoptimized
        referrerPolicy="no-referrer"
        onError={onFail}
        width={size}
        height={size}
        className={`rounded-full object-cover ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <div
      className={`rounded-full bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center text-white font-bold ${className}`}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}
      aria-hidden="true"
    >
      {avatarInitial(name)}
    </div>
  );
}

function PremiumPill() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-2 py-0.5 text-[11px] font-semibold text-gold ring-1 ring-gold/30">
      <Crown className="h-3 w-3" aria-hidden="true" />
      Premium
    </span>
  );
}

function PremiumDot() {
  return (
    <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-gold flex items-center justify-center ring-2 ring-[#594fb6]" aria-hidden="true">
      <Crown className="w-2.5 h-2.5 text-gray-900" />
    </span>
  );
}

const ActiveBar = () => (
  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[60%] h-0.5 bg-gold rounded-full" aria-hidden="true" />
);

const SECTION_LABEL = 'px-4 pb-1 text-[11px] font-semibold uppercase tracking-wider text-gray-500';

function Navbar({ userRole }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showStudyMenu, setShowStudyMenu] = useState(false);
  const { logout, user, isLoggedIn, isLoading } = useAuth();
  const [failedAvatarSrc, setFailedAvatarSrc] = useState<string | null>(null);
  const avatarFailed = !!user?.avatar && failedAvatarSrc === user.avatar;
  const markAvatarFailed = () => setFailedAvatarSrc(user?.avatar ?? null);
  const pathname = usePathname() ?? '/';
  const userMenuRef = useRef<HTMLDivElement>(null);
  const studyMenuRef = useRef<HTMLDivElement>(null);

  const [imagesLoaded, setImagesLoaded] = useState(() => {
    if (typeof window !== "undefined") {
      return !!(window as Window & { __bannerImagesLoaded?: boolean }).__bannerImagesLoaded;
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

    // Close the desktop menus when clicking outside them
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setShowUserMenu(false);
      }
      if (studyMenuRef.current && !studyMenuRef.current.contains(target)) {
        setShowStudyMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);

    // Escape closes whichever menu is open
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowUserMenu(false);
        setShowStudyMenu(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('banner-images-loaded', handleImagesLoaded);
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const closeAllMenus = () => {
    setShowUserMenu(false);
    setShowStudyMenu(false);
    setMobileMenuOpen(false);
  };

  const isHomePage = pathname === '/';
  const isTransparent = isHomePage && !scrolled && imagesLoaded;

  // Account pages light up the profile button
  const isUserPage = pathname.includes('/student/profile') ||
                     pathname.includes('/student/dashboard') ||
                     pathname.includes('/student/exam') ||
                     pathname.includes('/student/leaderboard');

  // Determine navigation items based on user status
  const isPremium = user?.is_premium || false;
  const isStudent = userRole === 'student';
  const isPremiumStudent = isLoggedIn && isStudent && isPremium;

  const barLinks: NavLink[] = isPremiumStudent ? PREMIUM_PRIMARY_LINKS : PUBLIC_PRIMARY_LINKS;
  const studyGroupActive = isNavGroupActive(pathname, PREMIUM_STUDY_GROUP);

  const desktopLinkClass = (active: boolean) =>
    `relative px-3 xl:px-4 py-2 text-sm font-medium rounded-xl whitespace-nowrap transition-colors duration-200 ${active
      ? 'text-white'
      : 'text-gray-300 hover:text-white hover:bg-white/10'
    }`;

  const mobileLinkClass = (active: boolean) =>
    `flex items-center gap-3 px-4 py-3 font-medium rounded-xl transition-colors duration-200 ${active
      ? 'text-white bg-white/10'
      : 'text-gray-300 hover:text-white hover:bg-white/10'
    }`;

  const renderMobileLink = (item: NavLink) => {
    const Icon = NAV_ICONS[item.icon];
    const active = isNavLinkActive(pathname, item.path);
    return (
      <Link
        key={item.path}
        href={item.path}
        className={mobileLinkClass(active)}
        aria-current={active ? 'page' : undefined}
        onClick={closeAllMenus}
      >
        <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
        {item.label}
        {active && <span className="ml-auto w-2 h-2 bg-gold rounded-full" aria-hidden="true" />}
      </Link>
    );
  };

  return (
    <>
      {/* Main Navigation */}
      <nav className={`
        fixed top-0 left-0 right-0 z-50 transition-all duration-500 ease-out
        ${isTransparent && !mobileMenuOpen
          ? 'bg-gradient-to-b from-black/60 to-transparent backdrop-blur-none shadow-none'
          : 'bg-[#594fb6]/90 backdrop-blur-lg shadow-[0_8px_32px_rgba(89,79,182,0.15)]'
        }
      `}>
        {/* Shimmer/Pulse indicator at bottom of navbar during load */}
        <div className={`absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-white/40 to-transparent transition-opacity duration-700 pointer-events-none ${!imagesLoaded && isHomePage ? 'opacity-100 animate-pulse' : 'opacity-0'
          }`} />

        <div className="w-full px-3 sm:px-4 md:px-6 lg:px-8 xl:px-12">
          <div className="flex justify-between items-center gap-4 h-16">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-1 group shrink-0">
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

            {/* Desktop links (1024px and wider; narrower screens use the menu button) */}
            <div className="hidden lg:flex items-center gap-1 min-w-0">
              {barLinks.map((item) => {
                const active = isNavLinkActive(pathname, item.path);
                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    className={desktopLinkClass(active)}
                    aria-current={active ? 'page' : undefined}
                  >
                    {item.label}
                    {active && <ActiveBar />}
                  </Link>
                );
              })}

              {isPremiumStudent && (
                <div className="relative" ref={studyMenuRef}>
                  <button
                    type="button"
                    className={`${desktopLinkClass(studyGroupActive)} inline-flex items-center gap-1`}
                    aria-haspopup="menu"
                    aria-expanded={showStudyMenu}
                    aria-controls="navbar-study-menu"
                    onClick={() => {
                      setShowUserMenu(false);
                      setShowStudyMenu((open) => !open);
                    }}
                  >
                    {PREMIUM_STUDY_GROUP.label}
                    <ChevronDown className={`w-4 h-4 transition-transform ${showStudyMenu ? 'rotate-180' : ''}`} aria-hidden="true" />
                    {studyGroupActive && <ActiveBar />}
                  </button>

                  {showStudyMenu && (
                    <div
                      id="navbar-study-menu"
                      role="menu"
                      className="absolute left-1/2 -translate-x-1/2 top-full mt-3 w-72 bg-gray-900/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl p-2 z-50"
                    >
                      {PREMIUM_STUDY_GROUP.links.map((item) => {
                        const Icon = NAV_ICONS[item.icon];
                        const active = isNavLinkActive(pathname, item.path);
                        return (
                          <Link
                            key={item.path}
                            href={item.path}
                            role="menuitem"
                            aria-current={active ? 'page' : undefined}
                            className={`flex items-start gap-3 px-3 py-2.5 rounded-xl transition-colors duration-200 group ${active ? 'bg-white/10' : 'hover:bg-white/10'}`}
                            onClick={closeAllMenus}
                          >
                            <span className="mt-0.5 w-8 h-8 rounded-lg bg-primary/25 group-hover:bg-primary/40 flex items-center justify-center shrink-0 transition-colors">
                              <Icon className="w-4 h-4 text-white" aria-hidden="true" />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-sm font-semibold text-white">{item.label}</span>
                              {item.description && (
                                <span className="block text-xs text-gray-400">{item.description}</span>
                              )}
                            </span>
                            {active && <span className="ml-auto mt-2 w-2 h-2 bg-gold rounded-full shrink-0" aria-hidden="true" />}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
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
                    {pathname === '/login' && <ActiveBar />}
                  </Link>
                  <Link
                    href="/register"
                    className="px-5 py-2.5 bg-gradient-to-r from-primary to-primary-dark text-white rounded-xl font-bold hover:shadow-lg hover:shadow-primary/30 hover:scale-105 transition-all duration-300 text-sm relative whitespace-nowrap"
                  >
                    Sign Up
                    {pathname === '/register' && <ActiveBar />}
                  </Link>
                </div>
              ) : (
                <div className="relative ml-2 pl-3 border-l border-white/15" ref={userMenuRef}>
                  <button
                    type="button"
                    className={`relative flex items-center gap-2 pl-1 pr-2 py-1 bg-white/10 rounded-full hover:bg-white/15 transition-colors ${isUserPage ? 'ring-1 ring-gold/60' : ''}`}
                    aria-haspopup="menu"
                    aria-expanded={showUserMenu}
                    aria-controls="navbar-account-menu"
                    aria-label="Open account menu"
                    onClick={() => {
                      setShowStudyMenu(false);
                      setShowUserMenu((open) => !open);
                    }}
                  >
                    <span className="relative">
                      <Avatar src={user?.avatar} name={user?.name} size={32} failed={avatarFailed} onFail={markAvatarFailed} />
                      {isPremium && <PremiumDot />}
                    </span>
                    <span className="hidden xl:block max-w-[8rem] truncate text-sm font-medium text-white">{firstName(user?.name)}</span>
                    <ChevronDown className={`w-4 h-4 text-white transition-transform ${showUserMenu ? 'rotate-180' : ''}`} aria-hidden="true" />
                  </button>

                  {/* Account menu */}
                  {showUserMenu && (
                    <div
                      id="navbar-account-menu"
                      role="menu"
                      className="absolute right-0 top-full mt-3 w-72 bg-gray-900/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl py-2 z-50 overflow-hidden"
                    >
                      <div className="px-5 py-4 border-b border-white/10 bg-gradient-to-r from-primary/20 to-primary-dark/20">
                        <div className="flex items-center gap-4">
                          <Avatar
                            src={user?.avatar}
                            name={user?.name}
                            size={48}
                            failed={avatarFailed}
                            onFail={markAvatarFailed}
                            className="ring-2 ring-primary/50 ring-offset-2 ring-offset-gray-900 shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-white font-semibold text-base truncate">{user?.name}</p>
                            <p className="text-gray-400 text-sm truncate">{user?.email}</p>
                            {isPremium && <div className="mt-1"><PremiumPill /></div>}
                          </div>
                        </div>
                      </div>

                      <div className="py-2">
                        <Link
                          href="/student/profile"
                          role="menuitem"
                          className="flex items-center gap-3 px-5 py-2.5 text-sm text-gray-300 hover:text-white hover:bg-white/10 transition-colors duration-200 group"
                          onClick={closeAllMenus}
                        >
                          <span className="w-8 h-8 rounded-lg bg-blue-500/20 group-hover:bg-blue-500/30 flex items-center justify-center transition-colors">
                            <UserIcon className="w-4 h-4 text-blue-400 group-hover:text-blue-300" aria-hidden="true" />
                          </span>
                          <span className="font-medium">My Profile</span>
                        </Link>
                        <Link
                          href="/student/leaderboard"
                          role="menuitem"
                          className="flex items-center gap-3 px-5 py-2.5 text-sm text-gray-300 hover:text-white hover:bg-white/10 transition-colors duration-200 group"
                          onClick={closeAllMenus}
                        >
                          <span className="w-8 h-8 rounded-lg bg-amber-500/20 group-hover:bg-amber-500/30 flex items-center justify-center transition-colors">
                            <Trophy className="w-4 h-4 text-amber-400 group-hover:text-amber-300" aria-hidden="true" />
                          </span>
                          <span className="font-medium">Leaderboard</span>
                        </Link>
                        <Link href="/quiz-hub" role="menuitem" className="flex items-center gap-3 px-5 py-2.5 text-sm text-gray-300 hover:text-white hover:bg-white/10 transition-colors duration-200 group" onClick={closeAllMenus}>
                          <span className="w-8 h-8 rounded-lg bg-violet-500/20 flex items-center justify-center"><ListChecks className="w-4 h-4 text-violet-300" aria-hidden="true" /></span>
                          <span className="font-medium">Quiz Hub</span>
                        </Link>
                      </div>

                      <div className="border-t border-white/10 pt-2">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setShowUserMenu(false);
                            setShowLogoutModal(true);
                          }}
                          className="w-full flex items-center gap-3 px-5 py-2.5 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors duration-200 group"
                        >
                          <span className="w-8 h-8 rounded-lg bg-red-500/20 group-hover:bg-red-500/30 flex items-center justify-center transition-colors">
                            <LogOut className="w-4 h-4 text-red-400 group-hover:text-red-300" aria-hidden="true" />
                          </span>
                          <span className="font-medium">Logout</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Below 1024px: the avatar stays visible beside the menu button */}
            <div className="flex lg:hidden items-center gap-2">
              {isLoggedIn && !isLoading && (
                <span className="relative" aria-hidden="true">
                  <Avatar src={user?.avatar} name={user?.name} size={32} failed={avatarFailed} onFail={markAvatarFailed} />
                  {isPremium && <PremiumDot />}
                </span>
              )}
              <button
                type="button"
                className="p-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors duration-300"
                aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-primary-navigation"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Phone and tablet navigation */}
        {mobileMenuOpen && (
          <div
            id="mobile-primary-navigation"
            className="lg:hidden border-t border-white/10 bg-gray-900/95 backdrop-blur-xl max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain"
          >
            <div className="px-3 py-4 space-y-4 max-w-xl mx-auto">
              {isLoggedIn && !isLoading && (
                <div className="flex items-center gap-3 px-4 py-3 bg-white/5 rounded-xl">
                  <Avatar
                    src={user?.avatar}
                    name={user?.name}
                    size={40}
                    failed={avatarFailed}
                    onFail={markAvatarFailed}
                    className="ring-2 ring-primary/50 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-medium truncate">{user?.name}</p>
                    <p className="text-gray-400 text-xs truncate">{user?.email}</p>
                  </div>
                  {isPremium && <PremiumPill />}
                </div>
              )}

              {isPremiumStudent ? (
                <>
                  <div>
                    <p className={SECTION_LABEL}>Explore</p>
                    <div className="space-y-1">{PREMIUM_PRIMARY_LINKS.map(renderMobileLink)}</div>
                  </div>
                  <div>
                    <p className={SECTION_LABEL}>{PREMIUM_STUDY_GROUP.label}</p>
                    <div className="space-y-1">{PREMIUM_STUDY_GROUP.links.map(renderMobileLink)}</div>
                  </div>
                </>
              ) : (
                <div className="space-y-1">{PUBLIC_PRIMARY_LINKS.map(renderMobileLink)}</div>
              )}

              <div className="pt-3 border-t border-white/10">
                {isLoading ? null : !isLoggedIn ? (
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href="/login"
                      className={`py-2.5 text-center border border-white/20 rounded-xl font-medium transition text-sm relative ${pathname === '/login' ? 'text-white border-yellow-500/50' : 'text-gray-300 hover:bg-white/5 hover:border-white/30'}`}
                      onClick={closeAllMenus}
                    >
                      Login
                    </Link>
                    <Link
                      href="/register"
                      className="py-2.5 text-center bg-gradient-to-r from-primary to-primary-dark rounded-xl font-bold text-white hover:shadow-lg hover:shadow-primary/30 transition text-sm relative"
                      onClick={closeAllMenus}
                    >
                      Sign Up
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <p className={SECTION_LABEL}>Account</p>
                    <Link href="/student/profile" className={mobileLinkClass(isNavLinkActive(pathname, '/student/profile'))} onClick={closeAllMenus}>
                      <UserIcon className="w-5 h-5" aria-hidden="true" />
                      My Profile
                    </Link>
                    <Link href="/student/leaderboard" className={mobileLinkClass(isNavLinkActive(pathname, '/student/leaderboard'))} onClick={closeAllMenus}>
                      <Trophy className="w-5 h-5 text-amber-400" aria-hidden="true" />
                      Leaderboard
                    </Link>
                    <Link href="/quiz-hub" className={mobileLinkClass(isNavLinkActive(pathname, '/quiz-hub'))} onClick={closeAllMenus}>
                      <ListChecks className="w-5 h-5 text-violet-300" aria-hidden="true" />
                      Quiz Hub
                    </Link>
                    <button
                      type="button"
                      onClick={() => { setMobileMenuOpen(false); setShowLogoutModal(true); }}
                      className="w-full mt-2 py-2.5 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 font-medium hover:bg-red-500/20 transition text-sm flex items-center justify-center gap-3"
                    >
                      <LogOut className="w-4 h-4" aria-hidden="true" />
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
        <LogoutDialog
          onCancel={() => setShowLogoutModal(false)}
          onConfirm={() => {
            setShowLogoutModal(false);
            logout();
          }}
        />
      )}
    </>
  );
}

function LogoutDialog({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  const dialogRef = useDialogA11y<HTMLDivElement>(true, onCancel);
  return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCancel} aria-hidden="true" />
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="navbar-logout-title"
            aria-describedby="navbar-logout-desc"
            tabIndex={-1}
            className="relative bg-gray-900 border border-white/10 rounded-2xl p-6 w-full max-w-sm shadow-2xl focus:outline-none"
          >
            <div className="flex flex-col items-center text-center">
              <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center mb-4">
                <AlertTriangle className="w-6 h-6 text-red-400" aria-hidden="true" />
              </div>
              <h2 id="navbar-logout-title" className="text-lg font-bold text-white mb-2">Logout</h2>
              <p id="navbar-logout-desc" className="text-sm text-gray-400 mb-6">Are you sure you want to logout?</p>
              <div className="flex gap-3 w-full">
                <button
                  type="button"
                  onClick={onCancel}
                  className="flex-1 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl font-medium transition text-sm"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={onConfirm}
                  className="flex-1 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl font-bold transition text-sm"
                >
                  Logout
                </button>
              </div>
            </div>
          </div>
        </div>
  );
}

// Memoized: mounted inside exam modes that re-render every timer tick — memo
// keeps the navbar from re-rendering each second.
export default memo(Navbar);
