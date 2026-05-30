"use client";

import Link from 'next/link';
import Image from 'next/image';
import { Trophy, Menu, X, LogOut, User as UserIcon, ChevronDown, AlertTriangle } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';


interface NavbarProps {
  isLoggedIn?: boolean;
  userRole?: 'student' | 'admin' | 'encoder';
}

export default function Navbar({ isLoggedIn = false, userRole }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const { logout, user } = useAuth();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  
  
  return (
    <>
      {/* Main Navigation */}
      <nav className={`
        fixed top-0 left-0 right-0 z-50 transition-all duration-300
        ${scrolled 
          ? 'bg-black/80 backdrop-blur-lg border-b border-white/10 shadow-lg' 
          : 'bg-black/50 backdrop-blur-md border-b border-white/5'
        }
      `}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-3 group">
              <div className="relative">
                <div className="w-10 h-10 flex items-center justify-center transform transition-transform group-hover:scale-110 overflow-hidden rounded-xl">
                  <Image
                    src="/ofijan-logo.svg"
                    alt="Ofijan Logo"
                    width={40}
                    height={40}
                    className="w-full h-full object-contain"
                    priority
                  />
                </div>
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full animate-pulse z-10"></div>
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent">Ofijan</span>
            </Link>

            <div className="hidden md:flex items-center gap-1">
              <Link href="/" className="px-4 py-2 text-sm font-medium text-gray-300 hover:text-white rounded-lg hover:bg-white/10 transition-all">
                Home
              </Link>

              {/* Exams Dropdown */}
              <div className="relative group">
                <button className="px-4 py-2 text-sm font-medium text-gray-300 hover:text-white rounded-lg hover:bg-white/10 flex items-center gap-1 transition-all">
                  Exams
                  <ChevronDown className="w-3 h-3 transition-transform group-hover:rotate-180" />
                </button>
                
                <div className="absolute top-full left-0 mt-2 w-80 bg-gray-900/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/10 z-50 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 transform group-hover:translate-y-0 translate-y-2">
                  <div className="p-4">
                    <div className="grid grid-cols-2 gap-2">
                      <Link href="/exams/grade-6" className="flex items-center gap-2 px-3 py-2.5 text-sm text-gray-300 hover:bg-white/10 rounded-xl transition-all">
                        <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center">
                          <span className="text-xs font-bold">G6</span>
                        </div>
                        Grade 6
                      </Link>
                      <Link href="/exams/grade-8" className="flex items-center gap-2 px-3 py-2.5 text-sm text-gray-300 hover:bg-white/10 rounded-xl transition-all">
                        <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center">
                          <span className="text-xs font-bold">G8</span>
                        </div>
                        Grade 8
                      </Link>
                      <Link href="/exams/grade-12-social" className="flex items-center gap-2 px-3 py-2.5 text-sm text-gray-300 hover:bg-white/10 rounded-xl transition-all">
                        <div className="w-8 h-8 bg-purple-500/20 rounded-lg flex items-center justify-center">
                          <span className="text-xs font-bold">12S</span>
                        </div>
                        Grade 12 Social
                      </Link>
                      <Link href="/exams/grade-12-natural" className="flex items-center gap-2 px-3 py-2.5 text-sm text-gray-300 hover:bg-white/10 rounded-xl transition-all">
                        <div className="w-8 h-8 bg-emerald-500/20 rounded-lg flex items-center justify-center">
                          <span className="text-xs font-bold">12N</span>
                        </div>
                        Grade 12 Natural
                      </Link>
                      <Link href="/exams/coc" className="flex items-center gap-2 px-3 py-2.5 text-sm text-gray-300 hover:bg-white/10 rounded-xl transition-all">
                        <div className="w-8 h-8 bg-orange-500/20 rounded-lg flex items-center justify-center">
                          <span className="text-xs font-bold">COC</span>
                        </div>
                        COC
                      </Link>
                      <Link href="/exams/exit-exam" className="flex items-center gap-2 px-3 py-2.5 text-sm text-gray-300 hover:bg-white/10 rounded-xl transition-all">
                        <div className="w-8 h-8 bg-red-500/20 rounded-lg flex items-center justify-center">
                          <span className="text-xs font-bold">EXIT</span>
                        </div>
                        Exit Exam
                      </Link>
                      <Link href="/exams/job-exam" className="flex items-center gap-2 px-3 py-2.5 text-sm text-gray-300 hover:bg-white/10 rounded-xl transition-all">
                        <div className="w-8 h-8 bg-cyan-500/20 rounded-lg flex items-center justify-center">
                          <span className="text-xs font-bold">JOB</span>
                        </div>
                        Job Exam
                      </Link>
                      <Link href="/exams/gat" className="flex items-center gap-2 px-3 py-2.5 text-sm text-gray-300 hover:bg-white/10 rounded-xl transition-all">
                        <div className="w-8 h-8 bg-yellow-500/20 rounded-lg flex items-center justify-center">
                          <span className="text-xs font-bold">GAT</span>
                        </div>
                        GAT
                      </Link>
                    </div>
                    
                    <div className="mt-3 pt-3 border-t border-white/10">
                      <Link href="/exams" className="flex items-center justify-between px-3 py-2.5 bg-primary/20 text-primary rounded-xl hover:bg-primary/30 transition-all">
                        <span className="font-medium text-sm">View All Exams</span>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                        </svg>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>

              {user?.is_premium && (
                <Link href="/study-materials" className="px-4 py-2 text-sm font-medium text-gray-300 hover:text-white rounded-lg hover:bg-white/10 transition-all">
                  Study Material
                </Link>
              )}

              <Link href="/pricing" className="px-4 py-2 text-sm font-medium text-gray-300 hover:text-white rounded-lg hover:bg-white/10 transition-all">
                Pricing
              </Link>

              <Link href="/about" className="px-4 py-2 text-sm font-medium text-gray-300 hover:text-white rounded-lg hover:bg-white/10 transition-all">
                About
              </Link>

              {!isLoggedIn ? (
                <div className="flex items-center gap-2 ml-2">
                  <Link
                    href="/login"
                    className="px-4 py-2 text-sm font-medium text-gray-300 hover:text-white transition"
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    className="px-5 py-2.5 bg-gradient-to-r from-primary to-primary-dark text-white rounded-xl font-bold hover:shadow-lg hover:shadow-primary/25 transition transform hover:scale-105 text-sm"
                  >
                    Get Started
                  </Link>
                </div>
              ) : (
                <div className="flex items-center gap-3 ml-2">
                  <Link 
                    href={`/${userRole}/dashboard`} 
                    className="w-9 h-9 bg-white/10 rounded-full flex items-center justify-center text-primary hover:bg-white/20 transition"
                    title="Dashboard"
                  >
                    <UserIcon className="w-4 h-4" />
                  </Link>
                  <button 
                    onClick={() => setShowLogoutModal(true)}
                    className="p-2 hover:text-red-400 hover:bg-white/10 rounded-lg transition"
                    title="Logout"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Mobile menu button */}
            <button
              className="md:hidden p-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-lg transition"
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
              <Link
                href="/"
                className="block px-4 py-3 font-medium text-gray-300 hover:text-white hover:bg-white/10 rounded-xl transition"
                onClick={() => setMobileMenuOpen(false)}
              >
                Home
              </Link>
              
              <div className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">Exams</div>
              <Link href="/exams/grade-6" className="block px-4 py-2.5 text-base text-gray-300 hover:text-white hover:bg-white/10 rounded-xl transition" onClick={() => setMobileMenuOpen(false)}>Grade 6</Link>
              <Link href="/exams/grade-8" className="block px-4 py-2.5 text-base text-gray-300 hover:text-white hover:bg-white/10 rounded-xl transition" onClick={() => setMobileMenuOpen(false)}>Grade 8</Link>
              <Link href="/exams/grade-12-social" className="block px-4 py-2.5 text-base text-gray-300 hover:text-white hover:bg-white/10 rounded-xl transition" onClick={() => setMobileMenuOpen(false)}>Grade 12 Social</Link>
              <Link href="/exams/grade-12-natural" className="block px-4 py-2.5 text-base text-gray-300 hover:text-white hover:bg-white/10 rounded-xl transition" onClick={() => setMobileMenuOpen(false)}>Grade 12 Natural</Link>
              <Link href="/exams/coc" className="block px-4 py-2.5 text-base text-gray-300 hover:text-white hover:bg-white/10 rounded-xl transition" onClick={() => setMobileMenuOpen(false)}>COC</Link>
               <Link href="/exams/exit-exam" className="block px-4 py-2.5 text-base text-gray-300 hover:text-white hover:bg-white/10 rounded-xl transition" onClick={() => setMobileMenuOpen(false)}>Exit Exam</Link>
              <Link href="/exams/job-exam" className="block px-4 py-2.5 text-base text-gray-300 hover:text-white hover:bg-white/10 rounded-xl transition" onClick={() => setMobileMenuOpen(false)}>Job Exam</Link>
              <Link href="/exams/gat" className="block px-4 py-2.5 text-base text-gray-300 hover:text-white hover:bg-white/10 rounded-xl transition" onClick={() => setMobileMenuOpen(false)}>GAT</Link>

              <Link href="/study-materials" className="block px-4 py-3 font-medium text-gray-300 hover:text-white hover:bg-white/10 rounded-xl transition" onClick={() => setMobileMenuOpen(false)}>Study Material</Link>

              <Link href="/pricing" className="block px-4 py-3 font-medium text-gray-300 hover:text-white hover:bg-white/10 rounded-xl transition" onClick={() => setMobileMenuOpen(false)}>Pricing</Link>

              <Link href="/about" className="block px-4 py-3 font-medium text-gray-300 hover:text-white hover:bg-white/10 rounded-xl transition" onClick={() => setMobileMenuOpen(false)}>About</Link>

              <div className="pt-3 mt-3 border-t border-white/10">
                {!isLoggedIn ? (
                  <div className="grid grid-cols-2 gap-2">
                    <Link href="/login" className="py-2.5 text-center border border-white/20 rounded-xl text-gray-300 font-medium hover:bg-white/5 transition text-sm" onClick={() => setMobileMenuOpen(false)}>Login</Link>
                    <Link href="/register" className="py-2.5 text-center bg-primary rounded-xl font-bold text-white hover:bg-primary-dark transition text-sm" onClick={() => setMobileMenuOpen(false)}>Register</Link>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Link href={`/${userRole}/dashboard`} className="block px-4 py-2.5 text-gray-300 hover:text-white hover:bg-white/10 rounded-xl transition" onClick={() => setMobileMenuOpen(false)}>Dashboard</Link>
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


