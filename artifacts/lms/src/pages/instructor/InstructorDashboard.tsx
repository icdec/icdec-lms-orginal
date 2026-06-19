import { Link } from "wouter";
import {
  BookOpen,
  Users,
  PlusCircle,
  TrendingUp,
  GraduationCap,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { useGetMyCoursesMine } from "@workspace/api-client-react";
import { useAdmin } from "@/hooks/useAdmin";
import { Redirect } from "wouter";

export default function InstructorDashboard() {
  const { isInstructor, isAdmin, isLoading: roleLoading } = useAdmin();
  const { data, isLoading } = useGetMyCoursesMine({ limit: 5 });

  if (!roleLoading && !isInstructor && !isAdmin) {
    return <Redirect to='/' />;
  }

  const courses = data?.courses || [];
  const totalCourses = data?.total ?? courses.length;
  const publishedCount =
    data?.publishedCount ?? courses.filter((c) => c.isPublished).length;
  const draftCount =
    data?.draftCount ?? courses.filter((c) => !c.isPublished).length;
  const totalStudents =
    data?.totalStudents ??
    courses.reduce((sum, c) => sum + (c.enrollmentCount ?? 0), 0);

  return (
    <div className='min-h-screen bg-gray-50'>
      <Navbar />

      <div className='mx-auto max-w-7xl px-4 py-8 sm:px-6'>
        <div className='flex items-center justify-between mb-8'>
          <div className='flex items-center gap-3'>
            <GraduationCap className='h-7 w-7 text-teal-600' />
            <div>
              <h1 className='text-2xl font-bold text-gray-900'>
                Instructor Panel
              </h1>
              <p className='text-gray-500 text-sm'>
                Manage your courses and content
              </p>
            </div>
          </div>
          <Link href='/instructor/courses/new'>
            <Button className='bg-teal-600 hover:bg-teal-700 text-white'>
              <PlusCircle className='h-4 w-4 mr-2' />
              New Course
            </Button>
          </Link>
        </div>

        <div className='grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8'>
          <StatCard
            label='Total Courses'
            value={totalCourses}
            icon={<BookOpen className='h-5 w-5 text-teal-600' />}
            color='teal'
          />
          <StatCard
            label='Published'
            value={publishedCount}
            icon={<TrendingUp className='h-5 w-5 text-green-600' />}
            color='green'
          />
          <StatCard
            label='Total Students'
            value={totalStudents}
            icon={<Users className='h-5 w-5 text-amber-600' />}
            color='amber'
          />
        </div>

        <div className='bg-white rounded-xl border border-gray-200 overflow-hidden'>
          <div className='flex items-center justify-between px-6 py-4 border-b border-gray-100'>
            <h2 className='font-semibold text-gray-800'>My Courses</h2>
            <Link href='/instructor/courses'>
              <Button variant='ghost' size='sm' className='text-teal-600'>
                View all
              </Button>
            </Link>
          </div>

          {isLoading ? (
            <div className='p-6 space-y-3'>
              {[...Array(3)].map((_, i) => (
                <div
                  key={i}
                  className='h-16 bg-gray-100 rounded animate-pulse'
                />
              ))}
            </div>
          ) : courses.length === 0 ? (
            <div className='text-center py-16'>
              <BookOpen className='h-12 w-12 text-gray-200 mx-auto mb-3' />
              <p className='text-gray-500 mb-4'>No courses yet</p>
              <Link href='/instructor/courses/new'>
                <Button className='bg-teal-600 hover:bg-teal-700 text-white'>
                  Create your first course
                </Button>
              </Link>
            </div>
          ) : (
            <div className='divide-y divide-gray-100'>
              {courses.slice(0, 5).map((course) => (
                <div
                  key={course.id}
                  className='flex items-center gap-4 px-6 py-4 hover:bg-gray-50 transition-colors'>
                  <div className='h-12 w-16 rounded bg-gray-100 overflow-hidden flex-shrink-0'>
                    {course.thumbnail ? (
                      <img
                        src={course.thumbnail}
                        alt=''
                        className='w-full h-full object-cover'
                      />
                    ) : (
                      <div className='w-full h-full flex items-center justify-center'>
                        <BookOpen className='h-4 w-4 text-gray-300' />
                      </div>
                    )}
                  </div>
                  <div className='flex-1 min-w-0'>
                    <p className='font-medium text-gray-900 truncate'>
                      {course.title}
                    </p>
                    <p className='text-xs text-gray-500'>
                      {course.enrollmentCount ?? 0} students ·{" "}
                      {course.totalLessons ?? 0} lessons
                    </p>
                  </div>
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      course.isPublished
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-100 text-gray-500"
                    }`}>
                    {course.isPublished ? "Published" : "Draft"}
                  </span>
                  <Link href={`/instructor/courses/${course.id}/edit`}>
                    <Button
                      variant='ghost'
                      size='sm'
                      className='text-xs shrink-0'>
                      Edit
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {draftCount > 0 && (
          <div className='mt-4 p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800'>
            You have <strong>{draftCount}</strong> unpublished course
            {draftCount > 1 ? "s" : ""}. Publish them so students can enroll.
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  color: string;
}) {
  const bg: Record<string, string> = {
    teal: "bg-teal-50",
    green: "bg-green-50",
    amber: "bg-amber-50",
  };
  return (
    <div className='bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4'>
      <div className={`${bg[color]} p-3 rounded-lg`}>{icon}</div>
      <div>
        <p className='text-2xl font-bold text-gray-900'>
          {value.toLocaleString()}
        </p>
        <p className='text-sm text-gray-500'>{label}</p>
      </div>
    </div>
  );
}
