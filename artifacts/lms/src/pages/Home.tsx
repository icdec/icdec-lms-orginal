import { Link } from "wouter";
import { ArrowRight, Code2, BarChart3, Cpu, Cloud, Terminal, Shield, Smartphone, Palette, Briefcase, Star, Users, BookOpen, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/Navbar";
import { CourseCard } from "@/components/CourseCard";
import { useGetFeaturedCourses, useListCategories } from "@workspace/api-client-react";
import { useLanguage } from "@/lib/i18n";

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Code2, BarChart3, Cpu, Cloud, Terminal, Shield, Smartphone, Palette, Briefcase
};

export default function Home() {
  const { data: featuredCourses, isLoading: coursesLoading } = useGetFeaturedCourses();
  const { data: categories, isLoading: catsLoading } = useListCategories();
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      <section className="bg-gradient-to-br from-primary via-primary/90 to-primary/80 text-white">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28">
          <div className="max-w-3xl">
            <h1 className="text-4xl sm:text-5xl font-bold leading-tight">
              {t.heroTitle}
            </h1>
            <p className="mt-4 text-lg text-white/80 max-w-xl">
              {t.heroSubtitle}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/courses">
                <Button size="lg" className="bg-amber-400 text-gray-900 hover:bg-amber-300 font-semibold shadow-lg border-0">
                  {t.exploreCourses}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link href="/sign-up">
                <Button size="lg" variant="outline" className="border-2 border-white text-white hover:bg-white/10 font-semibold">
                  {t.getStartedFree}
                </Button>
              </Link>
            </div>
            <div className="mt-10 flex flex-wrap gap-8">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary/70" />
                <span className="text-sm text-white/80">1M+ {t.studentsLabel}</span>
              </div>
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-primary/70" />
                <span className="text-sm text-white/80">10.000+ {t.coursesLabel}</span>
              </div>
              <div className="flex items-center gap-2">
                <Star className="h-5 w-5 text-primary/70" />
                <span className="text-sm text-white/80">4.7 {t.avgRatingLabel}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-14 bg-gray-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-8">{t.browseTopCategories}</h2>
          {catsLoading ? (
            <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-9 gap-3">
              {[...Array(9)].map((_, i) => (
                <div key={i} className="h-20 rounded-xl bg-gray-200 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-9 gap-3">
              {(categories || []).map((cat) => {
                const Icon = iconMap[cat.icon] || Code2;
                return (
                  <Link key={cat.id} href={`/courses?category=${encodeURIComponent(cat.name)}`}>
                    <div className="group flex flex-col items-center gap-2 rounded-xl border border-gray-200 bg-white p-4 hover:border-primary/30 hover:bg-primary/10 cursor-pointer transition-all">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 group-hover:bg-primary/20 flex items-center justify-center transition-colors">
                        <Icon className="h-5 w-5 text-primary" />
                      </div>
                      <span className="text-xs font-medium text-gray-700 text-center leading-tight">{cat.name}</span>
                      <span className="text-xs text-gray-400">{cat.courseCount}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <section className="py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <TrendingUp className="h-6 w-6 text-primary" />
              <h2 className="text-2xl font-bold text-gray-900">{t.trendingCourses}</h2>
            </div>
            <Link href="/courses">
              <Button variant="ghost" className="text-primary hover:text-primary font-medium">
                {t.viewAll} <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </div>

          {coursesLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="rounded-xl border border-gray-200 overflow-hidden animate-pulse">
                  <div className="aspect-video bg-gray-200" />
                  <div className="p-4 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-3/4" />
                    <div className="h-3 bg-gray-200 rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {(featuredCourses || []).slice(0, 8).map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="py-16 bg-primary text-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 text-center">
          <h2 className="text-3xl font-bold">{t.startJourney}</h2>
          <p className="mt-3 text-primary/70">{t.joinStudents}</p>
          <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/sign-up">
              <Button size="lg" className="bg-amber-400 text-gray-900 hover:bg-amber-300 font-semibold shadow border-0">
                {t.createFreeAccount}
              </Button>
            </Link>
            <Link href="/courses">
              <Button size="lg" variant="outline" className="border-2 border-white text-white hover:bg-white/10 font-semibold">
                {t.browseCourses}
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-gray-200 py-10 bg-gray-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-primary" />
            <span className="font-bold text-gray-900">ICDEC Academy</span>
          </div>
          <p className="text-sm text-gray-500">
            &copy; {new Date().getFullYear()} ICDEC. {t.footerRights}
          </p>
        </div>
      </footer>
    </div>
  );
}
