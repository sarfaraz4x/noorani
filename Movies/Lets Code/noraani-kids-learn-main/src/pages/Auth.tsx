import { FormEvent, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, Eye, EyeOff, Loader2, Mail, Phone, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CountryCodePicker } from "@/components/auth/CountryCodePicker";
import { useAuth } from "@/contexts/AuthContext";
import { DEFAULT_COUNTRY } from "@/lib/countries";
import { isValidPhoneNumber, toInternationalPhoneNumber } from "@/lib/phone";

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
  const [country, setCountry] = useState(DEFAULT_COUNTRY);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [accountExists, setAccountExists] = useState(false);

  useEffect(() => {
    if (!auth.user || !auth.role) return;
    const requested = (location.state as { from?: string } | null)?.from;
    navigate(requested || (auth.role === "super_admin" ? "/admin" : auth.role === "teacher" ? "/teacher" : "/app"), { replace: true });
  }, [auth.role, auth.user, location.state, navigate]);

  const signIn = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true); setMessage(""); setAccountExists(false);
    const { error } = await auth.signIn(email.trim().toLowerCase(), password);
    if (error) setMessage(error.message);
    setBusy(false);
  };

  const signUp = async (event: FormEvent) => {
    event.preventDefault();
    setMessage(""); setAccountExists(false);
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (cleanName.length < 2) { setMessage("Please enter your full name."); return; }
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) { setMessage("Please enter a valid email address."); return; }
    if (!isValidPhoneNumber(phone, country.isoCode)) { setMessage(`Enter a valid phone number for ${country.name} (${country.callingCode}).`); return; }
    if (password.length < 6) { setMessage("Password must be at least 6 characters."); return; }
    setBusy(true);
    const contactPhone = toInternationalPhoneNumber(phone, country.isoCode);
    const result = await auth.signUp(cleanEmail, password, cleanName, contactPhone);
    if (result.error) setMessage(result.error.message);
    setAccountExists(result.accountExists === true);
    setBusy(false);
  };

  const google = async () => {
    setBusy(true); setMessage(""); setAccountExists(false);
    const { error } = await auth.signInWithGoogle();
    if (error) setMessage(error.message);
    setBusy(false);
  };

  return <div className="grid min-h-screen lg:grid-cols-2">
    <section className="hidden bg-slate-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
      <Link to="/" className="inline-flex w-fit rounded-2xl bg-white px-4 py-2"><img src="/brand-wordmark.png" alt="Al Afaque Academy" className="h-14 w-auto object-contain" /></Link>
      <div><p className="text-sm font-bold uppercase tracking-[.25em] text-amber-300">One account, every device</p><h1 className="mt-4 max-w-xl text-5xl font-black leading-tight">Continue the same learning journey on web and mobile.</h1><p className="mt-5 max-w-lg text-lg text-slate-300">Courses, Quranic vocabulary, progress and roles come from the shared Alafaque Supabase backend.</p></div>
      <p className="text-sm text-slate-500">Secure access is enforced by Supabase Row Level Security.</p>
    </section>
    <main className="grid place-items-center bg-gradient-to-br from-amber-50 to-teal-50 p-4 py-10">
      <Card className="w-full max-w-xl shadow-xl">
        <CardHeader><CardTitle className="text-2xl">Welcome to Alafaque</CardTitle><CardDescription>Use the same email account on the website and mobile app.</CardDescription></CardHeader>
        <CardContent>
          <Tabs value={tab} onValueChange={(value) => { setTab(value); setMessage(""); setAccountExists(false); }}>
            <TabsList className="grid w-full grid-cols-2"><TabsTrigger value="login">Login</TabsTrigger><TabsTrigger value="signup">Create Account</TabsTrigger></TabsList>
            <TabsContent value="login">
              <form onSubmit={signIn} className="mt-5 space-y-4">
                <Field icon={Mail} label="Email"><Input id="login-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required /></Field>
                <PasswordField value={password} setValue={setPassword} show={showPassword} setShow={setShowPassword} autoComplete="current-password" />
                <div className="text-right"><button type="button" className="text-sm font-semibold text-primary" onClick={async () => { if (!email.trim()) { setMessage("Enter your email first, then tap Forgot Password."); return; } setBusy(true); const { error } = await auth.requestPasswordReset(email); setMessage(error?.message || "Password reset instructions have been sent."); setBusy(false); }}>Forgot Password?</button></div>
                <Button className="w-full" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Login</Button>
              </form>
            </TabsContent>
            <TabsContent value="signup">
              <form onSubmit={signUp} className="mt-5 space-y-4">
                <Field icon={UserRound} label="Full Name"><Input id="signup-name" autoComplete="name" placeholder="Your full name" value={name} onChange={(event) => setName(event.target.value)} required /></Field>
                <Field icon={Mail} label="Email" hint="You will use this email to login."><Input id="signup-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required /></Field>
                <div><Label htmlFor="signup-phone">Phone Number</Label><div className="mt-2 flex items-center rounded-md border bg-background px-3 focus-within:ring-2 focus-within:ring-ring"><Phone className="mr-2 h-4 w-4 shrink-0 text-muted-foreground" /><CountryCodePicker value={country} onChange={setCountry} /><span className="mx-2 h-7 w-px bg-border" /><Input id="signup-phone" className="border-0 px-0 shadow-none focus-visible:ring-0" type="tel" autoComplete="tel" placeholder="Phone number" value={phone} onChange={(event) => setPhone(event.target.value)} required /></div><p className="mt-1 text-xs text-muted-foreground">{country.flag} {country.name} ({country.callingCode}) · No OTP required</p></div>
                <PasswordField value={password} setValue={setPassword} show={showPassword} setShow={setShowPassword} autoComplete="new-password" label="Create Password" />
                <Button className="w-full" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{busy ? "Creating Account…" : "Create Account"}</Button>
                <p className="text-center text-xs leading-5 text-muted-foreground">By creating an account, you agree to our <Link className="font-semibold text-primary underline" to="/terms">Terms</Link> and acknowledge our <Link className="font-semibold text-primary underline" to="/privacy-policy">Privacy Policy</Link>. A parent or guardian must manage accounts for anyone under 18.</p>
              </form>
            </TabsContent>
          </Tabs>
          {message && <div className="mt-4 flex gap-2 rounded-xl bg-slate-100 p-3 text-sm" role="status"><AlertCircle className="h-5 w-5 shrink-0 text-primary" /><span>{message}</span></div>}
          {accountExists && <Button className="mt-3 w-full" onClick={() => setTab("login")}>This account already exists — Login</Button>}
          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />OR CONTINUE WITH<span className="h-px flex-1 bg-border" /></div>
          <Button variant="outline" className="w-full" onClick={google} disabled={busy}>Continue with Google</Button>
          <Button asChild variant="ghost" className="mt-3 w-full"><Link to="/">Back to website</Link></Button>
        </CardContent>
      </Card>
    </main>
  </div>;
}

function Field({ icon: Icon, label, hint, children }: { icon: typeof Mail; label: string; hint?: string; children: React.ReactNode }) {
  return <div><Label>{label}</Label><div className="relative mt-2"><Icon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><div className="[&>input]:pl-10">{children}</div></div>{hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}</div>;
}

function PasswordField({ value, setValue, show, setShow, autoComplete, label = "Password" }: { value: string; setValue: (value: string) => void; show: boolean; setShow: (value: boolean) => void; autoComplete: string; label?: string }) {
  return <div><Label htmlFor={`${autoComplete}-password`}>{label}</Label><div className="relative mt-2"><Input id={`${autoComplete}-password`} type={show ? "text" : "password"} autoComplete={autoComplete} placeholder="Minimum 6 characters" minLength={6} value={value} onChange={(event) => setValue(event.target.value)} required /><button type="button" aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-2.5 text-muted-foreground" onClick={() => setShow(!show)}>{show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button></div></div>;
}
