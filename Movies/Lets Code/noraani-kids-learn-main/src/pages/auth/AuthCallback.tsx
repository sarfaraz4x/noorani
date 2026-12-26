import { useEffect } from "react";
import { Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

export default function AuthCallback() {
  const { user, role, loading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => { if (!loading && user && role) {
    const from = sessionStorage.getItem("checkoutReturn");
    sessionStorage.removeItem("checkoutReturn");
    navigate(from?.startsWith("/checkout/quranic-700?") ? from : role === "super_admin" ? "/admin" : role === "teacher" ? "/teacher" : "/app", { replace: true }); } else if (!loading && !user) navigate("/auth", { replace: true }); }, [loading, navigate, role, user]);
  return <div className="grid min-h-screen place-items-center"><div className="text-center"><Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" /><p className="mt-3">Completing secure sign-in…</p></div></div>;
}
