/**
 * API Type Definitions
 * Based on Ofijan Backend API Analysis
 */

// ==================== AUTHENTICATION ====================

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterUserData {
  name: string;
  email: string;
  password: string;
  telegram_username?: string;
  // telegram_chat_id removed (audit F-3): chat IDs are only ever set by the
  // verified bot link flow, never by client-supplied registration data.
}

export interface User {
  id: number;
  name: string;
  email: string;
  role?: 'student' | 'teacher' | 'encoder' | 'admin';
  is_active?: boolean;
  preferences?: string[];
  must_change_password?: boolean;
  telegram_username?: string;
  premium_expires_at?: string;
  phone_number?: string;
  department?: string;
  department_name?: string;
  department_id?: number;
  university?: string;
  university_name?: string;
  university_id?: number;
  exam_category_id?: number;
  student_exam_preferences?: unknown;
  created_at?: string;
}

export interface Student {
  id: string;
  name: string;
  email: string;
  totalExams: number;
  averageScore: number;
  gamingPoints: number;
  rank: number;
  isPremium: boolean;
  preferences?: string[];
}

export interface AuthResponse {
  success: boolean;
  user: User;
  token: string;
  token_type: 'Bearer';
  must_change_password?: boolean;
}

/** Telegram identity as exposed by UserResource / auth endpoints. */
export interface TelegramIdentity {
  telegram_user_id: string;
  username?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  photo_url?: string | null;
  linked_at?: string | null;
}

/** Fields added to the auth user payload by the Telegram/email-verification work. */
export interface AuthExtras {
  email_verified?: boolean;
  email_verified_at?: string | null;
  telegram_linked?: boolean;
  telegram?: TelegramIdentity | null;
  /** False = social sign-up (Telegram/Google) that never chose a password —
   *  the profile UI offers the "set your password" recovery flow. */
  has_password?: boolean;
  /** True = a Google identity is linked — an alternative recovery method for
   *  the Telegram unlink guard (password OR Google keeps you signed in). */
  google_linked?: boolean;
}

export interface UpdateProfileData {
  name?: string;
  email?: string;
  phone_number?: string;
  bio?: string;
  telegram?: string;
  telegram_username?: string;
  preferences?: string[];
  preferredCategories?: string[];
  preferred_categories?: string[];
  /** Academic info – confirmed against the live backend: PUT /profile accepts these */
  department_id?: number | string | null;
  university_id?: number | string | null;
  exam_category_id?: number | string | null;
  /** Legacy cleanup: nulled out when a valid university_id is saved, so a stale
   *  college id held by the backend can't resurface from another code path. */
  college_id?: number | string | null;
  department?: string | null;
  department_name?: string | null;
  university?: string | null;
  university_name?: string | null;
}

// ==================== EXAMS ====================

export interface ExamCategory {
  id: number;
  name: string;
  category_name?: string;
  description?: string;
  slug?: string;
  is_active?: boolean;
  posts_count?: number;
}

export interface Exam {
  id: number;
  exam_title: string;
  name?: string; // mapped from exam_title
  description?: string;
  total_time: number;
  duration?: number; // mapped from total_time
  category?: ExamCategory;
  category_id?: number;
  question_count?: number;
  totalQuestions?: number; // mapped
  questions_count?: number;
  is_active?: boolean;
  is_premium?: boolean;
  password?: string;
  exam_type?: string;
  pass_mark?: number;
  hasGamingMode?: boolean;
  created_at?: string;
  createdBy?: User;
}

export interface QuestionOption {
  id: number;
  option_text: string;
  option_label?: string;
  is_correct?: boolean;
}

export interface Question {
  id: number;
  question_text: string;
  question?: string; // mapped
  question_type: 'multiple_choice' | 'true_false' | 'essay' | 'blank' | 'matching' | 'mcq';
  type?: string; // mapped
  options?: QuestionOption[];
  topic?: {
    id: number;
    topic_name: string;
  };
  passage?: {
    id: number;
    title: string;
    content: string;
  };
  points?: number;
  explanation?: string;
  answer?: string;
  approved?: boolean;
  order_number?: number;
  examId?: string;
  correctAnswer?: number;
}

export interface ExamQuestionItem {
  id: number;
  order_number: number;
  points: number;
  question: Question;
}

export interface ExamWithQuestions {
  exam: Exam;
  questions: ExamQuestionItem[];
  limit_info?: {
    question_limit: number;
    total_questions: number;
    showing_questions: number;
    has_limit: boolean;
    message: string;
  };
  remaining_attempts?: number;
}

// ==================== EXAM ATTEMPTS ====================

export type ExamMode = 'study' | 'test' | 'gaming';
export type AttemptStatus = 'started' | 'in_progress' | 'completed' | 'expired' | 'abandoned';

