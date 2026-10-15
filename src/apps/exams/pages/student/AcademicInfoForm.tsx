"use client";

import { RefObject } from 'react';
import { GraduationCap, Building2, Crown } from 'lucide-react';
import { premiumBadgeFor } from '@shared/lib/premiumBadge';

type AcademicFormData = {
  department: string;
  departmentId: number | string | null;
  university: string;
  universityId: number | string | null;
  examCategoryId: number | string | null;
  preferredCategories: string[];
  [key: string]: unknown;
};

type Department = {
  id: number | string;
  name: string;
  /** Premium-ready decoration from the backend dept-list (optional). */
  premium_available_questions?: number;
  premium_min_questions?: number;
  premium_eligible?: boolean;
  [key: string]: unknown;
};

type University = {
  id: number | string;
  name: string;
};

type Category = {
  id: number | string;
  name: string;
};

interface AcademicInfoFormProps {
  formData: AcademicFormData;
  setFormData: React.Dispatch<React.SetStateAction<AcademicFormData>>;
  isEditing: boolean;
  departments: Department[];
  departmentsLoading: boolean;
  universities: University[];
  universitiesLoading: boolean;
  categories: Category[];
  universitySelectRef: RefObject<HTMLSelectElement | null>;
  /** Optional ref so callers can scroll-to + focus the department select. */
  departmentSelectRef?: RefObject<HTMLSelectElement | null>;
}

export default function AcademicInfoForm({
  formData,
  setFormData,
  isEditing,
  departments,
  departmentsLoading,
  universities,
  universitiesLoading,
  categories,
  universitySelectRef,
  departmentSelectRef,
}: AcademicInfoFormProps) {
  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="profile-department" className="block text-sm font-medium text-black mb-2">Department</label>
        <div className="relative">
          <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
          <select
            id="profile-department"
            ref={departmentSelectRef}
            value={formData.departmentId ?? ''}
            onChange={(e) => {
              const id = e.target.value;
              // Use non-strict equality if types differ or convert both to string
              const dept = departments.find((d) => String(d.id) === String(id)) || null;
              setFormData(prev => ({
                ...prev,
                department: dept?.name ?? '',
                departmentId: dept ? dept.id : null,
              }));
            }}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-primary bg-white text-black disabled:bg-gray-100"
            disabled={!isEditing || formData.preferredCategories.length === 0}
          >
            <option value="">
              {formData.preferredCategories.length === 0
                ? 'Select an exam category first.'
                : departmentsLoading
                  ? 'Loading departments…'
                  : departments.length === 0
                    ? 'No departments found for selected category'
                    : 'Select your department'}
            </option>
            {departments.map((dept) => {
              // Premium-ready departments carry a visible marker in the list
              // itself (native options can't render badges — the count in the
              // label is the only channel inside a <select>).
              const badge = premiumBadgeFor(dept);
              return (
                <option key={String(dept.id)} value={String(dept.id)}>
                  {badge.label ? `${dept.name}  ·  ${badge.label}` : dept.name}
                </option>
              );
            })}
          </select>
        </div>
        {(() => {
          // Selected department's badge as a styled pill (echoes the option
          // marker with the real question count, hidden while loading a
          // department that isn't in the filtered list yet).
          const selected = departments.find((d) => String(d.id) === String(formData.departmentId ?? ''));
          if (!selected) return null;
          const badge = premiumBadgeFor(selected);
          if (!badge.ready) return null;
          return (
            <p
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-3 py-1"
              data-testid="premium-ready-badge"
            >
              <Crown className="w-3.5 h-3.5" aria-hidden="true" />
              {badge.label}
            </p>
          );
        })()}
        <p className="text-xs text-gray-500 mt-2">
          {formData.preferredCategories.length === 0
            ? 'Select an exam category first to choose your department.'
            : departments.length === 0 && !departmentsLoading
              ? 'No departments available for the selected exam category.'
              : 'Select your department from the filtered list.'}
        </p>
      </div>

      <div>
        <label htmlFor="profile-university" className="block text-sm font-medium text-black mb-2">University / Institution</label>
        <div className="relative">
          <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
          <select
            id="profile-university"
            ref={universitySelectRef}
            value={formData.universityId ?? ''}
            onChange={(e) => {
              const id = e.target.value;
              const uni = universities.find((u) => String(u.id) === String(id));
              setFormData(prev => ({
                ...prev,
                university: uni?.name ?? '',
                universityId: uni ? uni.id : null,
              }));
            }}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-primary bg-white text-black disabled:bg-gray-100"
            disabled={!isEditing}
          >
            <option value="">
              {universitiesLoading ? 'Loading universities…' : universities.length === 0 ? 'No universities available' : 'Select your university'}
            </option>
            {universities.map((uni) => (
              <option key={String(uni.id)} value={String(uni.id)}>
                {uni.name}
              </option>
            ))}
          </select>
        </div>
        {(!universitiesLoading && universities.length === 0) && (
          <p className="text-xs text-gray-500 mt-2">University list is empty. Please try refreshing the page.</p>
        )}
      </div>
    </div>
  );
}
