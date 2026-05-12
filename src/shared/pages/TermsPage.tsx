"use client";

import Link from 'next/link';
import { Trophy, FileText, Shield, Users, AlertCircle } from 'lucide-react';

import { useTrafficTracker } from '../hooks/useTraffic';

export default function TermsPage() {
  useTrafficTracker('static', 'terms');
  return (
    <div className="min-h-screen bg-white relative overflow-hidden font-sans">
      <div className="absolute inset-0 z-0">
        <div className="absolute -top-48 -left-48 w-96 h-96 bg-[#594fb6]/5 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-48 -right-48 w-96 h-96 bg-[#594fb6]/10 rounded-full blur-3xl"></div>
      </div>
      
      <div className="relative z-10 max-w-4xl mx-auto px-4 py-20">
        <div className="text-center mb-12">
          <Link href="/" className="inline-flex items-center gap-3 group mb-8">
            <div className="w-12 h-12 bg-[#594fb6] rounded-2xl flex items-center justify-center shadow-lg">
              <Trophy className="w-7 h-7 text-white" />
            </div>
            <span className="text-3xl font-bold text-gray-900 tracking-tight">Ofijan</span>
          </Link>
          <h1 className="text-4xl font-extrabold text-gray-900 mb-4">Terms of Service</h1>
          <p className="text-gray-500 font-medium">Last updated: January 2024</p>
        </div>

        <div className="bg-white rounded-[2.5rem] p-10 shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-gray-100">
          <div className="prose prose-gray max-w-none">
            <div className="flex items-start gap-4 mb-8">
              <div className="w-12 h-12 bg-[#594fb6]/10 rounded-2xl flex items-center justify-center shrink-0">
                <FileText className="w-6 h-6 text-[#594fb6]" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-2">Welcome to Ofijan</h2>
                <p className="text-gray-600">By accessing or using our services, you agree to be bound by these Terms of Service.</p>
              </div>
            </div>

            <div className="space-y-8">
              <section>
                <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <Shield className="w-5 h-5 text-[#594fb6]" />
                  1. Acceptance of Terms
                </h3>
                <p className="text-gray-600">By accessing or using Ofijan services, you acknowledge that you have read, understood, and agree to be bound by these Terms. If you do not agree, you may not access or use our services.</p>
              </section>

              <section>
                <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#594fb6]" />
                  2. User Accounts
                </h3>
                <ul className="text-gray-600 space-y-2">
                  <li>You must be at least 13 years old to use our services</li>
                  <li>You are responsible for maintaining the security of your account</li>
                  <li>You must provide accurate and complete information when creating an account</li>
                  <li>You may not share your account with others</li>
                </ul>
              </section>

              <section>
                <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-[#594fb6]" />
                  3. Prohibited Activities
                </h3>
                <p className="text-gray-600">You may not engage in any activity that interferes with or disrupts our services, including but not limited to:</p>
                <ul className="text-gray-600 space-y-2 mt-2">
                  <li>Attempting to gain unauthorized access to any account or system</li>
                  <li>Scraping or harvesting content from our platform</li>
                  <li>Using our services for any illegal purpose</li>
                  <li>Impersonating another person or entity</li>
                </ul>
              </section>
            </div>

            <div className="mt-12 pt-8 border-t border-gray-100 text-center">
              <p className="text-gray-500">© 2024 Ofijan. All rights reserved.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}