"use client";

import { useEffect, useRef, useState } from "react";
import AcademicInfoForm from "@apps/exams/pages/student/AcademicInfoForm";
import { departmentsStore } from "@shared/hooks/useDepartments";
import { universitiesStore } from "@shared/hooks/useUniversities";

type FD = {
  department: string;
  departmentId: number | string | null;
  university: string;
  universityId: number | string | null;
  examCategoryId: number | string | null;
  preferredCategories: string[];
  [key: string]: unknown;
};

export default function SelfTest() {
  const [formData, setFormData] = useState<FD>({
    department: "",
    departmentId: null,
    university: "",
    universityId: null,
    examCategoryId: null,
    preferredCategories: ["COC"],
  });
  const [departments, setDepartments] = useState<any[]>([]);
  const [universities, setUniversities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState("boot");
  const deptRef = useRef<HTMLSelectElement>(null);
  const univRef = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    let done = false;
    Promise.all([departmentsStore.load(), universitiesStore.load()]).then(([d, u]) => {
      if (done) return;
      setDepartments(d);
      setUniversities(u);
      setLoading(false);
      setStep("loaded");
    });
    return () => { done = true; };
  }, []);

  // Drive the REAL component: pick a department, then a university.
  useEffect(() => {
    if (loading) return;
    const pick = (el: HTMLSelectElement | null, index: number) => {
      if (!el || el.options.length <= index) return "no-option";
      const opt = el.options[index];
      el.value = opt.value;
      el.dispatchEvent(new Event("change", { bubbles: true }));
      return `picked:${opt.value}|${opt.text}`;
    };
    const r1 = pick(deptRef.current, 3);
    const r2 = pick(univRef.current, 5);
    setStep(`dept:${r1} univ:${r2}`);
  }, [loading, departments.length, universities.length]);

  return (
    <div>
      <div id="result" data-step={step} data-json={JSON.stringify(formData)}>
        {JSON.stringify({ step, formData, deptCount: departments.length, univCount: universities.length })}
      </div>
      <AcademicInfoForm
        formData={formData}
        setFormData={(n: any) => setFormData((p) => ({ ...p, ...(typeof n === "function" ? n(p) : n) }))}
        isEditing={true}
        departments={departments}
        departmentsLoading={loading}
        universities={universities}
        categories={[]}
        universitySelectRef={univRef}
        departmentSelectRef={deptRef}
      />
    </div>
  );
}