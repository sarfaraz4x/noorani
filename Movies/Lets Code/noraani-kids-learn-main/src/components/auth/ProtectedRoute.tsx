import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import type { AppRole } from "@/types/app";

export function ProtectedRoute({ roles }: { roles?: AppRole[] }) {
  const { user, role, loading, profileError } = useAuth();
  const location = useLocation();

  if (loading) return <div className="grid min-h-screen place-items-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (!user) return <Navigate to="/auth?login=true" replace state={{ from: location.pathname }} />;
  if (profileError || !role) return <div className="grid min-h-screen place-items-center p-6"><div className="max-w-lg rounded-2xl border bg-white p-8 text-center"><h1 className="text-xl font-bold">Profile unavailable</h1><p className="mt-2 text-muted-foreground">{profileError || "Your account does not have a valid Alafaque profile or role."}</p><p className="mt-4 text-sm text-muted-foreground">The website will not invent a local role. Ask an administrator to repair the shared profile record.</p></div></div>;
  if (roles && !roles.includes(role)) {
    const target = role === "super_admin" ? "/admin" : role === "teacher" ? "/teacher" : "/app";
    return <Navigate to={target} replace />;
  }
  return <Outlet />;
}
