import { useState, useEffect } from "react";
import { useSearch } from "wouter";
import { Search, SlidersHorizontal } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { CourseCard } from "@/components/CourseCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useListCourses, useListCategories } from "@workspace/api-client-react";
import { useLanguage } from "@/lib/i18n";

export default function Courses() {
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const initialSearch = params.get("search") || "";
  const initialCategory = params.get("category") || "";
  const { t } = useLanguage();

  const [search, setSearch] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [category, setCategory] = useState(initialCategory);
  const [level, setLevel] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, category, level]);

  const { data, isLoading } = useListCourses({
    search: debouncedSearch || undefined,
    category: category || undefined,
    level: level || undefined,
    page,
    limit: 12,
  });

  const { data: categories } = useListCategories();

  const courses = data?.courses || [];
  const totalPages = data?.totalPages || 1;

  const levels = [
    { value: "", label: t.allLevels },
    { value: "beginner", label: t.beginnerLevel },
    { value: "intermediate", label: t.intermediateLevel },
    { value: "advanced", label: t.advancedLevel },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar onSearch={setSearch} />

      <div className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          <h1 className="text-2xl font-bold text-gray-900">{t.allCourses}</h1>
          <p className="mt-1 text-gray-500 text-sm">
            {data?.total !== undefined
              ? `${data.total.toLocaleString()} ${t.coursesAvailable}`
              : t.browseCatalog}
          </p>

          <div className="mt-4 flex flex-wrap gap-3 items-center">
            <div className="relative flex-1 min-w-48 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchCourses}
                className="pl-9"
              />
            </div>

            <div className="flex gap-2 flex-wrap">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-lg border border-gray-300 text-sm px-3 py-2 bg-white focus:outline-none focus:border-teal-500"
              >
                <option value="">{t.allCategories}</option>
                {(categories || []).map((cat) => (
                  <option key={cat.id} value={cat.name}>{cat.name}</option>
                ))}
              </select>

              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="rounded-lg border border-gray-300 text-sm px-3 py-2 bg-white focus:outline-none focus:border-teal-500"
              >
                {levels.map((l) => (
                  <option key={l.value} value={l.value}>{l.label}</option>
                ))}
              </select>

              {(search || category || level) && (
                <Button variant="ghost" size="sm" onClick={() => { setSearch(""); setCategory(""); setLevel(""); }}>
                  {t.clearFilters}
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(12)].map((_, i) => (
              <div key={i} className="rounded-xl border border-gray-200 overflow-hidden animate-pulse">
                <div className="aspect-video bg-gray-200" />
                <div className="p-4 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4" />
                  <div className="h-3 bg-gray-200 rounded w-1/2" />
                  <div className="h-3 bg-gray-200 rounded w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : courses.length === 0 ? (
          <div className="text-center py-20">
            <SlidersHorizontal className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-700">{t.noCoursesFound}</h3>
            <p className="text-gray-500 mt-2">{t.adjustFilters}</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {courses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-10 flex justify-center gap-2">
                <Button
                  variant="outline"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  {t.previous}
                </Button>
                <span className="flex items-center px-4 text-sm text-gray-600">
                  {t.page} {page} {t.of} {totalPages}
                </span>
                <Button
                  variant="outline"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                >
                  {t.next}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
