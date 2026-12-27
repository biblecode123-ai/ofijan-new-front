"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { ChevronDown } from "lucide-react";
import { useAuth } from "@shared/contexts/AuthContext";

export interface PickerDepartment {
  id: string;
  name: string;
  path: string;
}

const STORAGE_KEY = "ofijan_department";
const noopSubscribe = () => () => {};

function readSaved(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

/**
 * "What is your department?" A native select, so it is fast, works with
 * screen readers and opens the phone's own list. The last choice is
 * remembered in this browser; a signed-in student starts on their own
 * department. Without JavaScript the form opens the full department list.
 */
export default function DepartmentPicker({ departments }: { departments: PickerDepartment[] }) {
  const router = useRouter();
  const { user } = useAuth();
  const selectRef = useRef<HTMLSelectElement>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const saved = useSyncExternalStore(noopSubscribe, readSaved, () => "");

  const known = (id: string) => (departments.some((d) => d.id === id) ? id : "");
  const value = chosen ?? (known(user?.department_id != null ? String(user.department_id) : "") || known(saved));

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const department = departments.find((d) => d.id === value);
    if (!department) {
      setMissing(true);
      selectRef.current?.focus();
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, department.id);
    } catch {
      /* storage blocked: the choice is just not remembered */
    }
    router.push(department.path);
  };

  return (
    <form action="/exams/exit-exam" onSubmit={onSubmit} className="max-w-xl">
      <label htmlFor="home-department" className="block text-lg font-bold text-white">
        What is your department?
      </label>
      <div className="mt-3 flex flex-col gap-3 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <select
            id="home-department"
            ref={selectRef}
            value={value}
            onChange={(e) => {
              setChosen(e.target.value);
              setMissing(false);
            }}
            aria-invalid={missing || undefined}
            aria-describedby={missing ? "home-department-error" : undefined}
            className="h-[3.75rem] w-full cursor-pointer appearance-none truncate rounded-2xl border-2 border-white bg-white pl-4 pr-12 text-lg text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            <option value="">Choose your department</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute right-4 top-1/2 h-6 w-6 -translate-y-1/2 text-primary"
          />
        </div>
        <button
          type="submit"
          className="h-[3.75rem] shrink-0 cursor-pointer rounded-2xl bg-gold px-8 font-display text-lg font-semibold text-ink transition-colors hover:bg-[#ffc94d] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          See my exams
        </button>
      </div>
      {missing && (
        <p id="home-department-error" role="alert" className="mt-2 inline-block rounded-lg bg-white px-3 py-1 font-semibold text-[#a8321f]">
          Choose your department first.
        </p>
      )}
    </form>
  );
}