export interface ExamAttempt {
  id: number;
  exam_id: number;
  user_id?: number;
  student_id?: number;
  start_time: string;
  end_time?: string;
  status: AttemptStatus;
  total_questions: number;
  score?: number;
  correct_answers?: number;
  wrong_answers?: number;
  skipped_answers?: number;
  time_taken?: number;
  exam_mode_id?: number;
  mode?: ExamMode;
  exam?: Exam;
  studentAnswers?: StudentAnswer[];
}

export interface StartAttemptRequest {
  mode?: ExamMode;
  password?: string;
}

export interface StartAttemptResponse {
  attempt: {
    id: number;
    exam_id: number;
    total_questions: number;
    status: AttemptStatus;
    exam_mode_id?: number;
    mode?: ExamMode;
    start_time: string;
  };
  remaining_attempts: number;
  access_info: {
    question_limit: number;
    questions_accessible: number;
    total_questions: number;
  };
}

export interface StudentAnswer {
  id?: number;
  attempt_id: number;
  question_id: number;
  selected_option?: string;
  selected_option_id?: number;
  answer_text?: string;
  is_correct?: boolean;
  points?: number;
  answered_at?: string;
}

export interface SubmitAnswerRequest {
  attempt_id: number;
  question_id: number;
  selected_option?: string;
  selected_option_id?: number;
  answer_text?: string;
  /** Seconds spent on this question — powers the results avg-time metric. */
  time_taken_seconds?: number;
}

export interface SubmitAnswerResponse {
  message: string;
  feedback?: {
    is_correct: boolean;
    correct_answer: string;
    explanation: string;
    points_earned: number;
    total_points: number;
  };
  answer?: StudentAnswer;
}

export interface SubmitExamRequest {
  answers: {
    question_id: number;
    selected_option_id?: number;
    answer_text?: string;
  }[];
  time_taken?: number;
}

export interface SubmitExamResponse {
  message: string;
  result: {
    score: number;
    correct_answers: number;
    wrong_answers: number;
    skipped_answers: number;
    total_questions: number;
  };
  remaining_attempts?: number;
}

// ==================== DASHBOARD & STATS ====================

export interface DashboardStats {
  total_exams_taken?: number;
  totalExamsTaken?: number;
  average_score?: number;
  averageScore?: number;
  time_spent?: string;
  timeSpent?: string;
  rank?: string | number;
  current_rank?: number;
  active_students?: number;
  total_active_students?: number;
}

export interface StudentDashboard {
  stats: DashboardStats;
  recent_attempts?: ExamAttempt[];
  recommended_exams?: Exam[];
}

// ==================== SCHOLARSHIPS ====================

export interface ScholarshipType {
  id: number;
  name: string;
  type_name?: string; // some backend endpoints use this
  description?: string;
}

export interface Scholarship {
  id: number;
  title: string;
  description: string;
  deadline: string;
  application_deadline?: string; // backend often uses this
  application_link: string;
  scholarship_type?: ScholarshipType;
  scholarship_type_id?: number;
  type?: {
    id: number;
    type_name: string;
  };
  country?: string;
  target_countries?: string;
  amount?: number;
  currency?: string;
  education_level?: string;
  requirements?: string;
  benefits?: string;
  is_active?: boolean;
  status?: string;
  created_by?: User;
  urgency_level?: 'low' | 'medium' | 'high' | 'critical' | 'expired';
  is_expired?: boolean;
  is_upcoming_deadline?: boolean;
  days_until_deadline?: number;
  amount_formatted?: string;
  image_url?: string;
}

// ==================== BLOG/POSTS ====================

export interface Post {
  id: number;
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  author?: User;
  created_at: string;
  updated_at?: string;
  is_featured?: boolean;
  media?: PostMedia[];
  likes_count?: number;
  comments_count?: number;
  is_liked?: boolean;
}

export interface PostMedia {
  id: number;
  media_url: string;
  media_type?: 'image' | 'video' | 'document';
  url?: string; // fallback
  caption?: string;
  order?: number;
}

export interface Comment {
  id: number;
  comment: string;
  content?: string; // fallback
  user?: User;
  created_at: string;
  replies?: Comment[];
}

// ==================== LEADERBOARD ====================

export interface LeaderboardEntry {
  id: string;
  rank: number;
  name: string;
  points: number;
  badge?: string;
  user?: User;
  score?: number;
}

// ==================== NOTIFICATIONS ====================

export interface Notification {
  id: number;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
  type?: string;
}

// ==================== PAYMENTS & SUBSCRIPTIONS ====================

export interface Plan {
  id: number;
  name: string;
  description?: string;
  price: string;
  currency?: string;
  duration_days: number;
  features?: string[];
  is_active: boolean;
}

