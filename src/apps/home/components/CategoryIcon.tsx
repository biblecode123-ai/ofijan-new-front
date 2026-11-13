"use client";

import {
  BookOpen,
  Briefcase,
  Building2,
  FileText,
  Globe,
  GraduationCap,
  PenTool,
} from "lucide-react";
import type { CategoryIconKey } from "../lib/homeTypes";

const ICONS: Record<CategoryIconKey, React.ComponentType<{ className?: string }>> = {
  book: BookOpen,
  pen: PenTool,
  graduation: GraduationCap,
  briefcase: Briefcase,
  globe: Globe,
  file: FileText,
  building: Building2,
};

export default function CategoryIcon({
  iconKey,
  className = "w-6 h-6",
}: {
  iconKey: CategoryIconKey;
  className?: string;
}) {
  const Icon = ICONS[iconKey] ?? BookOpen;
  return <Icon className={className} />;
}
