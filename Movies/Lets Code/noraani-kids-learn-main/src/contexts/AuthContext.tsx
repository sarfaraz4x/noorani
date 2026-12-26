import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { AuthError, Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { AppRole, Profile } from "@/types/app";

type AuthResult = Promise<{ error: AuthError | Error | null; accountExists?: boolean }>;

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  role: AppRole | null;
  loading: boolean;
  profileError: string | null;
  signIn: (email: string, password: string) => AuthResult;
  signUp: (email: string, password: string, fullName: string, contactPhone: string) => AuthResult;
  signInWithGoogle: () => AuthResult;
  sendPhoneOtp: (phone: string) => AuthResult;
  verifyPhoneOtp: (phone: string, token: string) => AuthResult;
  requestPasswordReset: (email: string) => AuthResult;
  updatePassword: (password: string) => AuthResult;
  deleteAccount: () => AuthResult;
  refreshProfile: () => Promise<void>;
  signOut: () => AuthResult;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const normalizeProfile = (row: Record<string, unknown>, user: User): Profile => ({
  id: String(row.id),
  full_name: String(row.full_name || user.user_metadata.full_name || user.email?.split("@")[0] || "Student"),
  avatar_url: typeof row.avatar_url === "string" ? row.avatar_url : null,
  email: user.email ?? null,
  phone: typeof row.phone === "string" ? row.phone : user.phone ?? null,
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
    signUp: async (email, password, fullName, contactPhone) => {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim(), phone: contactPhone },
        },
      });
      const errorCode = String(error?.code || "").toLowerCase();
      const errorMessage = String(error?.message || "").toLowerCase();
      const accountExists = ["email_exists", "user_already_exists"].includes(errorCode)
        || errorMessage.includes("already registered")
        || errorMessage.includes("already exists")
        || Boolean(data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0);
      if (accountExists) return { error: new Error("This email already has an account. Please login."), accountExists: true };
      if (error) return { error };
      if (!data.session) return { error: new Error("Automatic login is unavailable. Confirm that email verification is disabled in Supabase, then try again.") };
      if (data.user) {
        const profileResult = await supabase.from("profiles").update({ phone: contactPhone }).eq("id", data.user.id);
        if (!profileResult.error) await loadProfile(data.user);
      }
      return { error: null, accountExists: false };
    },
    signInWithGoogle: async () => {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      return { error };
    },
    sendPhoneOtp: async (phone) => {
      const { error } = await supabase.auth.signInWithOtp({
        phone: phone.trim(),
        options: { channel: "sms", shouldCreateUser: true },
      });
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
    deleteAccount: async () => {
      const { data, error } = await supabase.functions.invoke("delete-account", {
        body: { confirmation: "DELETE" },
      });
      if (error) return { error };
      if (data?.error) return { error: new Error(data.error) };
      await supabase.auth.signOut({ scope: "local" });
      return { error: null };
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
