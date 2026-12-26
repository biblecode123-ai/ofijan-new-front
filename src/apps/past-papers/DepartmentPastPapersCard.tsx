"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Crown, Images } from "lucide-react";

type Paper = {
  id: number;
  slug: string;
  title: string;
  question_count: number;
  free_count: number;
  premium_count: number;
  year_ec: number;
};

export default function DepartmentPastPapersCard({ departmentId }: { departmentId: string }) {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/v1/past-papers?department_id=${encodeURIComponent(departmentId)}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    })
      .then((response) => response.ok ? response.json() : null)
      .then((json) => {
        if (!active) return;
        setPapers(Array.isArray(json?.data) ? json.data : []);
      })
      .catch(() => {
        if (active) setPapers([]);
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => { active = false; };
  }, [departmentId]);

  if (!loaded || papers.length === 0) return null;

  return (
    <section aria-labelledby="department-image-papers" className="mb-8">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="department-image-papers" className="flex items-center gap-2 text-lg font-bold text-gray-900">
            <Images className="h-5 w-5 text-violet-700" />
            Image-based past papers
          </h2>
          <p className="mt-1 text-sm text-gray-600">Original exam screenshots, one question at a time. First 10 questions are free.</p>
        </div>
        <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-800">{papers.length} {papers.length === 1 ? "paper" : "papers"}</span>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {papers.map((paper) => (
          <Link
            key={paper.id}
            href={`/past-papers/${paper.slug}`}
            className="group rounded-2xl border border-violet-100 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-semibold text-gray-900 group-hover:text-violet-800">{paper.title}</h3>
                <p className="mt-1 text-sm text-gray-500">{paper.year_ec} E.C. · {paper.question_count} image questions</p>
              </div>
              <Crown className="h-4 w-4 shrink-0 text-amber-500" />
            </div>
            <p className="mt-3 text-xs font-medium">
              <span className="text-emerald-700">{paper.free_count} free preview</span>
              <span className="mx-2 text-gray-300">·</span>
              <span className="text-amber-700">Premium access</span>
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
