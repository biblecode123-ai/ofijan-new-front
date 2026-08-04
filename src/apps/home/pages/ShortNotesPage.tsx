"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { apiClient } from "@shared/lib/apiClient";
import {
  FileText,
  Search,
  StickyNote,
  Lightbulb,
  AlertTriangle,
  Check,
  BookOpen,
  ArrowRight,
  Layers,
} from "lucide-react";

interface NoteTopic {
  id: number;
  category: string;
  path: string;
  title: string;
  points: string[];
  tip?: string;
  warning?: string;
}

// ... NoteTopic interface ...

export default function ShortNotesPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [notes, setNotes] = useState<NoteTopic[]>([]);
  const [loading, setLoading] = useState(true);

  const categories = useMemo(() => ["All", ...new Set(notes.map((n) => n.category))], [notes]);

  useEffect(() => {
    async function loadNotes() {
      setLoading(true);
      try {
        const profileRes = await apiClient.student.getProfile();
        const deptId = profileRes.data.department_id;
        
        const res = await apiClient.studyMaterials.getShortNotes({ department_id: deptId });
        
        // Map backend response to NoteTopic interface
        const fetchedNotes = res.data.data.map((m: any) => ({
          id: m.id,
          category: m.course?.name || 'General',
          path: `/study-materials/${m.id}`,
          title: m.title,
          points: m.content ? m.content.split('\n') : [],
        }));
        setNotes(fetchedNotes);
      } catch (error) {
        console.error("Failed to fetch short notes:", error);
      } finally {
        setLoading(false);
      }
    }
    loadNotes();
  }, []);

  const filtered = notes.filter((n) => {
    const matchesCategory = category === "All" || n.category === category;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      n.title.toLowerCase().includes(q) ||
      n.category.toLowerCase().includes(q) ||
      n.points.some((p) => p.toLowerCase().includes(q));
    return matchesCategory && matchesQuery;
  });

  return (
    <div className="min-h-screen bg-gray-50 pb-16">
      {/* Hero */}
      <div className="bg-gradient-to-br from-primary via-[#594fb6] to-indigo-700 text-white pt-12 pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-sm font-semibold text-white/70 mb-3">
            <StickyNote className="w-4 h-4" />
            Fast Revision
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold mb-4">Short Notes</h1>
          <p className="text-lg text-white/80 max-w-2xl">
            Bite-sized, high-yield revision notes for every exam category — perfect for the day
            before the test or a quick refresh between sessions.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8">
        {/* Search & filters */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 flex flex-col md:flex-row gap-5 items-center justify-between mb-12">
          <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 no-scrollbar">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-all ${
                  category === cat
                    ? "bg-primary text-white shadow-lg shadow-primary/25"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="relative w-full md:w-80">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search notes..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
            />
          </div>
        </div>

        {/* Notes grid */}
        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {filtered.map((note) => (
              <div
                key={note.id}
                className="bg-white rounded-3xl shadow-sm hover:shadow-xl transition-all duration-300 border border-gray-100 overflow-hidden group"
              >
                <div className="px-8 pt-7 pb-5 border-b border-gray-50 flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:scale-110 group-hover:rotate-3 transition-transform">
                      <FileText className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                        {note.category}
                      </span>
                      <h2 className="text-xl font-extrabold text-gray-900">{note.title}</h2>
                    </div>
                  </div>
                  <Layers className="w-5 h-5 text-gray-300" />
                </div>

                <div className="px-8 py-6">
                  <ul className="space-y-3">
                    {note.points.map((point, i) => (
                      <li key={i} className="flex gap-3">
                        <Check className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                        <span className="text-sm text-gray-700 leading-relaxed">{point}</span>
                      </li>
                    ))}
                  </ul>

                  {note.tip && (
                    <div className="mt-5 flex gap-3 p-3.5 rounded-xl bg-amber-50 border border-amber-100">
                      <Lightbulb className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                      <p className="text-xs text-amber-700 font-medium leading-relaxed">{note.tip}</p>
                    </div>
                  )}
                  {note.warning && (
                    <div className="mt-5 flex gap-3 p-3.5 rounded-xl bg-red-50 border border-red-100">
                      <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                      <p className="text-xs text-red-700 font-medium leading-relaxed">{note.warning}</p>
                    </div>
                  )}
                </div>

                <div className="px-8 py-4 bg-gray-50/80 flex items-center justify-between">
                  <span className="text-xs text-gray-500 font-medium flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" />
                    {note.points.length} key points
                  </span>
                  <Link
                    href={note.path}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
                  >
                    Practice {note.category} <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-24 bg-white rounded-3xl border border-dashed border-gray-200">
            <StickyNote className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">No notes found</h2>
            <p className="text-gray-600">Try a different search or category.</p>
          </div>
        )}
      </div>
    </div>
  );
}
