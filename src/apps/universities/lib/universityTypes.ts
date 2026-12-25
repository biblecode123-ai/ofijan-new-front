export interface University {
  id: number;
  name: string;
  /** Amharic name, as recorded by the backend. */
  name_am?: string;
  slug: string;
  short_name?: string;
  description?: string;
  history?: string;
  mission?: string;
  vision?: string;
  general_notes?: string;
  institution_type: 'public' | 'private';
  generation?: string;
  logo?: string;
  cover_image?: string;
  established_year?: number;
  city?: string;
  region?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  website?: string;
  email?: string;
  phone?: string;
  /** Secondary contact number, when supplied by the university directory. */
  phone_alternative?: string;
  distance_from_addis?: number;
  travel_time?: string;
  average_rating?: number;
  total_reviews?: number;
  rating_5_count?: number;
  rating_4_count?: number;
  rating_3_count?: number;
  rating_2_count?: number;
  rating_1_count?: number;
  campuses_count?: number;
  programs_count?: number;
  students_on_ofijan?: number;
  study_plans_count?: number;
  exam_attempts_count?: number;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
  campuses?: Campus[];
  programs?: UniversityProgram[];
  travel_route?: TravelRoute;
  social_media?: SocialMedia;
  reviews?: UniversityReview[];
  related_universities?: University[];
}

export interface UniversityProgram {
  id: number;
  university_id: number;
  campus_id?: number | null;
  name: string;
  college?: string;
  degree_level?: string;
  duration_years?: number | null;
  description?: string;
  admission_requirements?: string;
  is_active?: boolean;
}

export interface Campus {
  id: number;
  university_id: number;
  name: string;
  city?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  description?: string;
  facilities?: string;
  map_url?: string;
  created_at?: string;
  updated_at?: string;
}

export interface TravelRoute {
  id: number;
  university_id: number;
  distance_from_addis?: number;
  travel_time?: string;
  transportation_types?: string;
  major_transit_cities?: string;
  estimated_cost?: number;
  best_travel_option?: string;
  travel_tips?: string;
  created_at?: string;
  updated_at?: string;
}

export interface SocialMedia {
  id: number;
  university_id: number;
  website?: string;
  facebook?: string;
  telegram?: string;
  tiktok?: string;
  instagram?: string;
  youtube?: string;
  linkedin?: string;
  created_at?: string;
  updated_at?: string;
}

export interface UniversityReview {
  id: number;
  university_id: number;
  user_id: number;
  rating: number;
  title: string;
  review: string;
  is_edited?: boolean;
  helpful_count?: number;
  created_at: string;
  updated_at?: string;
  user?: {
    id: number;
    name: string;
    avatar?: string;
  };
}

export interface UniversityListResponse {
  data: University[];
  meta?: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface UniversityDetailResponse {
  data: University;
}

export interface ReviewsResponse {
  data: UniversityReview[];
  meta?: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
  average_rating?: number;
  total_reviews?: number;
  rating_distribution?: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
}

export interface ReviewFormData {
  rating: number;
  title: string;
  review: string;
}

export interface UniversityFilters {
  search?: string;
  institution_type?: 'all' | 'public' | 'private';
  rating?: number;
  sort?: 'name' | 'rating' | 'distance' | 'newest' | 'oldest';
  region?: string;
  city?: string;
}
