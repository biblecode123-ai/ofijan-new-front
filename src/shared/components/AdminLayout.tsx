import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Image from 'next/image';
import { LayoutDashboard, FileText, HelpCircle, Users, CreditCard, Trophy, MessageCircle, Settings } from 'lucide-react';

const navigation = [
  { name: 'Dashboard', to: '/admin/dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  { name: 'Exams', to: '/admin/exams', href: '/admin/exams', icon: FileText },
  { name: 'Questions', to: '/admin/questions', href: '/admin/questions', icon: HelpCircle },
  { name: 'Students', to: '/admin/students', href: '/admin/students', icon: Users },
  { name: 'Payments', to: '/admin/payments', href: '/admin/payments', icon: CreditCard },
  { name: 'Leaderboard', to: '/leaderboard', href: '/leaderboard', icon: Trophy },
  { name: 'Messaging', to: '/admin/messaging', href: '/admin/messaging', icon: MessageCircle },
];

interface AdminLayoutProps {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <div className="w-64 bg-black text-white flex flex-col fixed h-full">
        {/* Logo */}
        <div className="p-6 border-b border-white/10">
          <Link href="/admin/dashboard" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg overflow-hidden flex items-center justify-center">
              <Image 
                src="/ofijan-logo.svg" 
                alt="Ofijan Logo" 
                width={36}
                height={36}
                priority
                className="object-contain"
              />
            </div>
            <div>
              <p className="font-bold text-lg text-white">Ofijan</p>
              <p className="text-xs text-gray-400">Admin Panel</p>
            </div>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1">
          {navigation.map((item) => {
             const isActive = pathname === item.to;
            const Icon = item.icon;
            return (
               <Link
                 key={item.name}
                 href={item.href}
                 className={`flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                  isActive
                    ? 'bg-primary text-white'
                    : 'text-gray-400 hover:bg-card-bg/5 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-white/10">
          <button className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-gray-400 hover:bg-card-bg/5 hover:text-white transition">
            <Settings className="w-5 h-5" />
            <span className="font-medium">Settings</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="ml-64 flex-1">
        {children}
      </div>
    </div>
  );
}


