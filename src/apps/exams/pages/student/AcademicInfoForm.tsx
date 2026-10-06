"use client";

import { RefObject } from 'react';
import { GraduationCap, Building2 } from 'lucide-react';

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
  categories,
  universitySelectRef,
  departmentSelectRef,
}: AcademicInfoFormProps) {
  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="profile-exam-category" className="block text-sm font-medium text-black mb-2">Exam Category</label>
        <select
          id="profile-exam-category"
          value={formData.examCategoryId ?? ''}
          onChange={(e) => {
            const id = e.target.value;
            setFormData(prev => ({
              ...prev,
              examCategoryId: id ? id : null,
              department: '',
              departmentId: null,
            }));
          }}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-primary bg-white text-black disabled:bg-gray-100"
          disabled={!isEditing}
        >
          <option value="">Select your exam category</option>
          {categories.map((cat) => (
            <option key={String(cat.id)} value={String(cat.id)}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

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
              const dept = departments.find((d) => String(d.id) === id) || null;
              setFormData(prev => ({
                ...prev,
                department: dept?.name ?? '',
                departmentId: dept ? dept.id : null,
              }));
            }}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-primary bg-white text-black disabled:bg-gray-100"
            disabled={!isEditing}
          >
            <option value="">
              {departmentsLoading ? 'Loading departments…' : 'Select your department'}
            </option>
            {departments.map((dept) => (
              <option key={String(dept.id)} value={String(dept.id)}>
                {dept.name}
              </option>
            ))}
          </select>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          {formData.preferredCategories.length === 1
            ? `Showing departments for ${formData.preferredCategories[0]}.`
            : formData.preferredCategories.length > 1
              ? 'Select exactly one category to filter departments.'
              : 'Select a category above to filter departments.'}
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
              const uni = universities.find((u) => String(u.id) === id);
              setFormData(prev => ({
                ...prev,
                university: uni?.name ?? '',
                universityId: uni ? uni.id : null,
              }));
            }}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-primary bg-white text-black disabled:bg-gray-100"
            disabled={!isEditing}
          >
            <option value="">Select your university</option>
            {universities.map((uni) => (
              <option key={String(uni.id)} value={String(uni.id)}>
                {uni.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
