"use client";

import React, { useEffect } from "react";
import PremiumUpgradeModal from "@/shared/components/premium/PremiumUpgradeModal";

interface PremiumSubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  examName?: string;
  examCategory?: string;
  departmentName?: string;
}

export default function PremiumSubscriptionModal({
  isOpen,
  onClose,
  examName,
  departmentName,
}: PremiumSubscriptionModalProps) {
  // Close modal on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <PremiumUpgradeModal
      isOpen={isOpen}
      onClose={onClose}
      examName={examName}
      departmentName={departmentName}
    />
  );
}
