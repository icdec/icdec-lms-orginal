import { useState } from "react";
import { Link } from "wouter";
import {
  PlusCircle,
  Pencil,
  Trash2,
  BookOpen,
  Eye,
  EyeOff,
  Search,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  useGetMyCoursesMine,
  useDeleteCourse,
  useUpdateCourse,
  getGetMyCoursesMineQueryKey,
  getListCoursesQueryKey,
  getGetFeaturedCoursesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAdmin } from "@/hooks/useAdmin";
import { Redirect } from "wouter";

export default function InstructorCourses() {
  const { isInstructorOrAdmin, isLoading: roleLoading } = useAdmin();
  const [search, setSearch] = useState("");
  const [pendingDelete, setPendingDelete] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading } = useGetMyCoursesMine({
    search: search || undefined,
    limit: 100,
  });
  const deleteCourse = useDeleteCourse();
  const updateCourse = useUpdateCourse();

  if (!roleLoading && !isInstructorOrAdmin) {
    return <Redirect to='/' />;
  }

  const allCourses = data?.courses || [];
  const totalCourses = data?.total ?? allCourses.length;
  const courses = allCourses;

  const handleDelete = (id: string, title: string) => {
    setPendingDelete({ id, title });
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    const { id, title } = pendingDelete;
    deleteCourse.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getGetMyCoursesMineQueryKey(),
          });
          queryClient.invalidateQueries({ queryKey: getListCoursesQueryKey() });
          queryClient.invalidateQueries({
            queryKey: getGetFeaturedCoursesQueryKey(),
          });
          toast({
            title: "Course deleted",
            description: `"${title}" was deleted.`,
          });
        },
        onError: () =>
          toast({
            title: "Error",
            description: "Failed to delete course",
            variant: "destructive",
          }),
        onSettled: () => setPendingDelete(null),
      },
    );
  };

  const handleTogglePublish = (id: string, isPublished: boolean) => {
    updateCourse.mutate(
      { id, data: { isPublished: !isPublished } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getGetMyCoursesMineQueryKey(),
          });
          queryClient.invalidateQueries({ queryKey: getListCoursesQueryKey() });
          toast({
            title: !isPublished ? "Course published" : "Course unpublished",
          });
        },
        onError: () =>
          toast({
            title: "Error",
            description: "Failed to update course",
            variant: "destructive",
          }),
      },
    );
  };

  return (
    <>
      <div className='min-h-screen bg-gray-50'>
        <Navbar />

        <div className='mx-auto max-w-7xl px-4 py-8 sm:px-6'>
          <div className='flex items-center justify-between mb-6'>
            <div>
              <h1 className='text-2xl font-bold text-gray-900'>My Courses</h1>
              <p className='text-gray-500 text-sm'>
                {totalCourses} courses total
              </p>
            </div>
            <Link href='/instructor/courses/new'>
              <Button className='bg-teal-600 hover:bg-teal-700 text-white'>
                <PlusCircle className='h-4 w-4 mr-2' />
                New Course
              </Button>
            </Link>
          </div>

          <div className='mb-4'>
            <div className='relative max-w-sm'>
              <Search className='absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400' />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder='Search courses...'
                className='pl-9'
              />
            </div>
          </div>

          <div className='bg-white rounded-xl border border-gray-200 overflow-hidden'>
            {isLoading ? (
              <div className='p-8 space-y-3'>
                {[...Array(5)].map((_, i) => (
                  <div
                    key={i}
                    className='h-16 bg-gray-100 rounded animate-pulse'
                  />
                ))}
              </div>
            ) : courses.length === 0 ? (
              <div className='text-center py-16'>
                <BookOpen className='h-12 w-12 text-gray-200 mx-auto mb-3' />
                <p className='text-gray-500 mb-4'>
                  {search ? "No courses match your search" : "No courses yet"}
                </p>
                {!search && (
                  <Link href='/instructor/courses/new'>
                    <Button className='bg-teal-600 hover:bg-teal-700 text-white'>
                      Create your first course
                    </Button>
                  </Link>
                )}
              </div>
            ) : (
              <div className='overflow-x-auto'>
                <table className='w-full text-sm'>
                  <thead>
                    <tr className='border-b border-gray-200 bg-gray-50'>
                      <th className='text-left px-4 py-3 font-semibold text-gray-600'>
                        Course
                      </th>
                      <th className='text-left px-4 py-3 font-semibold text-gray-600 hidden md:table-cell'>
                        Category
                      </th>
                      <th className='text-left px-4 py-3 font-semibold text-gray-600 hidden sm:table-cell'>
                        Price
                      </th>
                      <th className='text-left px-4 py-3 font-semibold text-gray-600 hidden lg:table-cell'>
                        Students
                      </th>
                      <th className='text-left px-4 py-3 font-semibold text-gray-600'>
                        Status
                      </th>
                      <th className='text-right px-4 py-3 font-semibold text-gray-600'>
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {courses.map((course) => (
                      <tr
                        key={course.id}
                        className='border-b border-gray-100 hover:bg-gray-50 transition-colors'>
                        <td className='px-4 py-3'>
                          <div className='flex items-center gap-3'>
                            <div className='h-10 w-14 rounded bg-gray-100 overflow-hidden flex-shrink-0'>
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
                            <div className='min-w-0'>
                              <p className='font-medium text-gray-900 truncate max-w-48'>
                                {course.title}
                              </p>
                              <p className='text-xs text-gray-400'>
                                {course.instructor}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className='px-4 py-3 hidden md:table-cell'>
                          <Badge variant='secondary' className='text-xs'>
                            {course.category}
                          </Badge>
                        </td>
                        <td className='px-4 py-3 hidden sm:table-cell text-gray-700'>
                          {course.isFree ? (
                            <span className='text-green-600 font-medium'>
                              Free
                            </span>
                          ) : (
                            `Rp ${course.price.toLocaleString("id-ID")}`
                          )}
                        </td>
                        <td className='px-4 py-3 hidden lg:table-cell text-gray-600'>
                          {(course.enrollmentCount ?? 0).toLocaleString()}
                        </td>
                        <td className='px-4 py-3'>
                          <button
                            onClick={() =>
                              handleTogglePublish(course.id, course.isPublished)
                            }
                            className={`flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full transition-colors ${
                              course.isPublished
                                ? "bg-green-100 text-green-700 hover:bg-green-200"
                                : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                            }`}>
                            {course.isPublished ? (
                              <Eye className='h-3 w-3' />
                            ) : (
                              <EyeOff className='h-3 w-3' />
                            )}
                            {course.isPublished ? "Published" : "Draft"}
                          </button>
                        </td>
                        <td className='px-4 py-3 text-right'>
                          <div className='flex items-center justify-end gap-2'>
                            <Link
                              href={`/instructor/courses/${course.id}/edit`}>
                              <Button
                                variant='ghost'
                                size='sm'
                                className='h-8 w-8 p-0'>
                                <Pencil className='h-4 w-4' />
                              </Button>
                            </Link>
                            <Button
                              variant='ghost'
                              size='sm'
                              className='h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50'
                              onClick={() =>
                                handleDelete(course.id, course.title)
                              }>
                              <Trash2 className='h-4 w-4' />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      <AlertDialog
        open={!!pendingDelete}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Course</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &ldquo;{pendingDelete?.title}
              &rdquo;? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className='bg-red-600 hover:bg-red-700 text-white'>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
