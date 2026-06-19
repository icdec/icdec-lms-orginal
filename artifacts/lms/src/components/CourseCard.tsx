import { Link } from "wouter";
import { Star, Clock, BookOpen } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Course } from "@workspace/api-client-react";
import { useLanguage } from "@/lib/i18n";

interface CourseCardProps {
  course: Course;
}

export function CourseCard({ course }: CourseCardProps) {
  const { t, formatPrice, levelLabel } = useLanguage();

  const levelColors: Record<string, string> = {
    beginner: "bg-green-100 text-green-700",
    intermediate: "bg-cyan-100 text-cyan-700",
    advanced: "bg-orange-100 text-orange-700",
  };

  return (
    <Link href={`/courses/${course.id}`}>
      <div className="group cursor-pointer rounded-xl border border-gray-200 bg-white overflow-hidden hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5 h-full flex flex-col">
        <div className="relative overflow-hidden aspect-video bg-gray-100">
          {course.thumbnail ? (
            <img
              src={course.thumbnail}
              alt={course.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-cyan-200">
              <BookOpen className="h-12 w-12 from-primary/80" />
            </div>
          )}
          <div className="absolute top-2 left-2">
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${levelColors[course.level] || "bg-gray-100 text-gray-700"}`}>
              {levelLabel(course.level)}
            </span>
          </div>
          {course.isFree && (
            <div className="absolute top-2 right-2 bg-green-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
              {t.free}
            </div>
          )}
        </div>
        <div className="p-4 flex flex-col flex-1">
          <h3 className="font-semibold text-gray-900 text-sm leading-tight line-clamp-2 group-hover:from-primary transition-colors">
            {course.title}
          </h3>
          <p className="text-xs text-gray-500 mt-1">{course.instructor}</p>
          <p className="text-xs text-gray-400 mt-1 line-clamp-2 flex-1">{course.shortDescription}</p>
          <div className="mt-3 flex items-center gap-1">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span className="text-xs font-bold text-amber-700">{course.rating.toFixed(1)}</span>
            <span className="text-xs text-gray-400 ml-1">({course.enrollmentCount.toLocaleString()})</span>
          </div>
          <div className="mt-2 flex items-center gap-3 text-xs text-gray-400">
            <span className="flex items-center gap-1">
              <BookOpen className="h-3 w-3" />
              {course.totalLessons} {t.lessons}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {course.totalDuration}{t.minutes}
            </span>
          </div>
          <div className="mt-3 border-t pt-3 flex items-center justify-between">
            <div>
              {course.isFree ? (
                <span className="text-lg font-bold text-green-600">{t.free}</span>
              ) : (
                <span className="text-lg font-bold text-gray-900">{formatPrice(course.price)}</span>
              )}
            </div>
            <Badge variant="secondary" className="text-xs">
              {course.category}
            </Badge>
          </div>
        </div>
      </div>
    </Link>
  );
}
