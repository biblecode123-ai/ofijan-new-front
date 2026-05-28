"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { GraduationCap, Building2, PenTool, Award } from 'lucide-react';
import { apiClient } from '@shared/lib/apiClient';
import Loader from '@shared/components/Loader';
import SearchBar from '@shared/components/SearchBar';
import { useTrafficTracker } from '@shared/hooks/useTraffic';

const iconMap: Record<string, any> = {
  'grade-6': <GraduationCap className="w-8 h-8" />,
  'grade-8': <GraduationCap className="w-8 h-8" />,
  'grade-12-natural': <GraduationCap className="w-8 h-8" />,
  'grade-12-social': <GraduationCap className="w-8 h-8" />,
  'coc': <Building2 className="w-8 h-8" />,
  'exit-exam': <PenTool className="w-8 h-8" />,
  'exit-exams': <PenTool className="w-8 h-8" />,
  'gat': <Award className="w-8 h-8" />,
  'job-exam': <Award className="w-8 h-8" />,
  'job-exams': <Award className="w-8 h-8" />,
  'default': <Award className="w-8 h-8" />
};

const getCategorySlug = (name: string) => {
  return name.toLowerCase().replace(/\s+/g, '-').replace(/exams?$/, '').replace(/-$/, '');
};

// Fallback mock categories when API is unavailable
const mockCategories = [
  { id: 2, name: 'Grade 8', slug: 'grade-8', description: 'Excel in your Grade 8 exam with targeted practice and study materials.' },
  { id: 31, name: 'Grade 12 Natural', slug: 'grade-12-natural', description: 'Comprehensive preparation for Grade 12 Natural Sciences exit exams.' },
  { id: 32, name: 'Grade 12 Social', slug: 'grade-12-social', description: 'Comprehensive preparation for Grade 12 Social Sciences exit exams.' },
  { id: 4, name: 'COC', slug: 'coc', description: 'Center of Competency exams for technical and vocational education.' },
  { id: 5, name: 'Exit Exam', slug: 'exit-exam', description: 'University exit exams and graduation assessments.' }
];

// Only these categories should appear in exams submenu
const ALLOWED_SLUGS = ['grade-8', 'grade-12-natural', 'grade-12-social', 'coc', 'exit-exam'];

// Map for splitting Grade 12 into subcategories
const GRADE12_MAP = {
  'Grade 12': [
    { id: 301, name: 'Grade 12 Natural', type: 'Natural', description: 'Comprehensive preparation for Grade 12 Natural Sciences exit exams.' },
    { id: 302, name: 'Grade 12 Social', type: 'Social', description: 'Comprehensive preparation for Grade 12 Social Sciences exit exams.' }
  ]
};

// Define category interface for type safety
interface Category {
  id?: number;
  name?: string;
  slug?: string;
  description?: string;
  type?: string;
}

const ExamsCategoriesPage: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  
  useTrafficTracker('exam');

   useEffect(() => {
     const fetchCategories = async () => {
       try {
         // Use index API for public category listing
         const res = await apiClient.index.getCategories();
         const data = res.data as Category[] || [];
         
        // Process categories: filter allowed ones and split Grade 12
        const processedCategories: Category[] = [];
        
        // Allowed slugs (including Grade 6, Grade 8, Grade 12 streams, COC, Exit Exams, GAT, Job Exams)
        const ALLOWED_SLUGS = [
          'grade-6', 'grade-8', 'grade-12', 'grade-12-natural', 'grade-12-social', 
          'coc', 'exit-exam', 'exit-exams', 'gat', 'job-exam', 'job-exams'
        ];
        
        let grade12Processed = false;
        
        for (const cat of data) {
          const catName = (cat.name || '').toLowerCase();
          const slug = (cat.slug || getCategorySlug(cat.name || '')).toLowerCase();
          
          // Mark as processed if we encounter an explicit stream category from API
          if (slug.includes('grade-12-natural') || slug.includes('grade-12-social')) {
            grade12Processed = true;
          }

          // Skip disallowed categories
          if (!ALLOWED_SLUGS.includes(slug)) {
            // Check if this is a generic Grade 12 variant that needs splitting
            if (catName.includes('grade') && catName.includes('12') && !grade12Processed) {
              processedCategories.push(...(GRADE12_MAP['Grade 12'] || []));
              grade12Processed = true;
            }
            continue;
          }
          
          // If we find the base Grade 12 entry, split it only if not already handled
          if (slug === 'grade-12') {
            if (!grade12Processed) {
              processedCategories.push(...(GRADE12_MAP['Grade 12'] || []));
              grade12Processed = true;
            }
            continue;
          }
          
          processedCategories.push(cat);
        }
         
         // If no categories from API, use mock
         if (processedCategories.length === 0) {
           setCategories(mockCategories);
         } else {
           setCategories(processedCategories);
         }
       } catch (err) {
          console.warn('API unavailable, using mock categories');
          setCategories(mockCategories);
       } finally {
          setLoading(false);
       }
     };
     fetchCategories();
  }, []);

  // Helper to get proper slug for filtered categories
  const getCategorySlugWithSplit = (cat: Category) => {
    // Use explicit slug if available
    if (cat.slug) return cat.slug.toLowerCase();
    // Special handling for split Grade 12 categories
    if (cat.name?.includes('Grade 12')) {
      const typePart = cat.type || (cat.name.includes('Natural') ? 'natural' : cat.name.includes('Social') ? 'social' : '');
      return `grade-12-${typePart}`.toLowerCase();
    }
    // Default slug generation
    return getCategorySlug(cat.name || '');
  };

   if (loading) return <Loader />;

   return (
     <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Exam Categories</h1>
          <p className="text-xl text-gray-600">Choose a category to start your preparation</p>
        </div>

        <div className="max-w-2xl mx-auto mb-10">
          <SearchBar />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
           {categories.map((cat) => {
             const slug = getCategorySlugWithSplit(cat);
             const icon = iconMap[slug] || iconMap['default'];
            
            return (
              <Link 
                key={cat.id || cat.name} 
                href={`/exams/${slug}`}
                className="bg-white rounded-2xl p-8 shadow-sm hover:shadow-md transition-all border border-gray-100 hover:border-primary group"
              >
                <div className="w-16 h-16 bg-primary/5 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform text-primary">
                  {icon}
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-primary">
                  {cat.name}
                </h3>
                <p className="text-gray-500 text-sm line-clamp-2">
                  {cat.description || `Explore ${cat.name} exams and practice questions.`}
                </p>
              </Link>
            );
          })}
        </div>
    </div>
  );
};

export default ExamsCategoriesPage;


