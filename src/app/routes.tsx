import { createBrowserRouter, useParams } from 'react-router';
import RootLayout from '../shared/components/RootLayout';

// Shared Pages
import Home from '@apps/home/pages/Home';
import LoginPage from '@shared/pages/LoginPage';
import RegisterPage from '@shared/pages/RegisterPage';
import NotFound from '@shared/pages/NotFound';
import LeaderboardPage from '@shared/pages/LeaderboardPage';

// Apps - Exams
import ExamsCategoriesPage from '@apps/exams/pages/ExamsCategoriesPage';
import CategoryExamsPage from '@apps/exams/pages/CategoryExamsPage';
import PublicTestMode from '@apps/exams/pages/PublicTestMode';
import ModeSelectionPage from '@apps/exams/pages/ModeSelectionPage';
import StudentDashboard from '@apps/exams/pages/StudentDashboard';
import StudyMode from '@apps/exams/pages/StudyMode';
import TestMode from '@apps/exams/pages/TestMode';
import GamingMode from '@apps/exams/pages/GamingMode';

// Blog Domain
import BlogListingPage from '@apps/blog/pages/BlogListingPage';
import BlogPostPage from '@apps/blog/pages/BlogPostPage';

// Scholarships
import ScholarshipsPage from '@apps/scholarships/pages/ScholarshipPage';
import ScholarshipPreferences from '@apps/scholarships/pages/ScholarshipPreferences';

// Templates
import TemplatesPage from '@apps/home/pages/TemplatesPage';
import StudyMaterialsPage from '@apps/home/pages/StudyMaterialsPage';
import StudyPlanPage from '@apps/home/pages/StudyPlanPage';
import ShortNotesPage from '@apps/home/pages/ShortNotesPage';

// Admin Pages
import AdminDashboard from '@apps/admin/pages/AdminDashboard';
import AdminExams from '@apps/admin/pages/AdminExams';
import AdminQuestions from '@apps/admin/pages/AdminQuestions';
import AdminGamingQuestions from '@apps/admin/pages/AdminGamingQuestions';
import AdminFeedback from '@apps/admin/pages/AdminFeedback';
import AdminStudents from '@apps/admin/pages/AdminStudents';
import AdminPayments from '@apps/admin/pages/AdminPayments';

// Wrapper component for PublicTestMode that injects examId from route params
function PublicTestModeWrapper() {
  const { id } = useParams();
  return <PublicTestMode examId={id || ""} />;
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    errorElement: <NotFound />,
    children: [
      {
        index: true,
        element: <Home />,
      },
      {
        path: 'login',
        element: <LoginPage />,
      },
      {
        path: 'register',
        element: <RegisterPage />,
      },
      
      // Exams Domain
      {
        path: 'exams',
        element: <ExamsCategoriesPage />,
      },
      {
        path: 'exams/:slug',
        element: <CategoryExamsPage />,
      },
      {
        path: 'exam/:id',
        element: <PublicTestModeWrapper />,
      },
      
      // Blog Domain
      {
        path: 'blog',
        element: <BlogListingPage />,
      },
      {
        path: 'blog/:id',
        element: <BlogPostPage />,
      },

      // Scholarships Domain
      {
        path: 'scholarships',
        element: <ScholarshipsPage />,
      },

      // Student Routes
      {
        path: 'student/dashboard',
        element: <StudentDashboard />,
      },
      {
        path: 'student/scholarship-preferences',
        element: <ScholarshipPreferences />,
      },
      {
        path: 'student/exam/:id/study',
        element: <StudyMode />,
      },
      {
        path: 'student/exam/:id/test',
        element: <TestMode />,
      },
      {
        path: 'student/exam/:id/gaming',
        element: <GamingMode />,
      },
      {
        path: 'student/exam/:examId/select-mode',
        element: <ModeSelectionPage />,
      },

      // Other Shared Routes
      {
        path: 'leaderboard',
        element: <LeaderboardPage />,
      },

      // Admin Routes
      {
        path: 'admin/dashboard',
        element: <AdminDashboard />,
      },
      {
        path: 'admin/exams',
        element: <AdminExams />,
      },
      {
        path: 'admin/questions',
        element: <AdminQuestions />,
      },
      {
        path: 'admin/gaming-questions',
        element: <AdminGamingQuestions />,
      },
      {
        path: 'admin/feedback',
        element: <AdminFeedback />,
      },
      {
        path: 'admin/students',
        element: <AdminStudents />,
      },
      {
        path: 'admin/payments',
        element: <AdminPayments />,
      },

      {
        path: 'templates',
        element: <TemplatesPage />,
      },
      {
        path: 'study-materials',
        element: <StudyMaterialsPage />,
      },
      {
        path: 'study-plan',
        element: <StudyPlanPage />,
      },
      {
        path: 'short-notes',
        element: <ShortNotesPage />,
      },
      {
        path: '*',
        element: <NotFound />,
      },
    ],
  },
]);
