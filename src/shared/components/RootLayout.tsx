import { usePathname } from 'next/navigation';
import Navbar from '@shared/components/Navbar';
import Footer from '@shared/components/Footer';

interface RootLayoutProps {
  children: React.ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  const pathname = usePathname();
  
  // Check if current page is using StudentLayout, AdminLayout, or EncoderLayout
  // These layouts have their own navigation, so we skip the Navbar
  const isStudentPage = pathname.startsWith('/student/dashboard') ||
                        pathname.startsWith('/student/exam') ||
                        pathname.startsWith('/student/profile') ||
                        pathname.startsWith('/student/testimony') ||
                        pathname.startsWith('/student/leaderboard');
  
  const isAdminPage = pathname === '/admin' || pathname.startsWith('/admin/');
  const isEncoderPage = pathname.startsWith('/encoder/');
  
  // Pages that use custom layouts
  const hasCustomLayout = isStudentPage || isAdminPage || isEncoderPage;
  
  // Determine if user is logged in and their role
  // In production, this would come from auth context
  const isLoggedIn = hasCustomLayout;
  const userRole = isAdminPage ? 'admin' : isEncoderPage ? 'encoder' : isStudentPage ? 'student' : undefined;
  
  return (
    <>
      {!hasCustomLayout && <Navbar isLoggedIn={isLoggedIn} userRole={userRole} />}
      {children}
      {!hasCustomLayout && <Footer />}
    </>
  );
}
