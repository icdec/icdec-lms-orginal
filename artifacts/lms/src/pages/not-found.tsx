import { Link } from "wouter";
import { BookOpen, Home } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="flex justify-center mb-6">
          <BookOpen className="h-16 w-16 text-violet-300" />
        </div>
        <h1 className="text-6xl font-bold text-violet-600">404</h1>
        <h2 className="text-2xl font-bold text-gray-900 mt-3">Page not found</h2>
        <p className="text-gray-500 mt-2">Oops! The page you're looking for doesn't exist.</p>
        <div className="mt-8 flex gap-3 justify-center">
          <Link href="/">
            <Button className="bg-violet-600 hover:bg-violet-700 text-white">
              <Home className="h-4 w-4 mr-2" /> Go Home
            </Button>
          </Link>
          <Link href="/courses">
            <Button variant="outline">Browse Courses</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
