import { Link } from "wouter";
import { BookOpen, Clock, TrendingUp, ArrowRight, Play, CalendarCheck } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useGetMyEnrollments } from "@workspace/api-client-react";
import { useUser } from "@clerk/react";
import { useLanguage } from "@/lib/i18n";

export default function Dashboard() {
  const { user } = useUser();
  const { data: enrollments, isLoading } = useGetMyEnrollments();
  const { t } = useLanguage();

  const inProgress = (enrollments || []).filter((e) => e.progress > 0 && e.progress < 100);
  const notStarted = (enrollments || []).filter((e) => e.progress === 0);
  const completed = (enrollments || []).filter((e) => e.progress === 100);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">
            {t.welcomeBack}, {user?.firstName || "learner"}!
          </h1>
          <p className="text-gray-500 mt-1">{t.continueJourney}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="rounded-xl bg-white border border-gray-200 p-5 flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-teal-100 flex items-center justify-center">
              <BookOpen className="h-6 w-6 text-teal-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900">{(enrollments || []).length}</div>
              <div className="text-sm text-gray-500">{t.enrolledCourses}</div>
            </div>
          </div>
          <div className="rounded-xl bg-white border border-gray-200 p-5 flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-cyan-100 flex items-center justify-center">
              <TrendingUp className="h-6 w-6 text-cyan-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900">{inProgress.length}</div>
              <div className="text-sm text-gray-500">{t.inProgress}</div>
            </div>
          </div>
          <div className="rounded-xl bg-white border border-gray-200 p-5 flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
              <Clock className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-900">{completed.length}</div>
              <div className="text-sm text-gray-500">{t.completed}</div>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-28 rounded-xl bg-gray-200 animate-pulse" />
            ))}
          </div>
        ) : (enrollments || []).length === 0 ? (
          <div className="text-center py-20 bg-white rounded-xl border border-gray-200">
            <BookOpen className="h-16 w-16 text-gray-200 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-700">{t.noCoursesYet}</h3>
            <p className="text-gray-500 mt-2">{t.startLearning}</p>
            <Link href="/courses">
              <Button className="mt-6 bg-teal-600 hover:bg-teal-700 text-white">
                {t.exploreCourses} <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {inProgress.length > 0 && (
              <section>
                <h2 className="text-lg font-bold text-gray-900 mb-4">{t.continueLearning}</h2>
                <div className="space-y-3">
                  {inProgress.map((enrollment) => (
                    <EnrollmentCard key={enrollment.id} enrollment={enrollment} />
                  ))}
                </div>
              </section>
            )}

            {notStarted.length > 0 && (
              <section>
                <h2 className="text-lg font-bold text-gray-900 mb-4">{t.notStarted}</h2>
                <div className="space-y-3">
                  {notStarted.map((enrollment) => (
                    <EnrollmentCard key={enrollment.id} enrollment={enrollment} />
                  ))}
                </div>
              </section>
            )}

            {completed.length > 0 && (
              <section>
                <h2 className="text-lg font-bold text-gray-900 mb-4">{t.completed}</h2>
                <div className="space-y-3">
                  {completed.map((enrollment) => (
                    <EnrollmentCard key={enrollment.id} enrollment={enrollment} />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function EnrollmentCard({ enrollment }: { enrollment: any }) {
  const { t, lang } = useLanguage();
  const isComplete = enrollment.progress === 100;

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString(lang === "id" ? "id-ID" : "en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <div className="flex items-center gap-4 bg-white rounded-xl border border-gray-200 p-4 hover:shadow-sm transition-shadow">
      <div className="h-16 w-24 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
        {enrollment.course?.thumbnail ? (
          <img src={enrollment.course.thumbnail} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <BookOpen className="h-6 w-6 text-gray-300" />
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <h3 className="font-semibold text-gray-900 truncate">{enrollment.course?.title}</h3>
        <p className="text-sm text-gray-500">{enrollment.course?.instructor}</p>
        <div className="mt-2">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-gray-500">{enrollment.progress}% {t.percentComplete}</span>
            <span className="text-xs text-gray-400">{enrollment.completedLessons?.length || 0}/{enrollment.course?.totalLessons || 0} {t.lessons}</span>
          </div>
          <Progress value={enrollment.progress} className={`h-1.5 ${isComplete ? "[&>div]:bg-green-500" : ""}`} />
        </div>
        {isComplete && enrollment.courseCompletedAt && (
          <div className="mt-2 flex items-center gap-1.5 text-xs text-green-700 font-medium">
            <CalendarCheck className="h-3.5 w-3.5 shrink-0" />
            {t.completedOn} {formatDate(enrollment.courseCompletedAt)}
          </div>
        )}
        {!isComplete && enrollment.lastAccessedAt && (
          <div className="mt-1.5 flex items-center gap-1.5 text-xs text-gray-400">
            <Clock className="h-3 w-3 shrink-0" />
            {t.lastActivity}: {formatDate(enrollment.lastAccessedAt)}
          </div>
        )}
      </div>
      <Link href={`/learn/${enrollment.courseId}`}>
        <Button size="sm" className={`flex-shrink-0 ${isComplete ? "bg-green-600 hover:bg-green-700" : "bg-teal-600 hover:bg-teal-700"} text-white`}>
          <Play className="h-4 w-4 mr-1" />
          {enrollment.progress === 0 ? t.start : t.continueBtn}
        </Button>
      </Link>
    </div>
  );
}
