import { useState } from "react";
import { Users, Search, Shield, User, GraduationCap } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useListUsers, useUpdateUser, getListUsersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

type Role = "student" | "instructor" | "admin";

const ROLE_CYCLE: Record<Role, Role> = {
  student: "instructor",
  instructor: "admin",
  admin: "student",
};

const ROLE_CONFIG: Record<Role, { label: string; badge: string; icon: React.ReactNode }> = {
  student: {
    label: "Student",
    badge: "bg-gray-100 text-gray-600 border-0",
    icon: <User className="h-3 w-3 mr-1" />,
  },
  instructor: {
    label: "Instructor",
    badge: "bg-teal-100 text-teal-700 border-0",
    icon: <GraduationCap className="h-3 w-3 mr-1" />,
  },
  admin: {
    label: "Admin",
    badge: "bg-violet-100 text-violet-700 border-0",
    icon: <Shield className="h-3 w-3 mr-1" />,
  },
};

export default function AdminUsers() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading } = useListUsers({ page, limit: 20, search: search || undefined });
  const updateUser = useUpdateUser();

  const users = data?.users || [];
  const totalPages = data?.totalPages || 1;

  const handleSetRole = (userId: string, currentRole: Role, newRole: Role) => {
    if (currentRole === newRole) return;
    updateUser.mutate(
      { userId, data: { role: newRole } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
          toast({ title: `Role changed to ${ROLE_CONFIG[newRole].label}` });
        },
        onError: () => toast({ title: "Error", description: "Failed to update user", variant: "destructive" }),
      }
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Users className="h-6 w-6 text-violet-600" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Manage Users</h1>
              <p className="text-gray-500 text-sm">{data?.total ?? 0} registered users</p>
            </div>
          </div>
        </div>

        <div className="mb-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search by name or email..."
              className="pl-9"
            />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {isLoading ? (
            <div className="p-8 space-y-3">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="h-14 bg-gray-100 rounded animate-pulse" />
              ))}
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-16">
              <Users className="h-12 w-12 text-gray-200 mx-auto mb-3" />
              <p className="text-gray-500">No users found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50">
                    <th className="text-left px-4 py-3 font-semibold text-gray-600">User</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-600 hidden sm:table-cell">Email</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-600 hidden md:table-cell">Enrolled</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-600 hidden lg:table-cell">Joined</th>
                    <th className="text-left px-4 py-3 font-semibold text-gray-600">Role</th>
                    <th className="text-right px-4 py-3 font-semibold text-gray-600">Set Role</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => {
                    const role = (user.role as Role) || "student";
                    const config = ROLE_CONFIG[role];
                    return (
                      <tr key={user.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {user.imageUrl ? (
                              <img src={user.imageUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
                            ) : (
                              <div className="h-8 w-8 rounded-full bg-violet-100 flex items-center justify-center">
                                <User className="h-4 w-4 text-violet-600" />
                              </div>
                            )}
                            <div>
                              <p className="font-medium text-gray-900">
                                {[user.firstName, user.lastName].filter(Boolean).join(" ") || "Unknown"}
                              </p>
                              <p className="text-xs text-gray-400 sm:hidden">{user.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 hidden sm:table-cell text-gray-600">{user.email}</td>
                        <td className="px-4 py-3 hidden md:table-cell text-gray-600">{user.enrollmentCount ?? 0} courses</td>
                        <td className="px-4 py-3 hidden lg:table-cell text-gray-500 text-xs">
                          {new Date(user.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3">
                          <Badge className={config.badge}>
                            {config.icon}
                            {config.label}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {(["student", "instructor", "admin"] as Role[]).map((r) => (
                              <Button
                                key={r}
                                variant={role === r ? "default" : "ghost"}
                                size="sm"
                                className={`text-xs h-7 px-2 ${
                                  role === r
                                    ? r === "admin"
                                      ? "bg-violet-600 hover:bg-violet-700"
                                      : r === "instructor"
                                      ? "bg-teal-600 hover:bg-teal-700"
                                      : "bg-gray-500 hover:bg-gray-600"
                                    : ""
                                }`}
                                onClick={() => handleSetRole(user.id, role, r)}
                                disabled={updateUser.isPending || role === r}
                              >
                                {ROLE_CONFIG[r].label}
                              </Button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {totalPages > 1 && (
          <div className="mt-4 flex justify-center gap-2">
            <Button variant="outline" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
              Previous
            </Button>
            <span className="flex items-center px-4 text-sm text-gray-600">
              Page {page} of {totalPages}
            </span>
            <Button variant="outline" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
              Next
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
