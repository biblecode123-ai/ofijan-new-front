"use client";

import StudentLayout from "@shared/components/StudentLayout";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";

export default function PaymentStatusIndexPage() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to premium page if no payment ID is provided
    router.replace('/student/premium');
  }, [router]);

  return (
    <StudentLayout>
      <div className="text-center py-12">
        <div className="max-w-md mx-auto">
          <div className="mb-6">
            <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-8 h-8 text-yellow-600" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-yellow-600 mb-4">Redirecting...</h2>
          <p className="text-gray-600 mb-6">
            Please select a payment to view its status.
          </p>
        </div>
      </div>
    </StudentLayout>
  );
}
