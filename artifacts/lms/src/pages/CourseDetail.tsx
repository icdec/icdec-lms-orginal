import { useParams, useLocation } from "wouter";
import {
  Star,
  Users,
  Clock,
  BookOpen,
  CheckCircle,
  Lock,
  Play,
  ArrowLeft,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  createEnrollmentQrisPayment,
  enrollCourse,
  getEnrollmentQrisPaymentStatus,
  useGetCourse,
  useGetMyEnrollments,
  useEnrollCourse,
  getGetMyEnrollmentsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useUser } from "@clerk/react";
import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/i18n";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function CourseDetail() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { user } = useUser();
  const queryClient = useQueryClient();
  const { t, formatPrice, levelLabel } = useLanguage();

  const { data: course, isLoading } = useGetCourse(id!, {
    query: { queryKey: [`/api/courses/${id}`], enabled: !!id },
  });
  const { data: enrollments } = useGetMyEnrollments({
    query: { queryKey: getGetMyEnrollmentsQueryKey(), enabled: !!user },
  });
  const enrollMutation = useEnrollCourse();
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [creatingPayment, setCreatingPayment] = useState(false);
  const [confirmingPayment, setConfirmingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [qrisPayment, setQrisPayment] = useState<{
    id: string;
    amount: number;
    currency: string;
    qrString: string;
    status: string;
    expiresAt?: string;
  } | null>(null);

  const [playingLesson, setPlayingLesson] = useState<string | null>(null);

  const enrollment = enrollments?.find((e) => e.courseId === id);
  const isEnrolled = !!enrollment;

  const handleEnroll = () => {
    if (!user) {
      navigate("/sign-in");
      return;
    }

    if (!course.isFree && course.price > 0) {
      void startQrisPayment();
      return;
    }

    enrollMutation.mutate(
      { data: { courseId: id! } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({
            queryKey: getGetMyEnrollmentsQueryKey(),
          });
          navigate(`/learn/${id}`);
        },
      },
    );
  };

  const startQrisPayment = async () => {
    setCreatingPayment(true);
    setPaymentError(null);
    try {
      const payload = await createEnrollmentQrisPayment({ courseId: id! });

      setQrisPayment({
        id: payload.id,
        amount: payload.amount,
        currency: payload.currency,
        qrString: payload.qrString,
        status: payload.status,
        expiresAt: payload.expiresAt,
      });
      setPaymentOpen(true);
    } catch (err: any) {
      setPaymentError(err?.message || "Failed to create QRIS payment");
    } finally {
      setCreatingPayment(false);
    }
  };

  const confirmPaidAndEnroll = async () => {
    if (!qrisPayment?.id) return;
    setConfirmingPayment(true);
    setPaymentError(null);
    try {
      const statusPayload = await getEnrollmentQrisPaymentStatus(
        qrisPayment.id,
      );

      if (!statusPayload.paid) {
        throw new Error(
          "Payment not detected yet. Complete QRIS payment first.",
        );
      }

      await enrollCourse({ courseId: id!, qrisPaymentId: qrisPayment.id });

      queryClient.invalidateQueries({
        queryKey: getGetMyEnrollmentsQueryKey(),
      });
      setPaymentOpen(false);
      navigate(`/learn/${id}`);
    } catch (err: any) {
      setPaymentError(err?.message || "Failed to verify payment");
    } finally {
      setConfirmingPayment(false);
    }
  };

  useEffect(() => {
    if (!paymentOpen || !qrisPayment?.id) return;

    const timer = setInterval(() => {
      void confirmPaidAndEnroll();
    }, 8000);

    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentOpen, qrisPayment?.id]);

  if (isLoading) {
    return (
      <div className='min-h-screen bg-gray-50'>
        <Navbar />
        <div className='mx-auto max-w-7xl px-4 py-8 sm:px-6 animate-pulse'>
          <div className='h-8 bg-gray-200 rounded w-3/4 mb-4' />
          <div className='h-4 bg-gray-200 rounded w-1/2 mb-8' />
          <div className='grid grid-cols-1 lg:grid-cols-3 gap-8'>
            <div className='lg:col-span-2 space-y-4'>
              <div className='aspect-video bg-gray-200 rounded-xl' />
              <div className='h-4 bg-gray-200 rounded w-full' />
              <div className='h-4 bg-gray-200 rounded w-5/6' />
            </div>
            <div className='h-64 bg-gray-200 rounded-xl' />
          </div>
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

  const firstFreeLesson = course.lessons?.find((l) => l.isFree);
  const displayLesson = playingLesson
    ? course.lessons?.find((l) => l.id === playingLesson)
    : firstFreeLesson;

  return (
    <div className='min-h-screen bg-gray-50'>
      <Navbar />

      <div className='bg-gradient-to-r from-gray-900 to-teal-900 text-white'>
        <div className='mx-auto max-w-7xl px-4 py-10 sm:px-6'>
          <button
            onClick={() => navigate("/courses")}
            className='flex items-center gap-2 text-gray-300 hover:text-white mb-4 text-sm transition-colors'>
            <ArrowLeft className='h-4 w-4' /> {t.backToCourses}
          </button>
          <div className='grid grid-cols-1 lg:grid-cols-3 gap-8'>
            <div className='lg:col-span-2'>
              <Badge className='mb-3 bg-teal-500 text-white'>
                {course.category}
              </Badge>
              <h1 className='text-3xl font-bold leading-tight'>
                {course.title}
              </h1>
              <p className='mt-3 text-gray-300 leading-relaxed'>
                {course.shortDescription}
              </p>
              <div className='mt-4 flex flex-wrap items-center gap-4 text-sm'>
                <div className='flex items-center gap-1'>
                  <Star className='h-4 w-4 fill-amber-400 text-amber-400' />
                  <span className='font-bold text-amber-400'>
                    {course.rating.toFixed(1)}
                  </span>
                  <span className='text-gray-400'>
                    ({course.enrollmentCount.toLocaleString()} {t.students})
                  </span>
                </div>
                <span className='text-gray-400'>
                  {t.byInstructor}{" "}
                  <span className='text-white font-medium'>
                    {course.instructor}
                  </span>
                </span>
                <Badge variant='secondary' className='text-xs'>
                  {levelLabel(course.level)}
                </Badge>
                <span className='text-gray-400'>{course.language}</span>
              </div>
              <div className='mt-3 flex flex-wrap gap-4 text-sm text-gray-300'>
                <span className='flex items-center gap-1'>
                  <BookOpen className='h-4 w-4' /> {course.totalLessons}{" "}
                  {t.lessons}
                </span>
                <span className='flex items-center gap-1'>
                  <Clock className='h-4 w-4' /> {course.totalDuration}{" "}
                  {t.minutes}
                </span>
                <span className='flex items-center gap-1'>
                  <Users className='h-4 w-4' />{" "}
                  {course.enrollmentCount.toLocaleString()} {t.students}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className='mx-auto max-w-7xl px-4 py-8 sm:px-6'>
        <div className='grid grid-cols-1 lg:grid-cols-3 gap-8'>
          <div className='lg:col-span-2 space-y-8'>
            {displayLesson && (
              <div>
                <h2 className='text-xl font-bold text-gray-900 mb-4'>
                  {t.previewLabel}: {displayLesson.title}
                </h2>
                <div className='rounded-xl overflow-hidden aspect-video bg-black shadow-lg'>
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${displayLesson.youtubeId}?autoplay=0`}
                    title={displayLesson.title}
                    className='w-full h-full'
                    allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
                    allowFullScreen
                  />
                </div>
              </div>
            )}

            <div>
              <h2 className='text-xl font-bold text-gray-900 mb-4'>
                {t.aboutCourse}
              </h2>
              <p className='text-gray-700 leading-relaxed'>
                {course.description}
              </p>
              {course.tags && course.tags.length > 0 && (
                <div className='mt-4 flex flex-wrap gap-2'>
                  {course.tags.map((tag) => (
                    <Badge key={tag} variant='secondary'>
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h2 className='text-xl font-bold text-gray-900 mb-4'>
                {t.courseContent}
              </h2>
              <div className='border border-gray-200 rounded-xl overflow-hidden'>
                {(course.lessons || []).map((lesson, idx) => (
                  <div
                    key={lesson.id}
                    className={`flex items-center gap-4 px-4 py-3 border-b border-gray-100 last:border-0 ${
                      lesson.isFree
                        ? "cursor-pointer hover:bg-gray-50 transition-colors"
                        : "opacity-70"
                    }`}
                    onClick={() =>
                      lesson.isFree && setPlayingLesson(lesson.id)
                    }>
                    <div className='flex-shrink-0 w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-sm font-medium text-gray-600'>
                      {idx + 1}
                    </div>
                    <div className='flex-1 min-w-0'>
                      <p className='text-sm font-medium text-gray-900 truncate'>
                        {lesson.title}
                      </p>
                      <p className='text-xs text-gray-500'>
                        {lesson.duration} {t.minutes}
                      </p>
                    </div>
                    <div className='flex-shrink-0'>
                      {lesson.isFree ? (
                        <div className='flex items-center gap-1 text-teal-600 text-xs font-medium'>
                          <Play className='h-3 w-3' /> {t.previewLabel}
                        </div>
                      ) : (
                        <Lock className='h-4 w-4 text-gray-400' />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className='sticky top-24 rounded-xl border border-gray-200 bg-white shadow-md overflow-hidden'>
              {course.thumbnail && (
                <img
                  src={course.thumbnail}
                  alt={course.title}
                  className='w-full aspect-video object-cover'
                />
              )}
              <div className='p-6'>
                <div className='text-3xl font-bold text-gray-900 mb-4'>
                  {course.isFree ? (
                    <span className='text-green-600'>{t.free}</span>
                  ) : (
                    formatPrice(course.price)
                  )}
                </div>

                {isEnrolled ? (
                  <Button
                    className='w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold'
                    onClick={() => navigate(`/learn/${id}`)}>
                    {t.continueLearningBtn}
                  </Button>
                ) : (
                  <Button
                    className='w-full bg-amber-400 hover:bg-amber-300 text-gray-900 font-semibold border-0'
                    onClick={handleEnroll}
                    disabled={enrollMutation.isPending || creatingPayment}>
                    {enrollMutation.isPending || creatingPayment
                      ? t.enrolling
                      : course.isFree || course.price <= 0
                        ? t.enrollNow
                        : "Pay with QRIS"}
                  </Button>
                )}

                {paymentError && (
                  <p className='mt-2 text-xs text-red-600'>{paymentError}</p>
                )}

                <div className='mt-4 space-y-2 text-sm text-gray-600'>
                  <div className='flex items-center gap-2'>
                    <CheckCircle className='h-4 w-4 text-green-500' />
                    <span>{t.fullLifetimeAccess}</span>
                  </div>
                  <div className='flex items-center gap-2'>
                    <CheckCircle className='h-4 w-4 text-green-500' />
                    <span>
                      {course.totalLessons} {t.lessons} • {course.totalDuration}{" "}
                      {t.minutes}
                    </span>
                  </div>
                  <div className='flex items-center gap-2'>
                    <CheckCircle className='h-4 w-4 text-green-500' />
                    <span>{t.certificate}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Dialog open={paymentOpen} onOpenChange={setPaymentOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>QRIS Payment</DialogTitle>
            <DialogDescription>
              Scan this QR code in your e-wallet / mobile banking app to
              continue enrollment.
            </DialogDescription>
          </DialogHeader>

          {qrisPayment?.qrString ? (
            <div className='flex flex-col items-center gap-3 py-2'>
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${encodeURIComponent(qrisPayment.qrString)}`}
                alt='QRIS payment QR code'
                className='h-64 w-64 rounded-md border bg-white p-2'
              />
              <p className='text-sm text-gray-600'>
                Amount:{" "}
                <span className='font-semibold'>
                  {formatPrice(qrisPayment.amount)}
                </span>
              </p>
              {qrisPayment.expiresAt && (
                <p className='text-xs text-gray-500'>
                  Expires: {new Date(qrisPayment.expiresAt).toLocaleString()}
                </p>
              )}
              {paymentError && (
                <p className='text-xs text-red-600 text-center'>
                  {paymentError}
                </p>
              )}
            </div>
          ) : (
            <p className='text-sm text-gray-600'>Loading payment QR...</p>
          )}

          <DialogFooter>
            <Button variant='outline' onClick={() => setPaymentOpen(false)}>
              Close
            </Button>
            <Button
              onClick={confirmPaidAndEnroll}
              disabled={confirmingPayment || !qrisPayment?.id}
              className='bg-teal-600 hover:bg-teal-700 text-white'>
              {confirmingPayment ? "Checking payment..." : "I already paid"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}