import { Link, useLocation } from "wouter";
import { useUser, useClerk, Show } from "@clerk/react";
import {
  BookOpen,
  Search,
  X,
  Menu,
  Globe,
  LogOut,
  GraduationCap,
  LayoutDashboard,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdmin } from "@/hooks/useAdmin";
import { useLanguage } from "@/lib/i18n";

interface NavbarProps {
  onSearch?: (q: string) => void;
}

export function Navbar({ onSearch }: NavbarProps) {
  const { user } = useUser();
  const { signOut } = useClerk();
  const { isAdmin, isInstructor } = useAdmin();
  const { t, lang, setLang } = useLanguage();
  const [search, setSearch] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [, navigate] = useLocation();
  const displayName =
    `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim() ||
    user?.emailAddresses?.[0]?.emailAddress ||
    "User";

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearch) {
      onSearch(search);
    } else {
      navigate(`/courses?search=${encodeURIComponent(search)}`);
    }
  };

  const toggleLang = () => setLang(lang === "id" ? "en" : "id");

  return (
    <header className="sticky top-0 z-50 border-b border-gray-200 bg-white shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2 shrink-0">
          {/* <BookOpen className="h-7 w-7 text-teal-600" /> */}
          <img
            src="/icdec_no_bg.png"
            alt="ICDEC Academy"
            className="h-7 w-7 object-contain"
          />
          <span className="text-xl font-bold text-gray-900">ICDEC Academy</span>
        </Link>

        <form
          onSubmit={handleSearch}
          className="hidden flex-1 max-w-md md:flex"
        >
          <div className="relative w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="pl-9 pr-4 rounded-full border-gray-300 focus:border-primary"
            />
          </div>
        </form>

        <nav className="hidden items-center gap-2 md:flex">
          <Link href="/courses">
            <Button variant="ghost" size="sm">
              {t.explore}
            </Button>
          </Link>

          <Show when="signed-in">
            <Link href="/dashboard">
              <Button variant="ghost" size="sm">
                {t.myLearning}
              </Button>
            </Link>
            {isAdmin && (
              <Link href="/admin">
                <Button variant="ghost" size="sm" className="gap-1.5">
                  <LayoutDashboard className="h-4 w-4" />
                  {t.admin}
                </Button>
              </Link>
            )}
            {!isAdmin && isInstructor && (
              <Link href="/instructor">
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 text-primary"
                >
                  <GraduationCap className="h-4 w-4" />
                  {t.instructorPanel}
                </Button>
              </Link>
            )}
            <div className="flex items-center gap-2 ml-2">
              {user?.imageUrl ? (
                <img
                  src={user.imageUrl}
                  alt=""
                  className="h-8 w-8 rounded-full object-cover"
                />
              ) : (
                <div className="h-8 w-8 rounded-full bg-primary/30 flex items-center justify-center text-white text-sm font-medium">
                  {user?.firstName?.[0] ||
                    user?.emailAddresses?.[0]?.emailAddress?.[0]?.toUpperCase() ||
                    "U"}
                </div>
              )}
              <span className="text-sm text-gray-700 font-medium">
                {displayName}
              </span>
              <button
                onClick={() => signOut(() => navigate("/"))}
                title={t.logOut}
                className="ml-1 p-1.5 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </Show>

          <Show when="signed-out">
            <Link href="/sign-in">
              <Button variant="ghost" size="sm">
                {t.logIn}
              </Button>
            </Link>
            <Link href="/sign-up">
              <Button
                size="sm"
                className="bg-primary hover:bg-primary/80 text-white"
              >
                {t.signUp}
              </Button>
            </Link>
          </Show>

          <button
            onClick={toggleLang}
            className="flex items-center gap-1.5 ml-1 px-2.5 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-sm font-medium text-gray-600 transition-colors"
            title={lang === "id" ? "Switch to English" : "Ganti ke Indonesia"}
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{lang === "id" ? "ID" : "EN"}</span>
          </button>
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          <button
            onClick={toggleLang}
            className="flex items-center gap-1 px-2 py-1 rounded border border-gray-200 text-xs font-medium text-gray-600"
          >
            <Globe className="h-3 w-3" />
            {lang === "id" ? "ID" : "EN"}
          </button>
          <button onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? (
              <X className="h-6 w-6" />
            ) : (
              <Menu className="h-6 w-6" />
            )}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-gray-100 bg-white px-4 py-3 space-y-2">
          <form onSubmit={handleSearch} className="mb-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="pl-9 rounded-full"
              />
            </div>
          </form>
          <Link href="/courses" onClick={() => setMenuOpen(false)}>
            <Button variant="ghost" className="w-full justify-start">
              {t.explore}
            </Button>
          </Link>
          <Show when="signed-in">
            <Link href="/dashboard" onClick={() => setMenuOpen(false)}>
              <Button variant="ghost" className="w-full justify-start">
                {t.myLearning}
              </Button>
            </Link>
            {isAdmin && (
              <Link href="/admin" onClick={() => setMenuOpen(false)}>
                <Button
                  variant="ghost"
                  className="w-full justify-start gap-1.5"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  {t.admin}
                </Button>
              </Link>
            )}
            {!isAdmin && isInstructor && (
              <Link href="/instructor" onClick={() => setMenuOpen(false)}>
                <Button
                  variant="ghost"
                  className="w-full justify-start gap-1.5 text-primary"
                >
                  <GraduationCap className="h-4 w-4" />
                  {t.instructorPanel}
                </Button>
              </Link>
            )}
            <Button
              variant="ghost"
              className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50"
              onClick={() => {
                setMenuOpen(false);
                signOut(() => navigate("/"));
              }}
            >
              <LogOut className="h-4 w-4 mr-2" />
              {t.logOut}
            </Button>
          </Show>
          <Show when="signed-out">
            <Link href="/sign-in" onClick={() => setMenuOpen(false)}>
              <Button variant="ghost" className="w-full justify-start">
                {t.logIn}
              </Button>
            </Link>
            <Link href="/sign-up" onClick={() => setMenuOpen(false)}>
              <Button className="w-full bg-primary hover:bg-primary/80 text-white">
                {t.signUp}
              </Button>
            </Link>
          </Show>
        </div>
      )}
    </header>
  );
}
