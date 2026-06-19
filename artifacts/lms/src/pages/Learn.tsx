import { useParams, useLocation } from "wouter";
import { useState, useEffect } from "react";
import {
  CheckCircle,
  Circle,
  ChevronLeft,
  ChevronRight,
  BookOpen,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  useGetCourse,
  useGetMyEnrollments,
  useUpdateProgress,
  getGetMyEnrollmentsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLanguage } from "@/lib/i18n";

export default function Learn() {
  const { courseId } = useParams<{ courseId: string }>();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { t } = useLanguage();

  const { data: course, isLoading: courseLoading } = useGetCourse(courseId!, {
    query: { queryKey: [`/api/courses/${courseId}`], enabled: !!courseId },
  });
  const { data: enrollments } = useGetMyEnrollments();
  const updateProgress = useUpdateProgress();

  const enrollment = enrollments?.find((e) => e.courseId === courseId);
  const lessons = course?.lessons || [];

  const [currentLessonIdx, setCurrentLessonIdx] = useState(0);
  const currentLesson = lessons[currentLessonIdx];

  useEffect(() => {
    if (enrollment && lessons.length > 0) {
      const lastCompleted = lessons.findLastIndex((l) =>
        enrollment.completedLessons?.includes(l.id),
      );
      if (lastCompleted >= 0 && lastCompleted < lessons.length - 1) {
        setCurrentLessonIdx(lastCompleted + 1);
      }
    }
  }, [enrollment?.id, lessons.length]);

  const isCompleted = (lessonId: string) =>
    enrollment?.completedLessons?.includes(lessonId) ?? false;

  const markLesson = (
    lessonId: string,
    completed: boolean,
    onDone?: () => void,
  ) => {
    updateProgress.mutate(
      { courseId: courseId!, data: { lessonId, completed } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getGetMyEnrollmentsQueryKey(),
          });
          onDone?.();
        },
      },
    );
  };

  const handleMarkComplete = () => {
    const already = isCompleted(currentLesson.id);
    const isLast = currentLessonIdx === lessons.length - 1;
    if (!already) {
      markLesson(currentLesson.id, true, () => {
        if (isLast) {
          navigate("/dashboard");
        } else {
          setCurrentLessonIdx((i) => i + 1);
        }
      });
    } else {
      markLesson(currentLesson.id, false);
    }
  };

  const handleNext = () => {
    if (currentLessonIdx >= lessons.length - 1) return;
    if (!isCompleted(currentLesson.id)) {
      markLesson(currentLesson.id, true, () =>
        setCurrentLessonIdx((i) => i + 1),
      );
    } else {
      setCurrentLessonIdx((i) => i + 1);
    }
  };

  if (courseLoading) {
    return (
      <div className='min-h-screen bg-gray-50'>
        <Navbar />
        <div className='animate-pulse p-8'>
          <div className='h-8 bg-gray-200 rounded w-1/2 mb-4' />
          <div className='aspect-video bg-gray-200 rounded-xl' />
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className='min-h-screen bg-gray-50'>
        <Navbar />
        <div className='text-center py-20'>
          <h2 className='text-xl font-bold text-gray-700'>
            {t.courseNotFound}
          </h2>
        </div>
      </div>
    );
  }

  if (!enrollment) {
    return (
      <div className='min-h-screen bg-gray-50'>
        <Navbar />
        <div className='text-center py-20'>
          <h2 className='text-xl font-bold text-gray-700'>{t.notEnrolled}</h2>
          <Button
            className='mt-4'
            onClick={() => navigate(`/courses/${courseId}`)}>
            {t.goToCourse}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-gray-900 text-white flex flex-col'>
      <div className='border-b border-gray-700 bg-gray-900 px-4 py-3 flex items-center justify-between'>
        <div className='flex items-center gap-3'>
          <button
            onClick={() => navigate("/")}
            className='flex items-center gap-2 shrink-0 text-white hover:text-teal-400 transition-colors'>
            <BookOpen className='h-6 w-6 text-teal-400' />
            <span className='text-base font-bold hidden sm:inline'>
              LearnHub
            </span>
          </button>
          <div className='w-px h-5 bg-gray-600 hidden sm:block' />
          <div>
            <p className='text-xs text-gray-400'>{t.courseLabel}</p>
            <h1 className='text-sm font-semibold truncate max-w-xs'>
              {course.title}
            </h1>
          </div>
        </div>
        <div className='flex items-center gap-3'>
          <div className='hidden sm:flex items-center gap-2 text-xs text-gray-400'>
            <Progress value={enrollment.progress} className='w-24 h-1.5' />
            <span>
              {enrollment.progress}% {t.percentComplete}
            </span>
          </div>
        </div>
      </div>

      <div className='flex flex-1 min-h-0 flex-col lg:flex-row'>
        <div className='hidden lg:flex flex-col w-80 border-l border-gray-700 bg-gray-900 overflow-y-auto shrink-0 lg:order-last'>
          <div className='p-4 border-b border-gray-700'>
            <p className='text-xs text-gray-400 uppercase tracking-wider font-semibold'>
              {t.courseContent}
            </p>
          </div>
          <div className='flex-1 overflow-y-auto'>
            {lessons.map((lesson, idx) => {
              const done = isCompleted(lesson.id);
              const isCurrent = idx === currentLessonIdx;
              return (
                <div
                  key={lesson.id}
                  className={`border-b border-gray-800 ${isCurrent ? "bg-teal-900/40 border-l-2 border-l-teal-500" : "hover:bg-gray-800"}`}>
                  <button
                    onClick={() => setCurrentLessonIdx(idx)}
                    className='w-full text-left flex items-start gap-3 px-4 py-3 transition-colors'>
                    <div className='flex-shrink-0 mt-0.5'>
                      {done ? (
                        <CheckCircle className='h-4 w-4 text-green-500' />
                      ) : (
                        <Circle
                          className={`h-4 w-4 ${isCurrent ? "text-teal-400" : "text-gray-600"}`}
                        />
                      )}
                    </div>
                    <div className='flex-1 min-w-0'>
                      <p
                        className={`text-sm leading-snug ${isCurrent ? "text-white font-medium" : "text-gray-300"}`}>
                        {lesson.title}
                      </p>
                      <p className='text-xs text-gray-500 mt-0.5'>
                        {lesson.duration} {t.minutes}
                      </p>
                    </div>
                  </button>
                  {lesson.materialUrl && (
                    <div className='px-11 pb-3'>
                      <a
                        href={lesson.materialUrl}
                        target='_blank'
                        rel='noreferrer'
                        className='text-xs text-teal-400 hover:text-teal-300 hover:underline'>
                        Materi
                      </a>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className='flex-1 flex min-h-0 flex-col overflow-y-auto bg-gray-950 lg:order-first'>
          {currentLesson ? (
            <>
              <div className='relative aspect-video bg-black w-full group lg:aspect-auto lg:h-[90vh] lg:max-h-none'>
                <iframe
                  key={currentLesson.id}
                  src={`https://www.youtube-nocookie.com/embed/${currentLesson.youtubeId}?autoplay=1`}
                  title={currentLesson.title}
                  className='w-full h-full'
                  allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
                  allowFullScreen
                />
                <div className='absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-4 hidden lg:flex gap-3 justify-between items-end opacity-0 group-hover:opacity-100 transition-opacity duration-300'>
                  <Button
                    variant='outline'
                    size='sm'
                    className='border-gray-500 text-gray-300 hover:bg-gray-700/80'
                    disabled={currentLessonIdx === 0}
                    onClick={() => setCurrentLessonIdx((i) => i - 1)}>
                    <ChevronLeft className='h-4 w-4 mr-1' /> {t.previous}
                  </Button>
                  <div className='flex-1' />
                  {currentLessonIdx < lessons.length - 1 ? (
                    <Button
                      size='sm'
                      className='bg-teal-600 hover:bg-teal-700 text-white'
                      disabled={updateProgress.isPending}
                      onClick={handleNext}>
                      {t.next} <ChevronRight className='h-4 w-4 ml-1' />
                    </Button>
                  ) : (
                    <Button
                      size='sm'
                      onClick={handleMarkComplete}
                      disabled={updateProgress.isPending}
                      className={
                        isCompleted(currentLesson.id)
                          ? "bg-green-600 hover:bg-red-700 text-white"
                          : "bg-teal-600 hover:bg-teal-700 text-white"
                      }>
                      {updateProgress.isPending ? (
                        <span className='flex items-center gap-2'>
                          <span className='h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin' />
                          {t.markComplete}
                        </span>
                      ) : isCompleted(currentLesson.id) ? (
                        <>
                          <CheckCircle className='h-4 w-4 mr-2' />
                          {t.completedLabel}
                        </>
                      ) : (
                        t.markComplete
                      )}
                    </Button>
                  )}
                </div>
              </div>

              {/* Below-video buttons for all non-desktop sizes */}
              <div className='flex lg:hidden gap-3 px-3 py-2 border-b border-gray-800 bg-gray-950'>
                <Button
                  variant='outline'
                  size='sm'
                  className='border-gray-600 text-gray-300 hover:bg-gray-800 flex-1'
                  disabled={currentLessonIdx === 0}
                  onClick={() => setCurrentLessonIdx((i) => i - 1)}>
                  <ChevronLeft className='h-4 w-4 mr-1' /> {t.previous}
                </Button>
                {currentLessonIdx < lessons.length - 1 ? (
                  <Button
                    size='sm'
                    className='bg-teal-600 hover:bg-teal-700 text-white flex-1'
                    disabled={updateProgress.isPending}
                    onClick={handleNext}>
                    {t.next} <ChevronRight className='h-4 w-4 ml-1' />
                  </Button>
                ) : (
                  <Button
                    size='sm'
                    onClick={handleMarkComplete}
                    disabled={updateProgress.isPending}
                    className={`flex-1 ${
                      isCompleted(currentLesson.id)
                        ? "bg-green-600 hover:bg-red-700 text-white"
                        : "bg-teal-600 hover:bg-teal-700 text-white"
                    }`}>
                    {updateProgress.isPending ? (
                      <span className='flex items-center gap-2'>
                        <span className='h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin' />
                        {t.markComplete}
                      </span>
                    ) : isCompleted(currentLesson.id) ? (
                      <>
                        <CheckCircle className='h-4 w-4 mr-1' />
                        {t.completedLabel}
                      </>
                    ) : (
                      t.markComplete
                    )}
                  </Button>
                )}
              </div>

              <div className='p-3 sm:p-4 pb-14 sm:pb-4 lg:hidden'>
                <div className='flex items-start justify-between gap-4 flex-wrap'>
                  <div>
                    <p className='text-[11px] text-gray-400 mb-0.5'>
                      {t.lessonLabel} {currentLessonIdx + 1} {t.of}{" "}
                      {lessons.length}
                    </p>
                    <h2 className='text-lg sm:text-xl font-bold text-white'>
                      {currentLesson.title}
                    </h2>
                    <p className='text-gray-400 mt-1.5 text-sm leading-relaxed'>
                      {currentLesson.description}
                    </p>
                    {currentLesson.materialUrl && (
                      <div className='mt-2 rounded-lg border border-gray-800 bg-gray-900/60 px-3 py-1.5'>
                        <p className='text-xs text-gray-400'>Materi</p>
                        <a
                          href={currentLesson.materialUrl}
                          target='_blank'
                          rel='noreferrer'
                          className='mt-1 inline-block text-sm text-teal-400 hover:text-teal-300 hover:underline'>
                          Materi
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className='flex-1 flex items-center justify-center'>
              <div className='text-center'>
                <BookOpen className='h-16 w-16 text-gray-600 mx-auto mb-4' />
                <p className='text-gray-400'>{t.noLessons}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
