import { createContext, useContext, useState, ReactNode } from "react";

export type Language = "id" | "en";

export const translations = {
  id: {
    explore: "Jelajahi",
    myLearning: "Pembelajaran Saya",
    admin: "Admin",
    logIn: "Masuk",
    signUp: "Daftar",
    searchPlaceholder: "Cari apa saja...",
    heroTitle: "Kembangkan keahlian chip design bersama instruktur terbaik!",
    heroSubtitle: "Akses ribuan kursus dari instruktur berstandar internasional. Mulai belajar hari ini.",
    exploreCourses: "Jelajahi Kursus",
    getStartedFree: "Mulai Gratis",
    studentsLabel: "Pelajar",
    coursesLabel: "Kursus",
    avgRatingLabel: "Rating Rata-rata",
    browseTopCategories: "Jelajahi Kategori Utama",
    trendingCourses: "Kursus Trending",
    viewAll: "Lihat semua",
    startJourney: "Mulai perjalanan belajarmu hari ini",
    joinStudents: "Bergabung dengan lebih dari 1 juta pelajar di seluruh dunia",
    createFreeAccount: "Buat akun gratis",
    browseCourses: "Jelajahi kursus",
    footerRights: "Hak cipta dilindungi.",
    allCourses: "Semua Kursus",
    coursesAvailable: "kursus tersedia",
    browseCatalog: "Telusuri katalog kami",
    searchCourses: "Cari kursus...",
    allCategories: "Semua Kategori",
    allLevels: "Semua Level",
    beginnerLevel: "Pemula",
    intermediateLevel: "Menengah",
    advancedLevel: "Lanjutan",
    clearFilters: "Hapus filter",
    noCoursesFound: "Tidak ada kursus yang ditemukan",
    adjustFilters: "Coba sesuaikan filter atau kata pencarian Anda",
    previous: "Sebelumnya",
    next: "Selanjutnya",
    page: "Halaman",
    of: "dari",
    lessons: "pelajaran",
    minutes: "mnt",
    free: "Gratis",
    backToCourses: "Kembali ke kursus",
    students: "pelajar",
    byInstructor: "oleh",
    previewLabel: "Pratinjau",
    aboutCourse: "Tentang kursus ini",
    courseContent: "Konten Kursus",
    enrollNow: "Daftar Sekarang",
    continueLearningBtn: "Lanjutkan Belajar",
    enrolling: "Mendaftar...",
    fullLifetimeAccess: "Akses seumur hidup",
    certificate: "Sertifikat penyelesaian",
    courseNotFound: "Kursus tidak ditemukan",
    welcomeBack: "Selamat datang kembali",
    continueJourney: "Lanjutkan perjalanan belajarmu",
    enrolledCourses: "Kursus Terdaftar",
    inProgress: "Sedang Berjalan",
    completed: "Selesai",
    noCoursesYet: "Belum ada kursus",
    startLearning: "Mulai belajar dengan mendaftar ke sebuah kursus",
    continueLearning: "Lanjutkan Belajar",
    notStarted: "Belum Dimulai",
    start: "Mulai",
    continueBtn: "Lanjutkan",
    courseLabel: "Kursus",
    markComplete: "Tandai Selesai",
    completedLabel: "Selesai",
    lessonLabel: "Pelajaran",
    noLessons: "Tidak ada pelajaran tersedia",
    notEnrolled: "Anda tidak terdaftar di kursus ini",
    goToCourse: "Ke Halaman Kursus",
    percentComplete: "selesai",
    courseCount: "kursus",
    logOut: "Keluar",
    completedOn: "Selesai pada",
    lastActivity: "Terakhir diakses",
    instructor: "Instruktur",
    instructorPanel: "Panel Instruktur",
  },
  en: {
    explore: "Explore",
    myLearning: "My Learning",
    admin: "Admin",
    logIn: "Log in",
    signUp: "Sign up",
    searchPlaceholder: "Search for anything...",
    heroTitle: "Build in-demand skills with expert-led courses",
    heroSubtitle: "Access thousands of courses taught by world-class instructors. Start learning today.",
    exploreCourses: "Explore Courses",
    getStartedFree: "Get Started Free",
    studentsLabel: "Students",
    coursesLabel: "Courses",
    avgRatingLabel: "Avg Rating",
    browseTopCategories: "Browse Top Categories",
    trendingCourses: "Trending Courses",
    viewAll: "View all",
    startJourney: "Start your learning journey today",
    joinStudents: "Join over 1 million students worldwide learning new skills",
    createFreeAccount: "Create a free account",
    browseCourses: "Browse courses",
    footerRights: "All rights reserved.",
    allCourses: "All Courses",
    coursesAvailable: "courses available",
    browseCatalog: "Browse our catalog",
    searchCourses: "Search courses...",
    allCategories: "All Categories",
    allLevels: "All Levels",
    beginnerLevel: "Beginner",
    intermediateLevel: "Intermediate",
    advancedLevel: "Advanced",
    clearFilters: "Clear filters",
    noCoursesFound: "No courses found",
    adjustFilters: "Try adjusting your filters or search terms",
    previous: "Previous",
    next: "Next",
    page: "Page",
    of: "of",
    lessons: "lessons",
    minutes: "min",
    free: "Free",
    backToCourses: "Back to courses",
    students: "students",
    byInstructor: "by",
    previewLabel: "Preview",
    aboutCourse: "About this course",
    courseContent: "Course Content",
    enrollNow: "Enroll Now",
    continueLearningBtn: "Continue Learning",
    enrolling: "Enrolling...",
    fullLifetimeAccess: "Full lifetime access",
    certificate: "Certificate of completion",
    courseNotFound: "Course not found",
    welcomeBack: "Welcome back",
    continueJourney: "Continue your learning journey",
    enrolledCourses: "Enrolled Courses",
    inProgress: "In Progress",
    completed: "Completed",
    noCoursesYet: "No courses yet",
    startLearning: "Start learning by enrolling in a course",
    continueLearning: "Continue Learning",
    notStarted: "Not Started",
    start: "Start",
    continueBtn: "Continue",
    courseLabel: "Course",
    markComplete: "Mark as Complete",
    completedLabel: "Completed",
    lessonLabel: "Lesson",
    noLessons: "No lessons available",
    notEnrolled: "You are not enrolled in this course",
    goToCourse: "Go to Course",
    percentComplete: "complete",
    courseCount: "courses",
    logOut: "Log out",
    completedOn: "Completed on",
    lastActivity: "Last accessed",
    instructor: "Instructor",
    instructorPanel: "Instructor Panel",
  },
};

export type TranslationKeys = typeof translations.en;

interface LanguageContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  t: TranslationKeys;
  formatPrice: (price: number, isFree?: boolean) => string;
  levelLabel: (level: string) => string;
}

const LanguageContext = createContext<LanguageContextType | null>(null);

const IDR_RATE = 16000;

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      return (localStorage.getItem("learnhub_lang") as Language) || "id";
    } catch {
      return "id";
    }
  });

  const setLang = (l: Language) => {
    setLangState(l);
    try { localStorage.setItem("learnhub_lang", l); } catch {}
  };

  const t = translations[lang];

  const formatPrice = (price: number, isFree?: boolean) => {
    if (isFree || price === 0) return t.free;
    if (lang === "id") {
      const idr = Math.round(price * IDR_RATE);
      return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
      }).format(idr);
    }
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(price);
  };

  const levelLabel = (level: string) => {
    if (level === "beginner") return t.beginnerLevel;
    if (level === "intermediate") return t.intermediateLevel;
    if (level === "advanced") return t.advancedLevel;
    return level;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, formatPrice, levelLabel }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
