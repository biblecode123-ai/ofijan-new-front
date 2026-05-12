"use client";

import Link from 'next/link';
import { Trophy, Shield, Lock, Eye, FileText } from 'lucide-react';

import { useTrafficTracker } from '../hooks/useTraffic';

export default function PrivacyPage() {
  useTrafficTracker('static', 'privacy');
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
          <h1 className="text-4xl font-extrabold text-gray-900 mb-4">Privacy Policy</h1>
          <p className="text-gray-500 font-medium">Last updated: January 2024</p>
        </div>

        <div className="bg-white rounded-[2.5rem] p-10 shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-gray-100">
          <div className="prose prose-gray max-w-none">
            <div className="flex items-start gap-4 mb-8">
              <div className="w-12 h-12 bg-[#594fb6]/10 rounded-2xl flex items-center justify-center shrink-0">
                <Shield className="w-6 h-6 text-[#594fb6]" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-2">Your Privacy Matters</h2>
                <p className="text-gray-600">We are committed to protecting your personal information and being transparent about how we collect, use, and safeguard your data.</p>
              </div>
            </div>

            <div className="space-y-8">
              <section>
                <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <Lock className="w-5 h-5 text-[#594fb6]" />
                  Information We Collect
                </h3>
                <ul className="text-gray-600 space-y-2">
                  <li>Personal information (name, email, phone number) you provide during registration</li>
                  <li>Profile information including Telegram username and profile picture</li>
                  <li>Usage data including exam performance and learning progress</li>
                  <li>Technical information like IP address and browser type</li>
                </ul>
              </section>

              <section>
                <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <Eye className="w-5 h-5 text-[#594fb6]" />
                  How We Use Your Information
                </h3>
                <ul className="text-gray-600 space-y-2">
                  <li>To create and manage your account</li>
                  <li>To provide personalized learning recommendations</li>
                  <li>To communicate with you about updates and features</li>
                  <li>To improve our services and user experience</li>
                </ul>
              </section>

              <section>
                <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#594fb6]" />
                  Data Protection
                </h3>
                <p className="text-gray-600">We implement industry-standard security measures including encryption, secure servers, and regular security audits to protect your data from unauthorized access.</p>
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