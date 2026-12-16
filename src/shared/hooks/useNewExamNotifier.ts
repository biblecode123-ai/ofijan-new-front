"use client";

import { useEffect } from "react";
import { apiClient } from "@shared/lib/apiClient";
import { useAuth } from "@shared/contexts/AuthContext";
import { toast } from "sonner";

export function useNewExamNotifier() {
  const { user, isLoggedIn } = useAuth();

  useEffect(() => {
    if (!isLoggedIn) return;

    const checkNewExams = async () => {
      const lastCheck = localStorage.getItem("lastCheckTimestamp");
      const lastCheckTime = lastCheck ? parseInt(lastCheck) : Date.now();

      try {
        // Fetch the first page of exams
        const response = await apiClient.index.getPublicExams(1);
        const exams = response.data || [];

        const newExams = exams.filter((exam: any) => {
          return exam.created_at && new Date(exam.created_at).getTime() > lastCheckTime;
        });

        if (newExams.length > 0) {
          toast.info(`${newExams.length} new exam(s) added!`, {
            description: "Check them out in the exams section.",
            duration: 5000,
          });
        }
        
        // Update last check time
        localStorage.setItem("lastCheckTimestamp", Date.now().toString());
      } catch (error) {
        console.error("Failed to check for new exams:", error);
      }
    };

    checkNewExams();
  }, [isLoggedIn]);
}
