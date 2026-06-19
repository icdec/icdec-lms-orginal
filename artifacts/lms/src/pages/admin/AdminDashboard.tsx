import { Link } from "wouter";
import { Users, BookOpen, TrendingUp, DollarSign, ArrowRight, LayoutDashboard, PlusCircle } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { useGetDashboardStats, useGetPopularCourses } from "@workspace/api-client-react";

function StatCard({ icon: Icon, label, value, color }: { icon: any; label: string; value: string | number; color: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4">
      <div className={`h-12 w-12 rounded-full flex items-center justify-center ${color}`}>
        <Icon className="h-6 w-6" />
      </div>
      <div>
        <div className="text-2xl font-bold text-gray-900">{value}</div>
        <div className="text-sm text-gray-500">{label}</div>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const { data: stats } = useGetDashboardStats();
  const { data: popular } = useGetPopularCourses();

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <LayoutDashboard className="h-6 w-6 text-violet-600" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
              <p className="text-gray-500 text-sm">Platform overview and management</p>
            </div>
          </div>
          <Link href="/admin/courses/new">
            <Button className="bg-violet-600 hover:bg-violet-700 text-white">
              <PlusCircle className="h-4 w-4 mr-2" />
              New Course
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard icon={Users} label="Total Users" value={stats?.totalUsers ?? "—"} color="bg-violet-100 text-violet-600" />
          <StatCard icon={BookOpen} label="Total Courses" value={stats?.totalCourses ?? "—"} color="bg-blue-100 text-blue-600" />
          <StatCard icon={TrendingUp} label="Enrollments" value={stats?.totalEnrollments ?? "—"} color="bg-green-100 text-green-600" />
          <StatCard icon={DollarSign} label="Total Revenue" value={stats ? `$${(stats.totalRevenue ?? 0).toLocaleString("en-US", { minimumFractionDigits: 0 })}` : "—"} color="bg-amber-100 text-amber-600" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl border border-gray-200 p-5 lg:col-span-2">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Popular Courses</h2>
            {(popular || []).length === 0 ? (
              <p className="text-gray-500 text-sm">No data yet</p>
            ) : (
              <div className="space-y-3">
                {(popular || []).map((course, idx) => (
                  <div key={course.courseId} className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-violet-100 flex items-center justify-center text-xs font-bold text-violet-700">
                      {idx + 1}
                    </div>
                    <div className="h-8 w-12 rounded bg-gray-100 overflow-hidden flex-shrink-0">
                      {course.thumbnail ? (
                        <img src={course.thumbnail} alt="" className="w-full h-full object-cover" />
                      ) : null}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{course.title}</p>
                    </div>
                    <div className="text-sm font-semibold text-gray-600">{(course.enrollmentCount ?? 0).toLocaleString()}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h2>
            <div className="space-y-3">
              <Link href="/admin/courses">
                <Button variant="outline" className="w-full justify-start">
                  <BookOpen className="h-4 w-4 mr-2" />
                  Manage Courses
                  <ArrowRight className="ml-auto h-4 w-4" />
                </Button>
              </Link>
              <Link href="/admin/courses/new">
                <Button variant="outline" className="w-full justify-start">
                  <PlusCircle className="h-4 w-4 mr-2" />
                  Add Course
                  <ArrowRight className="ml-auto h-4 w-4" />
                </Button>
              </Link>
              <Link href="/admin/users">
                <Button variant="outline" className="w-full justify-start">
                  <Users className="h-4 w-4 mr-2" />
                  Manage Users
                  <ArrowRight className="ml-auto h-4 w-4" />
                </Button>
              </Link>
            </div>

            <div className="mt-6 pt-4 border-t border-gray-100">
              <div className="grid grid-cols-2 gap-3 text-center">
                <div>
                  <div className="text-xl font-bold text-violet-600">{stats?.publishedCourses ?? "—"}</div>
                  <div className="text-xs text-gray-500">Published</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-gray-400">{stats?.draftCourses ?? "—"}</div>
                  <div className="text-xs text-gray-500">Draft</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
