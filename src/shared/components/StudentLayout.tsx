"use client";

import { ReactNode } from 'react';
import Link from 'next/link';
import Footer from '@shared/components/Footer';
import Navbar from '@shared/components/Navbar';
import { useAuth } from '@shared/contexts/AuthContext';

interface StudentLayoutProps {
  children: ReactNode;
}

export default function StudentLayout({ children }: StudentLayoutProps) {
  const { user, isLoggedIn } = useAuth();

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Use the main Navbar for consistency */}
      <Navbar isLoggedIn={isLoggedIn} userRole={user?.role as 'student' | 'admin' | 'encoder'} />

      {/* Page Content */}
      <main className="flex-1 pt-16">
        {children}
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
