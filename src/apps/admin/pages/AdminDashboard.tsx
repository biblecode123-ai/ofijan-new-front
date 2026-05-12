import { useState, useEffect } from 'react';
import { Users, FileText, HelpCircle, TrendingUp, DollarSign, Loader2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import AdminLayout from '@shared/components/AdminLayout';
import apiClient from '@/shared/lib/apiClient';

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const response = await apiClient.admin.getDashboardStats();
        setStats(response);
      } catch (err) {
        console.error('Failed to fetch dashboard stats:', err);
        setError('Failed to load dashboard data. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-12 h-12 text-primary animate-spin" />
        </div>
      </AdminLayout>
    );
  }

  if (error || !stats) {
    return (
      <AdminLayout>
        <div className="p-8">
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded relative" role="alert">
            <strong className="font-bold">Error! </strong>
            <span className="block sm:inline">{error || 'Unknown error occurred'}</span>
          </div>
        </div>
      </AdminLayout>
    );
  }

  const {
    total_students = 0,
    active_students = 0,
    total_exams = 0,
    active_exams = 0,
    total_questions = 0,
    total_revenue = 0,
    recent_activity = [],
    total_users = 0
  } = stats;

  // Placeholder charts data as the real chart data might need more complex aggregation
  // For now, we use some derived data if available or simulated based on real totals
   const questionsByExam = [
     { name: 'Average', questions: total_exams > 0 ? Math.round(total_questions / total_exams) : 0 },
   ];

  const categoryData = [
    { name: 'Active', value: active_exams },
    { name: 'Inactive', value: total_exams - active_exams },
  ];

  const COLORS = ['#DC2626', '#3B82F6', '#10B981', '#F59E0B'];

  return (
    <AdminLayout>
      <div className="p-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-black mb-2">Dashboard</h1>
          <p className="text-gray-600">Overview of your platform</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-card-bg border border-gray-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <span className="text-sm text-green-600 font-semibold">Real-time</span>
            </div>
            <p className="text-sm text-gray-600 mb-1">Total Students</p>
            <p className="text-2xl font-bold text-black">{total_students.toLocaleString()}</p>
            <p className="text-xs text-gray-500 mt-1">{active_students.toLocaleString()} active now</p>
          </div>

          <div className="bg-card-bg border border-gray-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                <FileText className="w-6 h-6 text-red-600" />
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-1">Total Exams</p>
            <p className="text-2xl font-bold text-black">{total_exams.toLocaleString()}</p>
            <p className="text-xs text-gray-500 mt-1">{active_exams} active exams</p>
          </div>

          <div className="bg-card-bg border border-gray-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
                <HelpCircle className="w-6 h-6 text-amber-600" />
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-1">Total Questions</p>
            <p className="text-2xl font-bold text-black">{total_questions.toLocaleString()}</p>
            <p className="text-xs text-gray-500 mt-1">Ready to use</p>
          </div>

          <div className="bg-card-bg border border-gray-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-green-600" />
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-1">Total Revenue</p>
            <p className="text-2xl font-bold text-black">{total_revenue.toLocaleString()} ETB</p>
            <p className="text-xs text-gray-500 mt-1">Platform lifetime</p>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Bar Chart - Student Distribution */}
          <div className="bg-card-bg border border-gray-200 rounded-xl p-6">
            <h2 className="text-lg font-bold text-black mb-4">Platform Activity</h2>
            <div className="flex items-center justify-center h-[300px]">
               <div className="text-center">
                  <TrendingUp className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">Activity trends will appear as data matures</p>
               </div>
            </div>
          </div>

          {/* Pie Chart - Exam Status */}
          <div className="bg-card-bg border border-gray-200 rounded-xl p-6">
            <h2 className="text-lg font-bold text-black mb-4">Exam Status Distribution</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-card-bg border border-gray-200 rounded-xl p-6">
          <h2 className="text-lg font-bold text-black mb-4">Recent Platform Activity</h2>
          <div className="space-y-4">
            {recent_activity.length > 0 ? (
              recent_activity.map((activity: any) => (
                <div key={activity.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                      <span className="font-semibold text-primary">{activity.user_name?.charAt(0)}</span>
                    </div>
                    <div>
                      <p className="font-semibold text-black">{activity.user_name}</p>
                      <p className="text-sm text-gray-600">{activity.description}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500">{new Date(activity.created_at).toLocaleDateString()}</p>
                    <span className="text-xs px-2 py-0.5 bg-blue-50 text-blue-600 rounded-full">
                      {activity.activity_type}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                No recent activity logs found
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