export interface PaymentAccount {
  id: number;
  name: string;
  account_number: string;
  account_holder_name: string;
  bank_name: string;
  account_type: 'bank' | 'telebirr' | 'mobile_money' | 'other';
  instructions: string;
  qr_code?: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface PaymentProofSubmission {
  plan_id: number;
  amount: string;
  transaction_id: string;
  payment_method: string;
  screenshot: File;
  notes?: string;
}

export interface Payment {
  id: number;
  user_id: number;
  plan_id: number;
  amount: string;
  transaction_id: string;
  payment_method: string;
  payment_flow?: 'chapa_gateway' | 'manual_review';
  payment_state?: 'awaiting_chapa_confirmation' | 'paid' | 'awaiting_admin_review' | 'rejected';
  requires_admin_review?: boolean;
  screenshot: string;
  notes?: string;
  status: 'pending' | 'approved' | 'rejected';
  admin_id?: number;
  created_at: string;
  plan?: Plan;
}

export interface PaymentHistoryResponse {
  payments: {
    data: Payment[];
    current_page: number;
    per_page: number;
    total: number;
  };
}

export interface PaymentInitiateRequest {
  plan_id: number;
}

export interface PaymentInitiateResponse {
  message: string;
  payment: {
    id: number;
    user_id: number;
    plan_id: number;
    amount: string;
    status: string;
  };
  plan: Plan;
}

export interface PaymentData {
  plan_id?: number;
  amount?: number;
  payment_method?: string;
  payment_type?: string;
  exam_id?: number;
  callback_url?: string;
}

export interface Subscription {
  id: number;
  plan?: Plan;
  status: 'active' | 'expired' | 'cancelled' | 'pending';
  start_date?: string;
  end_date?: string;
}

// ==================== ACTIVITY LOGS ====================

export interface ActivityLog {
  id: number;
  activity_type: string;
  description: string;
  reference_id?: number;
  metadata?: Record<string, unknown>;
  created_at: string;
}

// ==================== FEEDBACK ====================

export interface FeedbackData {
  title?: string;
  description?: string;
  comment?: string;
  message?: string;
  category?: string;
  feedback_type?: string;
  rating?: number;
  examId?: number;
  exam_id?: number;
  user_id?: number;
  status?: string;
}

// ==================== MESSAGING ====================

export interface MessageData {
  recipient_id?: number;
  content: string;
  subject?: string;
}

export interface TutorMessage {
  id: number;
  sender?: User;
  recipient?: User;
  content: string;
  is_read: boolean;
  created_at: string;
}

// ==================== API RESPONSES ====================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  code?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  current_page?: number;
  last_page?: number;
  per_page?: number;
  total?: number;
  pagination?: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

// ==================== STUDENT DASHBOARD SPECIFIC ====================

export interface StudentPerformanceStats {
  total_exams_taken: number;
  total_exams_taken_this_month?: number;
  average_score: number;
  highest_score?: number;
  lowest_score?: number;
  total_time_spent_minutes: number;
  correct_answers_count: number;
  wrong_answers_count: number;
  skipped_answers_count: number;
  accuracy_rate: number;
  improvement_rate?: number;
  current_rank?: number;
  total_students?: number;
  percentile?: number;
}

export interface TopicPerformance {
  topic_id: number;
  topic_name: string;
  total_questions: number;
  correct_answers: number;
  accuracy_rate: number;
  average_time_per_question?: number;
  strength_level: 'strong' | 'moderate' | 'weak';
}

export interface QuestionTypeAnalysis {
  question_type: string;
  total_attempted: number;
  correct_count: number;
  accuracy_rate: number;
  average_time_seconds?: number;
}

export interface StudentExamPreference {
  id: number;
  category_id: number;
  category?: ExamCategory;
  department_id?: number;
  preferred_difficulty?: 'easy' | 'medium' | 'hard' | 'mixed';
  preferred_topics?: number[];
  preferred_time_limit?: number;
  notification_settings?: {
    email?: boolean;
    push?: boolean;
    telegram?: boolean;
  };
}

export interface StudyMaterial {
  id: number;
  title: string;
  description?: string;
  file_path: string;
  material_type: 'pdf' | 'video' | 'audio' | 'document';
  category?: string;
  download_count?: number;
  is_active: boolean;
  created_at: string;
}

export interface DailyQuiz {
  id: number;
  title: string;
  exam_title?: string; // Alias for compatibility
  name?: string; // Alias for compatibility
  description?: string;
  quiz_date: string;
  total_questions: number;
  time_limit_minutes: number;
  is_active: boolean;
  category_id?: number;
}

export interface DailyQuizAnswer {
  id: number;
  daily_quiz_id: number;
  question_id: number;
  selected_option_id?: number;
  answer_text?: string;
  is_correct?: boolean;
  points_earned?: number;
  answered_at: string;
}

export interface ChallengeQuestion {
  question: Question;
  difficulty_level: 'easy' | 'medium' | 'hard';
  recommended_reason: string;
  previous_attempts?: {
    was_correct: boolean;
    attempt_count: number;
  };
}

export interface StudentActivitySummary {
  total_logins_this_week: number;
  total_logins_this_month: number;
  exams_completed_today: number;
  exams_completed_this_week: number;
  study_time_today_minutes: number;
  study_time_this_week_minutes: number;
  current_streak_days: number;
  longest_streak_days: number;
  last_activity_at: string;
}

export interface TutorProfile {
  id: number;
  user_id: number;
  user?: User;
  bio: string;
  subjects: string[];
  hourly_rate: number;
  currency?: string;
  education_level?: string;
  experience_years?: number;
  is_verified: boolean;
  rating_average?: number;
  total_reviews?: number;
  availability_schedule?: Record<string, string[]>;
}

export interface TemplateDownload {
  id: number;
  template_id: number;
  template?: {
    id: number;
    title: string;
    thumbnail?: string;
    category?: string;
  };
  downloaded_at: string;
}

export interface StudentDashboardData {
  user: User;
  stats: StudentPerformanceStats;
  recent_attempts: ExamAttempt[];
  recommended_exams: Exam[];
  topic_performance: TopicPerformance[];
  question_type_analysis: QuestionTypeAnalysis[];
  activity_summary: StudentActivitySummary;
  unread_notifications_count: number;
  subscription_status: {
    is_active: boolean;
    plan_name?: string;
    expires_at?: string;
    days_remaining?: number;
  };
  daily_quiz_available: boolean;
  challenge_questions: ChallengeQuestion[];
}

// ==================== ERROR CODES ====================

export type ApiErrorCode =
  | 'QUIZ_REQUIRES_LOGIN'
  | 'QUIZ_REQUIRES_PREMIUM'
  | 'GAMING_REQUIRES_LOGIN'
  | 'GAMING_REQUIRES_PREMIUM'
  | 'PASSWORD_REQUIRED'
  | 'EXAM_LIMIT_EXCEEDED'
  | 'ATTEMPT_ALREADY_EXISTS'
  | 'EXAM_ALREADY_COMPLETED';

export type AdType = 'banner' | 'popup' | 'video' | 'text';
/** Legacy placement names, still returned on every item for old clients. */
export type AdPlacement = 'header' | 'sidebar' | 'footer' | 'content';
export type AdCategory = 'scholarship' | 'internship' | 'job' | 'event' | 'training' | 'workshop' | 'course' | 'book' | 'announcement' | 'promotion' | 'general';
export type AdChannel = 'website' | 'android';

/** Website placement keys (backend `ads:seed-placements`). */
export type AdPlacementKey =
  | 'site_footer_banner'
  | 'site_sticky_footer'
  | 'site_popup'
  | 'site_floating'
  | 'homepage_top'
  | 'homepage_middle'
  | 'homepage_bottom'
  | 'exit_exam_banner'
  | 'gat_banner'
  | 'department_banner'
  | 'blog_sidebar';

export interface AdMediaItem {
  id: number;
  url: string;
  image_url: string;
  media_type: 'image' | 'video';
  caption: string | null;
  sort_order: number;
}

/**
 * One served ad from `GET /ads/active/{placement}` (API contract v1).
 * Campaign items have a string id (`c<creative_id>`) and a tracking token;
 * legacy ads keep their numeric id.
 */
export interface AdItem {
  id: string | number;
  source: 'campaign' | 'legacy';
  campaign_id: number | null;
  creative_id: number | null;
  legacy_ad_id: number | null;
  placement: AdPlacement;
  placement_key: string;
  title: string;
  description: string | null;
  ad_type: AdType;
  media_type: 'image' | 'video' | 'text';
  media_url: string | null;
  thumbnail_url: string | null;
  alt_text: string | null;
  /** https only; null when the ad has no destination. */
  click_url: string | null;
  cta_text: string | null;
  /** Advertiser company name ("Sponsored by …"). */
  sponsor_name: string | null;
  start_date: string | null;
  expiration_date: string | null;
  is_active: boolean;
  is_slideshow: boolean;
  slideshow_timer: number;
  slideshow_enabled: boolean;
  slideshow_duration_seconds: number;
  media: AdMediaItem[];
  has_multiple_media: boolean;
  media_count: number;
  /** Required for campaign events. */
  tracking_token: string | null;
  display: { aspect_ratio: string; width: number | null; height: number | null };
}

/**
 * Older listing pages (opportunities) still read a few fields the v1
 * delivery API no longer promises. They are optional and may be absent.
 */
export interface Ad extends AdItem {
  category?: AdCategory;
  created_at?: string;
  priority?: number;
  click_count?: number;
}

export interface AdTrackBody {
  tracking_token?: string;
  placement?: string;
  channel?: AdChannel;
  idempotency_key?: string;
}

export interface ApiError {
  success: false;
  message: string;
  error?: string;
  code?: ApiErrorCode;
  require_login?: boolean;
  require_premium?: boolean;
  limit?: number;
  remaining_attempts?: number;
}

// ==================== STUDY PLAN ====================
// Mirrors routes/api/v1/study-plan.php & routes/api/legacy.php

export type StudyPlanStatus = "active" | "paused" | "completed" | "archived";
export type StudyPlanTaskStatus = "pending" | "in_progress" | "completed" | "skipped" | "missed" | "unscheduled";

export interface StudyPlanTarget {
  id: number | string;
  study_plan_id?: number | string;
  target_type?: "course" | "chapter" | "topic" | "sub_topic";
  course_id?: number | string | null;
  chapter_id?: number | string | null;
  topic_id?: number | string | null;
  sub_topic_id?: number | string | null;
  course?: { id: number | string; name?: string; code?: string } | null;
  chapter?: { id: number | string; name?: string } | null;
  topic?: { id: number | string; name?: string } | null;
  subTopic?: { id: number | string; name?: string; topic_id?: number | string | null } | null;
  created_at?: string;
  updated_at?: string;
}

export interface StudyPlanAvailability {
  id: number | string;
  study_plan_id?: number | string;
  day_of_week?: number;
  start_time?: string;
  end_time?: string;
  created_at?: string;
  updated_at?: string;
}

export interface StudyPlan {
  id: number | string;
  student_id?: number | string;
  student_name?: string;
  student_email?: string;
  blueprint_id?: number | string | null;
  department_id?: number | string | null;
  department_name?: string;
  department?: string;
  title?: string;
  name?: string;
  description?: string;
  goal_type?: string;
  purpose?: string;
  purpose_label?: string;
  exam_type?: string;
  stream?: string | null;
  exam_date?: string | null;
  target_exam_date?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  daily_hours?: number;
  daily_study_goal?: number;
  daily_goal_minutes?: number;
  duration_days?: number;
  target_study_days?: number;
  status?: StudyPlanStatus;
  status_label?: string;
  institution?: string;
  university_name?: string;
  progress_percentage?: number | string;
  overall_progress?: number;
  progress?: number;
  total_tasks?: number;
  completed_tasks?: number;
  skipped_tasks?: number;
  pending_tasks?: number;
  missed_tasks?: number;
  unscheduled_tasks?: number;
  remaining_tasks?: number;
  topics_completed?: number;
  topics_remaining?: number;
  total_topics?: number;
  questions_answered?: number;
  questions_correct?: number;
  average_score?: number;
  overall_accuracy?: number;
  accuracy?: number;
  total_study_time?: number;
  total_study_minutes?: number;
  total_study_hours?: number;
  current_streak?: number;
  est_completion?: string | null;
  last_activity?: string | null;
  selected_courses?: string[];
  selected_courses_text?: string;
  recent_activity?: {
    last_topic_studied?: string;
    last_question_attempted?: string;
    last_login?: string | null;
    last_study_session?: string | null;
  };
  learning_timeline?: {
    id: number | string;
    title: string;
    status: string;
    scheduled_date?: string | null;
    completed_at?: string | null;
  }[];
  created_at?: string;
  updated_at?: string;
  tasks?: StudyPlanTask[];
  targets?: StudyPlanTarget[];
  availabilities?: StudyPlanAvailability[];
  weekly_schedule?: Record<string, { enabled: boolean; start: string; end: string }>;
}

export interface StudyPlanNotificationPreferences {
  id?: number;
  user_id?: number;
  in_app_enabled: boolean;
  reminders_enabled: boolean;
  missed_task_enabled: boolean;
  reminder_lead_minutes: number;
  quiet_hours_start?: string | null;
  quiet_hours_end?: string | null;
}

export interface StudyPlanAdaptiveSummary {
  plan_id: number;
  department_id: number;
  curriculum_topics: number;
  assessed_topics: number;
  questions_attempted: number;
  weak_topics: Array<{
    topic_id: number;
    topic_name: string;
    chapter_name?: string | null;
    course_name?: string | null;
    accuracy: number;
    questions_attempted: number;
    correct_answers: number;
  }>;
  weak_topic_count: number;
  missed_sessions: number;
  blueprint_course_weights: Record<string, number>;
  course_readiness?: Record<string, {
    total_topics: number;
    assessed_topics: number;
    average_mastery: number | null;
    weight: number;
  }>;
  readiness: {
    status: "insufficient_evidence" | "needs_improvement" | "developing" | "strong_practice" | string;
    label: string;
    score: number | null;
    coverage_percentage: number;
    assessed_topics: number;
    total_topics: number;
    questions_attempted: number;
    /** Explicit thresholds make the "building evidence" state explainable to students. */
    evidence_sufficient?: boolean;
    minimum_questions_required?: number;
    minimum_assessed_topics_required?: number;
    readiness_percentage?: number | null;
    measured_portion_mastery?: number | null;
    assessed_blueprint_weight_percentage?: number;
    assessed_courses?: number;
    total_courses?: number;
    minimum_questions_per_course?: number;
    unassessed_courses?: string[];
    coverage?: { coverage_percentage?: number | null };
    reason: string;
  };
  learning_pace?: {
    status: "insufficient_evidence" | "early_estimate" | "personalized" | string;
    label: string;
    completed_sessions_measured: number;
    median_time_ratio: number | null;
    average_actual_minutes: number | null;
    average_planned_minutes: number | null;
    estimated_minutes_for_similar_task: number | null;
    task_type_estimates?: Record<"learn" | "practice" | "revision", {
      sample_count: number;
      median_time_ratio: number | null;
      estimated_minutes_for_similar_task: number | null;
      confidence: "higher" | "limited" | "not_enough_data" | string;
    }>;
    confidence: "higher" | "limited" | "not_enough_data" | string;
    reason: string;
  };
  /** Plan-scoped canonical mastery, Bloom and learning-gap evidence. */
  learning_evidence?: Record<string, any> | null;
  revision_insights?: {
    status: "insufficient_evidence" | "building_evidence" | "measured" | string;
    label: string;
    topics_with_practice_evidence: number;
    topics_due: number;
    recommendations: Array<{
      topic_id: number;
      topic_name: string;
      attempt_count: number;
      questions_attempted: number;
      latest_accuracy: number;
      recent_accuracy: number | null;
      interval_accuracy: number | null;
      previous_accuracy: number | null;
      accuracy_change: number | null;
      accuracy_trend: "improving" | "declining" | "stable" | "insufficient_evidence" | string;
      last_practiced_at: string | null;
      days_since_practice: number | null;
      suggested_interval_days: number;
      due: boolean;
      confidence: "higher" | "limited" | "not_enough_data" | string;
      reason: string;
    }>;
    method: string;
    is_forgetting_prediction: boolean;
  };
  mock_exam_insights?: {
    status: "insufficient_evidence" | "building_evidence" | "measured" | "not_applicable" | string;
    label: string;
    attempt_count: number;
    average_score: number | null;
    latest_score: number | null;
    score_trend: "improving" | "declining" | "stable" | "not_available" | string;
    score_change: number | null;
    timed_attempts: number;
    time_limit_adherence_percentage: number | null;
    average_time_used_percentage: number | null;
    course_performance: Record<string, {
      course_name: string;
      attempt_count: number;
      average_score: number;
      blueprint_weight: number;
    }>;
    recent_attempts: Array<{
      attempt_id: number;
      exam_title: string;
      course_name: string | null;
      score: number;
      completed_at: string | null;
      time_taken_seconds: number | null;
      time_limit_seconds: number | null;
      within_time_limit: boolean | null;
    }>;
    reason: string;
  };
}

export interface StudyPlanFeasibility {
  status: "comfortable" | "tight" | "at_risk" | "insufficient" | "needs_review" | string;
  message: string;
  assumptions?: {
    learn_minutes_per_unit?: number;
    practice_minutes_per_unit?: number;
    revision_minutes_per_unit?: number;
    capacity_buffer_percent?: number;
    timezone?: string;
  };
  curriculum_units_estimated: number;
  required_minutes_estimated: number;
  available_minutes: number;
  usable_minutes_after_buffer: number;
  capacity_ratio: number;
  exam_date?: string | null;
  last_study_date?: string | null;
  recommendation?: string;
  content_readiness?: {
    status: "ready" | "partial" | "needs_attention" | "not_assessed" | string;
    message: string;
    targets_assessed: number;
    learn_ready_count: number;
    practice_ready_count: number;
    both_ready_count: number;
    no_materials_count: number;
    no_questions_count: number;
    no_content_count: number;
    gaps: Array<{
      target_id: number;
      target_type: string;
      name: string;
      usable_materials_count: number;
      approved_practice_questions_count: number;
      learn_available: boolean;
      practice_available: boolean;
    }>;
  };
}

export interface StudyPlanTask {
  id: number | string;
  study_plan_id?: number | string;
  study_plan_target_id?: number | string | null;
  topic_id?: number | string | null;
  title?: string;
  description?: string;
  due_date?: string | null;
  status?: StudyPlanTaskStatus;
  scheduled_date?: string | null;
  scheduled_time?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  time?: string | null;
  day?: string | null;
  category?: string | null;
  task_type?: "learn" | "theory" | "practice" | "revision" | string | null;
  duration_minutes?: number | null;
  planned_minutes?: number | null;
  blueprint_weight?: number | null;
  exam_id?: number | string | null;
  material_id?: number | string | null;
  order?: number | null;
  sort_order?: number | null;
  completed_at?: string | null;
  created_at?: string;
  updated_at?: string;
  target?: StudyPlanTarget | null;
  materials?: StudyMaterial[];
}

export interface StudyPlanDashboard {
  // Backend aggregate dashboard (GET /study-plans/dashboard).
  active_study_plans?: number;
  today_tasks?: number;
  upcoming_tasks?: StudyPlanTask[];
  unread_notifications?: number;
  unscheduled_tasks?: number;

