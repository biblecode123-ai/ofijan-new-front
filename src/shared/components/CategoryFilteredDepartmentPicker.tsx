"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { apiClient } from "@shared/lib/apiClient";

/** A department as returned by the /api/departments proxy, normalized with an id + display name. */
export interface DepartmentOption {
  id: number | string;
  name: string;
  [key: string]: unknown;
}

/** Props handed to the renderPicker slot so each page can render its own picker (select, grid, ...). */
export interface DepartmentPickerSlotProps {
  departments: DepartmentOption[];
  loading: boolean;
  selectedId: number | string | null;
  onSelect: (dept: DepartmentOption | null) => void;
}

interface Category {
  id: number | string;
  name: string;
}

interface CategoryFilteredDepartmentPickerProps {
  /** Currently selected department id — drives keep-selection / auto-select logic. */
  value?: number | string | null;
  /** Saved department (id or name) to auto-resolve once the list loads (e.g. from a profile). */
  initialValue?: number | string | null;
  /** Fired with the full selected department record, or null when cleared. */
  onSelect: (dept: DepartmentOption | null) => void;
  /** Render the actual picker UI from the shared tabs + department data. */
  renderPicker: (props: DepartmentPickerSlotProps) => ReactNode;
  /** Exam categories — optional; when omitted the component fetches them itself. */
  categories?: Category[];
  /** Keep the current selection across tab switches when it still exists in the new list. */
  keepSelection?: boolean;
  /** Auto-select the first department of a freshly loaded list when nothing is selected. */
  autoSelectFirst?: boolean;
  disabled?: boolean;
  className?: string;
}

/**
 * Shared "exam-category tabs + filtered department picker" implementation used by
 * the student profile (dropdown) and the study-plan wizard (card grid). It fetches
 * the exam categories (unless the parent supplies them) and the department list via
 * the /api/departments proxy, which filters server-side by exam_category_id.
 */
export default function CategoryFilteredDepartmentPicker({
  value = null,
  initialValue = null,
  onSelect,
  renderPicker,
  categories: categoriesProp,
  keepSelection = false,
  autoSelectFirst = false,
  disabled = false,
  className = "",
}: CategoryFilteredDepartmentPickerProps) {
  const [internalCategories, setInternalCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | string | null>(null);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [loading, setLoading] = useState(true);

  // Refs keep the async callbacks from capturing stale props.
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const valueRef = useRef(value);
  valueRef.current = value;
  const initialValueRef = useRef(initialValue);
  initialValueRef.current = initialValue;
  const autoSelectFirstRef = useRef(autoSelectFirst);
  autoSelectFirstRef.current = autoSelectFirst;
  const resolvedRef = useRef(false);

  const categories =
    categoriesProp !== undefined ? categoriesProp : internalCategories;

  // Fetch exam categories only when the parent didn't supply them (tabs are optional).
  useEffect(() => {
    if (categoriesProp !== undefined) return;
    let cancelled = false;
    apiClient.index
      .getCategories()
      .then((catRes) => {
        if (cancelled) return;
        const rawCats = catRes.data || [];
        if (Array.isArray(rawCats)) {
          setInternalCategories(
            rawCats
              .map((c: any) => ({ id: c.id, name: c.name || c.category_name }))
              .filter((c: any) => c.name),
          );
        }
      })
      .catch(() => {
        /* tabs are optional */
      });
    return () => {
      cancelled = true;
    };
  }, [categoriesProp]);

  const loadDepartments = useCallback(async (categoryId: number | string | null) => {
    setLoading(true);
    try {
      const res = await apiClient.index.getDepartments(
        categoryId == null ? undefined : { exam_category_id: categoryId },
      );
      const raw = Array.isArray(res.data) ? res.data : [];
      const list: DepartmentOption[] = raw
        .map((d: any) => ({
          ...d,
          id: d.id ?? d.name,
          name: d.name || d.department_name || "",
        }))
        .filter((d) => d.name);
      setDepartments(list);

      const current = valueRef.current;
      const stillSelected =
        current != null && list.some((d) => String(d.id) === String(current));
      if (autoSelectFirstRef.current && !stillSelected) {
        onSelectRef.current(list[0] || null);
      }
    } catch (e) {
      console.warn("Failed to load departments:", e);
      setDepartments([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Auto-resolve a saved department once the (full) list is available, then
  // narrow the list to that department's exam category.
  useEffect(() => {
    if (resolvedRef.current || initialValueRef.current == null || departments.length === 0) return;
    const saved = departments.find(
      (d) =>
        String(d.id) === String(initialValueRef.current) ||
        String(d.name) === String(initialValueRef.current),
    );
    resolvedRef.current = true;
    if (!saved) return;
    onSelectRef.current(saved);
    const cat = (saved as any).exam_category_id ?? null;
    if (cat != null && String(cat) !== String(selectedCategoryId)) {
      setSelectedCategoryId(cat);
      void loadDepartments(cat);
    }
  }, [departments, initialValue, selectedCategoryId, loadDepartments]);

  const handleCategoryTab = useCallback(
    (categoryId: number | string | null) => {
      setSelectedCategoryId(categoryId);
      if (!keepSelection) onSelectRef.current(null);
      void loadDepartments(categoryId);
    },
    [keepSelection, loadDepartments],
  );

  useEffect(() => {
    void loadDepartments(null);
  }, [loadDepartments]);

  const tabClass = (active: boolean) =>
    `px-3 py-1.5 rounded-lg text-xs font-bold transition border ${
      active
        ? "border-primary bg-primary text-white"
        : "border-gray-300 bg-card-bg text-gray-600 hover:border-primary"
    } ${disabled ? "cursor-default" : "cursor-pointer"} disabled:opacity-50`;

  return (
    <div className={className}>
      {categories.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleCategoryTab(null)}
            disabled={disabled || loading}
            className={tabClass(selectedCategoryId == null)}
          >
            All Departments
          </button>
          {categories.map((cat) => {
            const active =
              selectedCategoryId != null && String(cat.id) === String(selectedCategoryId);
            return (
              <button
                key={String(cat.id)}
                type="button"
                onClick={() => handleCategoryTab(cat.id)}
                disabled={disabled || loading}
                className={tabClass(active)}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      )}

      {renderPicker({
        departments,
        loading,
        selectedId: value,
        onSelect: (dept) => onSelectRef.current(dept),
      })}
    </div>
  );
}
