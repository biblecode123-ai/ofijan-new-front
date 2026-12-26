export type CategoryIconKey =

  | "book"

  | "pen"

  | "graduation"

  | "briefcase"

  | "globe"

  | "file"

  | "building";



export interface HomeCategory {

  id: string | number;

  name: string;

  slug: string;

  description: string;

  exam_count: number;

  attempt_count: number;

  total_questions: number;

  avg_duration: number;

  iconKey: CategoryIconKey;

  is_premium: boolean;

  is_real_exam: boolean;

}



export interface HomeExam {

  id: string | number;

  exam_title?: string;

  name?: string;

  title?: string;

  category: string;

  category_id?: string | number;

  topic?: string;

  totalQuestions?: number;

  total_time?: number;

  duration?: number;

  hasGamingMode?: boolean;

  isPremium?: boolean;

  /** Ethiopian-calendar year label ("2012", "2013 E.C.") for the card badge. */

  academicYear?: string | null;

  is_premium?: boolean;

  department_id?: string | number | null;

  /** Number of times this exam has been attempted (drives "Featured / most attempted" ranking). */
  attempts?: number;

  /** Quiz Engine fields */
  status?: 'available' | 'not_started' | 'in_progress' | 'completed' | 'expired';
  expires_at?: string;
}



/** A published student review about the Exit Exam or GAT (see publicTestimonials.ts). */
export type HomeTestimonial = import("@shared/lib/publicTestimonials").PublicTestimonial;



export interface HomeDepartment {

  id: string | number;

  name: string;

  college?: { name?: string };

  exams_count: number;

  category_id?: string | number;

  exam_category_id?: string | number;

  category_slug?: string;

  /** Precomputed from the department's exams so raw exam objects never cross the RSC boundary. */

  category_name: string | null;

}



export interface HomePost {

  id: number;

  title: string;

  slug: string;

  excerpt: string;

  featured_image?: string;

  published_at: string;

}



export interface HomeScholarship {

  id: number;

  title: string;

  description: string;

  deadline: string;

  type: string;

  amount?: string;

}



export interface HomepageStats {
  examCount: number;
  categoryCount: number;
  questionCount: number;
  studentCount: number;
  departmentCount: number;
  exitExamDepartmentCount: number;
  exitExamQuestionCount: number;
  gatDepartmentCount: number;
  gatQuestionCount: number;
}

/** Stats block from GET /api/v1/platform-stats */
export interface PlatformStatsPayload {
  total_exams?: number;
  total_questions?: number;
  total_categories?: number;
  total_students?: number;
  total_departments?: number;
  exit_exam_departments?: number;
  exit_exam_questions?: number;
  gat_providers?: number;
  gat_questions?: number;
}

export interface HomepageViewModel {

  categories: HomeCategory[];

  exams: HomeExam[];

  posts: HomePost[];

  scholarships: HomeScholarship[];

  testimonials: HomeTestimonial[];

  departments: HomeDepartment[];

  stats: HomepageStats;

}