  // Legacy plan/task embeds (kept for older consumers).
  plan?: StudyPlan | null;
  active_plan?: StudyPlan | null;
  tasks?: StudyPlanTask[];
  stats?: {
    total_plans?: number;
    total_tasks?: number;
    completed_tasks?: number;
    skipped_tasks?: number;
    pending_tasks?: number;
    progress_percentage?: number | string;
    current_streak_days?: number;
    longest_streak_days?: number;
    total_study_minutes?: number;
    sessions_this_week?: number;
    [key: string]: unknown;
  };
}

export interface StudyAnalyticsOverview {
  total_study_minutes?: number;
  total_sessions?: number;
  current_streak_days?: number;
  longest_streak_days?: number;
  active_days?: number;
  completion_rate?: number | string;
  weekly_activity?: {
    date: string;
    minutes: number;
    sessions: number;
  }[];
  improvement_trend?: {
    date: string;
    accuracy: number | string;
  }[];
  [key: string]: unknown;
}

export interface StudyMasteryEntry {
  course_id?: number | string;
  course_name?: string;
  topic_id?: number | string;
  topic_name?: string;
  mastery_level?: number | string; // 0-100 or "beginner/intermediate/advanced"
  questions_attempted?: number;
  correct_answers?: number;
  accuracy?: number | string;
  [key: string]: unknown;
}

export interface StudentTopicProgress {
  id: number;
  student_id: number;
  topic_id: number;
  attempts: number;
  correct_count: number;
  mastery_score: number;
  last_studied_at?: string | null;
  created_at: string;
}

export interface Blueprint {
  id: number;
  name?: string;
  department_id: number;
  academic_year_ec: string;
  published_date?: string | null;
  compiled_by?: string | null;
  created_at?: string;
  updated_at?: string;
  themes_count?: number;
  themes?: BlueprintTheme[];
}

export interface BlueprintTheme {
  id: number;
  blueprint_id: number;
  name: string;
  theme_share_percentage: string | number;
  courses?: BlueprintCourse[];
}

export interface BlueprintCourse {
  id: number;
  blueprint_theme_id: number;
  course_id: number;
  weight_percentage: string | number;
  general_objective?: string | null;
  specific_objectives?: string[] | null;
  credit_hours?: number | null;
  course?: Course;
  /** Item distribution relation (camelCase key is preserved by Eloquent). */
  itemDistribution?: BlueprintItemDistribution | null;
  /** Legacy snake_case alias, if the backend ever serializes it that way. */
  item_distribution?: BlueprintItemDistribution | null;
  outcomes?: BlueprintOutcome[];
}

export interface BlueprintItemDistribution {
  id: number;
  blueprint_course_id: number;
  cognitive_items: number;
  attitude_items: number;
  psychomotor_items: number;
  total_items: number;
}

export interface BlueprintOutcome {
  id: number;
  blueprint_course_id: number;
  chapter_id?: number | null;
  topic_id?: number | null;
  subtopic_id?: number | null;
  objective_statement: string;
  outcome_share_percentage: string | number;
  chapter?: { id: number; name: string; order_index?: number } | null;
  topic?: { id: number; name: string; topic_name?: string; order_index?: number } | null;
  subtopic?: { id: number; name?: string; title?: string; order_index?: number } | null;
}

export interface Course {
  id: number;
  code?: string;
  name: string;
  description?: string | null;
  credit_hours?: number | null;
  is_active?: boolean;
}

export interface BlueprintCoverageThemeCourse {
  id: number;
  course_name: string;
  weight_percentage: string | number;
  total_items: number;
  cognitive_items: number;
  attitude_items: number;
  psychomotor_items: number;
  outcomes_count: number;
}

export interface BlueprintCoverageTheme {
  id: number;
  name: string;
  theme_share_percentage: string | number;
  total_items: number;
  courses: BlueprintCoverageThemeCourse[];
}

export interface BlueprintCoverage {
  blueprint: { id: number; academic_year_ec: string; published_date?: string | null; compiled_by?: string | null };
  total_items: number;
  themes: BlueprintCoverageTheme[];
}


// ==================== QUIZ ENGINE GAMIFICATION ====================
// Mirrors GamificationController responses (GET /quiz-engine/leagues,
// /quiz-engine/leaderboard, /quiz-engine/me).

/** League tier as returned by /quiz-engine/leagues and /quiz-engine/me. */
export interface QuizEngineLeague {
  id: number;
  name: string;
  slug: string;
  tier_order: number;
  min_xp: number;
  icon?: string | null;
  description?: string | null;
  /** Students competing in this league now. */
  members_count?: number;
  /** Quizzes that belong to this league. */
  quizzes_count?: number;
}

/** GET /quiz-engine/leagues — tiers + requester progression. */
export interface QuizEngineLeaguesResponse {
  leagues: QuizEngineLeague[];
  lifetime_xp: number;
  my_league: QuizEngineLeague | null;
  next_league: QuizEngineLeague | null;
  xp_to_next_league: number | null;
  /** League ids the student has explicitly joined — they compete on each. */
  my_memberships?: number[];
}

export type QuizEngineLeaderboardPeriod = 'daily' | 'weekly' | 'monthly' | 'all_time';

/** One ranked row on the quiz-engine leaderboard. */
export interface QuizEngineLeaderboardRow {
  rank: number;
  user_id: number;
  name: string | null;
  avatar?: string | null;
  league_id: number;
  total_xp: number;
  quizzes_completed: number;
  is_current_user: boolean;
  /** Rank before the latest change, null when new on the board. */
  previous_rank?: number | null;
  /** Places moved since then: positive = up, negative = down, null = new. */
  movement?: number | null;
}

/** GET /quiz-engine/leaderboard — per-league, per-period XP board + my rank. */
export interface QuizEngineLeaderboardResponse {
  league_id: number;
  period: QuizEngineLeaderboardPeriod;
  period_start: string;
  period_end: string;
  leaderboard: {
    current_page: number;
    per_page: number;
    total: number;
    total_pages: number;
    data: QuizEngineLeaderboardRow[];
  };
  me: {
    user_id: number;
    rank: number | null;
    total_xp: number;
    rank_delta: number | null;
    is_current_user: boolean;
  };
}

/** One ranked row on the fastest-correct-answers board (GET /quiz-engine/leaderboard/speed). */
export interface QuizEngineSpeedRow {
  rank: number;
  user_id: number;
  name: string | null;
  avatar?: string | null;
  league_id: number;
  /** Mean seconds per correct answer — the speed metric (lower = faster). */
  avg_response_seconds: number;
  /** Correct answers measured in the window (tie-breaker + trust signal). */
  correct_answers: number;
  /** Fastest single correct answer in the window, in seconds. */
  best_time_seconds: number;
  is_current_user: boolean;
}

/** GET /quiz-engine/leaderboard/speed — per-league, per-period speed board. */
export interface QuizEngineSpeedResponse {
  league_id: number;
  period: QuizEngineLeaderboardPeriod;
  period_start: string;
  period_end: string;
  metric: 'avg_response_seconds';
  leaderboard: {
    current_page: number;
    per_page: number;
    total: number;
    total_pages: number;
    data: QuizEngineSpeedRow[];
  };
  me: {
    user_id: number;
    rank: number | null;
    avg_response_seconds: number | null;
    correct_answers: number;
    rank_delta: number | null;
    is_current_user: boolean;
  };
}

/** Streak chip block on /quiz-engine/me. */
export interface QuizEngineStreak {
  current_streak: number;
  longest_streak: number;
  last_active_date: string | null;
  is_at_risk: boolean;
  next_milestone: { day: number; bonus_xp: number; bonus_freezes?: number } | null;
  /** Streak freezes held: each covers one missed day. */
  freezes_available?: number;
  freezes_max?: number;
  played_today?: boolean;
}

/** GET /quiz-engine/me — the student's gamification profile. */
/**
 * Gamification aggregate for the student's quiz header
 * (GET /api/v1/quizzes/my/profile — backend QuizController::myProfile).
 */
export interface QuizEngineMeProfile {
  lifetime_xp: number;
  xp_earned_today: number;
  rank_all_time?: number;
  rank_daily?: number;
  streak: QuizEngineStreak;
  my_league: QuizEngineLeague | null;
  next_league: QuizEngineLeague | null;
  xp_to_next_league: number | null;
  /** Quiz-scoped performance stats, null when unavailable (additive). */
  stats?: {
    quizzes_completed: number;
    questions_answered: number;
    correct_answers: number;
    overall_accuracy: number;
  } | null;
}

/** Per-question entry in the result review block. */
/** One curriculum place of a reviewed question (main one first). */
export interface ReviewPlace {
  role: "primary" | "secondary";
  course_id: number | null;
  course_name: string | null;
  chapter_id: number | null;
  chapter_name: string | null;
  topic_id: number | null;
  topic_name: string | null;
  sub_topic_id: number | null;
  sub_topic_name: string | null;
  label: string;
}

/** A published short note that covers one of a question's places. */
export interface ReviewNote {
  id: number;
  title: string;
  description: string | null;
  match_level: "subtopic" | "topic" | "chapter" | "course";
}

/** One row of a quiz's own ranking (the standalone quiz podium on the live board). */
export interface QuizEngineQuizRankRow {
  rank: number;
  user_id: number;
  name: string;
  correct_answers: number;
  total_questions: number;
  score: number;
  time_used_seconds: number;
  xp: number;
  is_current_user?: boolean;
}

/** GET /leagues/{id}/live — everything the stream view shows, polled. */
export interface QuizEngineLeagueLive {
  league: { id: number; name: string; description?: string | null; icon?: string | null; members_count: number };
  period: QuizEngineLeaderboardPeriod;
  period_start: string | null;
  period_end: string | null;
  players: number;
  rows: QuizEngineLeaderboardRow[];
  featured_quiz: {
    id: number;
    /** 'standalone' for a quick quiz made on the CMS Standalone Quizzes page. */
    kind?: 'exam' | 'standalone';
    title: string;
    status: 'active' | 'expired' | 'upcoming' | string;
    starts_at: string | null;
    ends_at: string | null;
    players: number;
    top: QuizEngineQuizRankRow[];
  } | null;
  /** A live quiz show running for this league now; the live page switches to it. */
  live_show?: { code: string; status: string } | null;
  server_time: string;
  refresh_seconds: number;
}

