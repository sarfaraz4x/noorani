import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { AuthError, Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { AppRole, Profile } from "@/types/app";

type AuthResult = Promise<{ error: AuthError | Error | null }>;

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  role: AppRole | null;
  loading: boolean;
  profileError: string | null;
  signIn: (email: string, password: string) => AuthResult;
  signUp: (email: string, password: string, fullName: string) => AuthResult;
  verifyEmailOtp: (email: string, token: string) => AuthResult;
  resendSignupOtp: (email: string) => AuthResult;
  signInWithGoogle: () => AuthResult;
  sendPhoneOtp: (phone: string) => AuthResult;
  verifyPhoneOtp: (phone: string, token: string) => AuthResult;
  requestPasswordReset: (email: string) => AuthResult;
  updatePassword: (password: string) => AuthResult;
  refreshProfile: () => Promise<void>;
  signOut: () => AuthResult;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const normalizeProfile = (row: Record<string, unknown>, user: User): Profile => ({
  id: String(row.id),
  full_name: String(row.full_name || user.user_metadata.full_name || user.email?.split("@")[0] || "Student"),
  avatar_url: typeof row.avatar_url === "string" ? row.avatar_url : null,
  email: user.email ?? null,
  phone: user.phone ?? null,
  role: (["student", "teacher", "super_admin"].includes(String(row.role)) ? row.role : "student") as AppRole,
  learning_goal: (row.learning_goal as Profile["learning_goal"]) ?? null,
  streak_count: Number(row.streak_count || 0),
  longest_streak: Number(row.longest_streak || 0),
  total_minutes_learned: Number(row.total_minutes_learned || 0),
  last_active_date: typeof row.last_active_date === "string" ? row.last_active_date : null,
  preferred_language: String(row.preferred_language || "en"),
  created_at: String(row.created_at || new Date().toISOString()),
  updated_at: String(row.updated_at || new Date().toISOString()),
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);

  const loadProfile = async (user: User) => {
    setProfileError(null);
    const initial = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
    let profileData: unknown = initial.data;
    let profileLoadError = initial.error;
    if (!profileData && !profileLoadError) {
      const repaired = await supabase.rpc("ensure_my_profile").single();
      profileData = repaired.data;
      profileLoadError = repaired.error;
    }
    if (profileLoadError || !profileData) {
      setProfile(null);
      setProfileError(profileLoadError?.message || "Your profile could not be loaded.");
      return;
    }
    setProfile(normalizeProfile(profileData as Record<string, unknown>, user));
  };

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      setSession(data.session);
      if (data.session?.user) await loadProfile(data.session.user);
      if (active) setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      if (nextSession?.user) {
        queueMicrotask(() => loadProfile(nextSession.user));
      } else {
        setProfile(null);
        setProfileError(null);
      }
      setLoading(false);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    user: session?.user ?? null,
    session,
    profile,
    role: profile?.role ?? null,
    loading,
    profileError,
    signIn: async (email, password) => {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      return { error };
    },
    signUp: async (email, password, fullName) => {
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() },
        },
      });
      return { error };
    },
    verifyEmailOtp: async (email, token) => {
      const { error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: token.trim(),
        type: "signup",
      });
      return { error };
    },
    resendSignupOtp: async (email) => {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
      });
      return { error };
    },
    signInWithGoogle: async () => {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      return { error };
    },
    sendPhoneOtp: async (phone) => {
      const { error } = await supabase.auth.signInWithOtp({ phone: phone.trim() });
      return { error };
    },
    verifyPhoneOtp: async (phone, token) => {
      const { error } = await supabase.auth.verifyOtp({ phone: phone.trim(), token: token.trim(), type: "sms" });
      return { error };
    },
    requestPasswordReset: async (email) => {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      });
      return { error };
    },
    updatePassword: async (password) => {
      const { error } = await supabase.auth.updateUser({ password });
      return { error };
    },
    refreshProfile: async () => {
      if (session?.user) await loadProfile(session.user);
    },
    signOut: async () => {
      const { error } = await supabase.auth.signOut();
      return { error };
    },
  }), [loading, profile, profileError, session]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
