import { useGetMe } from "@workspace/api-client-react";

export function useAdmin() {
  const { data: me, isLoading } = useGetMe();
  return {
    isAdmin: me?.role === "admin",
    isInstructor: me?.role === "instructor",
    isInstructorOrAdmin: me?.role === "instructor" || me?.role === "admin",
    isLoading,
    user: me,
  };
}
