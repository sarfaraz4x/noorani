import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";

export default function Auth() {
  const [params] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const auth = useAuth();
  const [tab, setTab] = useState(params.get("login") === "true" ? "login" : "signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [emailOtp, setEmailOtp] = useState("");
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [phoneOtp, setPhoneOtp] = useState("");
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!auth.user || !auth.role) return;
    const requested = (location.state as { from?: string } | null)?.from;
    navigate(requested || (auth.role === "super_admin" ? "/admin" : auth.role === "teacher" ? "/teacher" : "/app"), { replace: true });
  }, [auth.role, auth.user, location.state, navigate]);

  const run = async (action: () => Promise<{ error: Error | null }>, success?: string) => {
    setBusy(true); setMessage("");
    const { error } = await action();
    setMessage(error?.message || success || "Done");
    setBusy(false);
    return !error;
  };
  const emailSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (tab === "login") {
      await run(() => auth.signIn(email, password));
      return;
    }
    if (emailOtpSent) {
      await run(() => auth.verifyEmailOtp(email, emailOtp), "Email verified. Signing you in…");
      return;
    }
    if (!name.trim() || password.length < 6) { setMessage("Enter your full name and a password of at least 6 characters."); return; }
    const ok = await run(() => auth.signUp(email, password, name), "We sent a verification code to your email.");
    if (ok) setEmailOtpSent(true);
  };
  const phoneSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!phoneOtpSent) { const ok = await run(() => auth.sendPhoneOtp(phone), "Verification code sent."); if (ok) setPhoneOtpSent(true); }
    else await run(() => auth.verifyPhoneOtp(phone, phoneOtp));
  };

  return <div className="grid min-h-screen lg:grid-cols-2"><section className="hidden bg-slate-950 p-12 text-white lg:flex lg:flex-col lg:justify-between"><Link to="/" className="flex items-center gap-3"><img src="/alafaque.png" alt="" className="h-14 w-14 rounded-full bg-white" /><span className="text-xl font-black">AL AFAQUE</span></Link><div><p className="text-sm font-bold uppercase tracking-[.25em] text-amber-300">One account, every device</p><h1 className="mt-4 max-w-xl text-5xl font-black leading-tight">Continue the same learning journey on web and mobile.</h1><p className="mt-5 max-w-lg text-lg text-slate-300">Courses, Quranic vocabulary, progress and roles come from the shared Alafaque Supabase backend.</p></div><p className="text-sm text-slate-500">Secure access is enforced by Supabase Row Level Security.</p></section><main className="grid place-items-center bg-gradient-to-br from-amber-50 to-teal-50 p-4"><Card className="w-full max-w-md shadow-xl"><CardHeader><CardTitle className="text-2xl">Welcome to Alafaque</CardTitle><CardDescription>Use the same details as the mobile app.</CardDescription></CardHeader><CardContent><Tabs value={tab} onValueChange={(value) => { setTab(value); setMessage(""); }}><TabsList className="grid w-full grid-cols-3"><TabsTrigger value="login">Sign in</TabsTrigger><TabsTrigger value="signup">Sign up</TabsTrigger><TabsTrigger value="phone">Phone</TabsTrigger></TabsList><TabsContent value="login"><form onSubmit={emailSubmit} className="mt-5 space-y-4"><EmailFields email={email} setEmail={setEmail} password={password} setPassword={setPassword} show={show} setShow={setShow} /><div className="text-right"><button type="button" className="text-sm font-semibold text-primary" onClick={() => email ? run(() => auth.requestPasswordReset(email), "Check your email for a reset link.") : setMessage("Enter your email first.")}>Forgot password?</button></div><Button className="w-full" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Sign in</Button></form></TabsContent><TabsContent value="signup"><form onSubmit={emailSubmit} className="mt-5 space-y-4">{emailOtpSent ? <><div><Label htmlFor="email-otp">Email verification code</Label><Input id="email-otp" inputMode="numeric" autoComplete="one-time-code" placeholder="Enter the code from your email" value={emailOtp} onChange={(event) => setEmailOtp(event.target.value.replace(/\D/g, "").slice(0, 10))} minLength={6} required autoFocus /><p className="mt-2 text-sm text-muted-foreground">Sent to {email.trim()}</p></div><div className="flex items-center justify-between text-sm"><button type="button" className="font-semibold text-primary" disabled={busy} onClick={() => run(() => auth.resendSignupOtp(email), "A new verification code was sent.")}>Resend code</button><button type="button" className="font-semibold text-muted-foreground" disabled={busy} onClick={() => { setEmailOtpSent(false); setEmailOtp(""); setMessage(""); }}>Change details</button></div></> : <><div><Label htmlFor="name">Full name</Label><Input id="name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required /></div><EmailFields email={email} setEmail={setEmail} password={password} setPassword={setPassword} show={show} setShow={setShow} newPassword /></>}<Button className="w-full" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{emailOtpSent ? "Verify email" : "Create account"}</Button></form></TabsContent><TabsContent value="phone"><form onSubmit={phoneSubmit} className="mt-5 space-y-4"><div><Label htmlFor="phone">Phone with country code</Label><Input id="phone" type="tel" autoComplete="tel" placeholder="+91…" value={phone} onChange={(event) => setPhone(event.target.value)} disabled={phoneOtpSent} required /></div>{phoneOtpSent && <div><Label htmlFor="phone-otp">Verification code</Label><Input id="phone-otp" inputMode="numeric" autoComplete="one-time-code" value={phoneOtp} onChange={(event) => setPhoneOtp(event.target.value.replace(/\D/g, "").slice(0, 8))} required /></div>}<Button className="w-full" disabled={busy}>{phoneOtpSent ? "Verify code" : "Send code"}</Button></form></TabsContent></Tabs><div className="my-5 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />OR<span className="h-px flex-1 bg-border" /></div><Button variant="outline" className="w-full" onClick={() => run(auth.signInWithGoogle)} disabled={busy}>Continue with Google</Button>{message && <p className="mt-4 rounded-lg bg-slate-100 p-3 text-sm" role="status">{message}</p>}<Button asChild variant="ghost" className="mt-3 w-full"><Link to="/">Back to website</Link></Button></CardContent></Card></main></div>;
}

function EmailFields({ email, setEmail, password, setPassword, show, setShow, newPassword = false }: { email: string; setEmail: (value: string) => void; password: string; setPassword: (value: string) => void; show: boolean; setShow: (value: boolean) => void; newPassword?: boolean }) {
  return <><div><Label htmlFor="email">Email</Label><Input id="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></div><div><Label htmlFor="password">Password</Label><div className="relative"><Input id="password" type={show ? "text" : "password"} autoComplete={newPassword ? "new-password" : "current-password"} minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} required /><button type="button" aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-2.5 text-muted-foreground" onClick={() => setShow(!show)}>{show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button></div></div></>;
}
