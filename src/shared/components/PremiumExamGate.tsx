"use client";

import Link from "next/link";
import { Lock, Crown, CheckCircle } from "lucide-react";

import { premiumUnavailableMessage } from "@shared/lib/accessRules";
import { usePremiumAvailability } from "@shared/hooks/usePremiumAvailability";

interface PremiumExamGateProps {
  /** Exam name shown in the gate heading. */
  examName?: string;
  /** When true, upgrade CTA points to /student/premium instead of /pricing. */
  isStudent?: boolean;
  /** Where the "Back to Exams" link goes (defaults to the exams list). */
  backHref?: string;
}

/**
 * Full-screen lock shown when a backend-flagged premium exam is opened by a
 * non-premium user. Shared by the public test/study page and the real-mode
 * page so the CTA links, benefit list, and copy stay in sync.
 */
export default function PremiumExamGate({
  examName,
  isStudent = false,
  backHref,
}: PremiumExamGateProps) {
  // Department Premium eligibility is determined by backend-provided
  // availability data. Below the configured question threshold, students
  // should not be offered a Premium upgrade and existing questions remain free.
  const { availability, ineligible } = usePremiumAvailability();

  const upgradeHref = isStudent ? "/student/premium" : "/pricing";
  const back = backHref || (isStudent ? "/student/exam" : "/exams");

  const benefits = [
    "Unlimited access to all premium exams",
    "Detailed answer explanations for every question",
    "Gaming mode, leaderboards & advanced analytics",
    "Ad-free learning experience",
  ];

  return (
    <div className="flex flex-col bg-gray-50 min-h-screen">
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="text-center max-w-2xl mx-auto">
          <div className="bg-amber-100 text-amber-600 mb-6 inline-flex justify-center p-4 rounded-full">
            <Lock className="w-10 h-10" />
          </div>

          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            {examName || "Premium Exam"}
          </h2>

          <div className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full mb-4">
            <Lock className="w-3 h-3" />
            Premium Exam
          </div>

          {ineligible ? (
            <div className="bg-white border border-amber-200 rounded-2xl shadow-sm p-6 mb-8 text-left">
              <p className="text-gray-800 leading-relaxed">
                {availability?.message ||
                  premiumUnavailableMessage(availability?.min_questions)}
              </p>

              <p className="text-sm text-gray-500 mt-3">
                All current questions stay free — keep practicing while we add
                more study materials for this department.
              </p>
            </div>
          ) : (
            <>
              <p className="text-gray-600 text-lg mb-8 max-w-xl mx-auto">
                This exam is reserved for Premium members. Upgrade to unlock
                unlimited access to premium exams, detailed explanations, and
                advanced analytics.
              </p>

              <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-6 mb-8 text-left space-y-3">
                <p className="font-bold text-gray-800 mb-2">
                  Premium gives you:
                </p>

                {benefits.map((benefit) => (
                  <div
                    key={benefit}
                    className="flex items-center gap-3 text-sm text-gray-600"
                  >
                    <CheckCircle className="w-5 h-5 text-primary flex-shrink-0" />
                    {benefit}
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            {!ineligible && (
              <Link
                href={upgradeHref}
                className="px-8 py-3.5 bg-primary hover:bg-primary-dark text-white font-bold rounded-2xl transition shadow-lg shadow-primary/20 flex items-center gap-2"
              >
                <Crown className="w-5 h-5" />
                Upgrade to Premium
              </Link>
            )}

            <Link
              href={back}
              className="px-8 py-3.5 bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium rounded-2xl transition"
            >
              Back to Exams
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
