import { CountryCodePicker } from "@/components/auth/CountryCodePicker";
import { DEFAULT_COUNTRY } from "@/lib/countries";
import { FormEvent, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { indianMobileNumber, mobileAuthError } from "@/lib/mobileAuth";

const RESEND_DELAY = 60_000;

export default function Auth({ checkoutReturn }: { checkoutReturn?: string }) {
  const location = useLocation();
  const navigate = useNavigate();
  const auth = useAuth();
  const [emailMode, setEmailMode] = useState(() => new URLSearchParams(location.search).get("method") === "email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [country, setCountry] = useState(DEFAULT_COUNTRY);
  const smsAvailable = country.isoCode === "IN";
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sentPhone, setSentPhone] = useState<string | null>(null);
  const [resendAt, setResendAt] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (checkoutReturn || !auth.user || !auth.role) return;
    const requested = (location.state as { from?: string } | null)?.from;
    navigate(requested || (auth.role === "super_admin" ? "/admin" : auth.role === "teacher" ? "/teacher" : "/app"), { replace: true });
  }, [checkoutReturn, auth.role, auth.user, location.state, navigate]);

  useEffect(() => {
    if (!resendAt) return;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((resendAt - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (!remaining) setResendAt(0);
    };
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [resendAt]);

  const run = async (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      await action();
    } catch (error) {
      setMessage(mobileAuthError(error));
    } finally {
      setBusy(false);
    }
  };

  const sendCode = () => run(async () => {
    if (!smsAvailable || Date.now() < resendAt) return;
    const mobile = sentPhone ?? indianMobileNumber(phone);
    if (!mobile) throw new Error("Enter a valid 10-digit Indian mobile number.");
    const { error } = await auth.sendPhoneOtp(mobile);
    if (error) throw error;
    setSentPhone(mobile);
    setCode("");
    setResendAt(Date.now() + RESEND_DELAY);
    setSecondsLeft(RESEND_DELAY / 1000);
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (emailMode) {
      void run(async () => {
        const { error } = await auth.signIn(email.trim().toLowerCase(), password);
        if (error) throw error;
      });
    } else if (sentPhone) {
      if (/^\d{6}$/.test(code)) void run(async () => {
        const { error } = await auth.verifyPhoneOtp(sentPhone, code);
        if (error) throw error;
      });
    } else {
      void sendCode();
    }
  };

  const toggleEmailMode = () => {
    setEmailMode(!emailMode);
    setMessage("");
  };

  const form = (
        <Card className={checkoutReturn ? "border-0 shadow-none [&>div]:px-0 [&>div]:pb-0" : "w-full max-w-xl shadow-xl"}>
          <CardHeader>
            <CardTitle className="text-2xl">{emailMode ? "Sign in with email" : sentPhone ? "Verify your mobile number" : checkoutReturn ? "Sign in to continue" : "Welcome to Alafaque"}</CardTitle>
            <CardDescription>
              {emailMode ? "Enter the email and password for your existing account."
                : sentPhone ? `Enter the six-digit code sent to ${sentPhone}.`
                : "Use your mobile number to sign in or create an account."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="space-y-4" aria-busy={busy}>
              {emailMode ? (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="login-email">Email</Label>
                    <Input id="login-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required disabled={busy} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-password">Password</Label>
                    <Input id="login-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required disabled={busy} />
                  </div>
                  <Button type="button" variant="link" className="h-auto p-0" disabled={busy} onClick={() => void run(async () => {
                    if (!email.trim()) throw new Error("Enter your email address to reset your password.");
                    const { error } = await auth.requestPasswordReset(email);
                    if (error) throw error;
                    setMessage("Check your email for password reset instructions.");
                  })}>Forgot password?</Button>
                </>
              ) : sentPhone ? (
                <div className="space-y-2">
                  <Label htmlFor="mobile-code">Verification code</Label>
                  <Input id="mobile-code" inputMode="numeric" autoComplete="one-time-code" className="text-base tabular-nums" value={code}
                    onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} required disabled={busy} />
                </div>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="mobile-number">Mobile number</Label>
                  <div className="flex items-center gap-2">
                    <CountryCodePicker value={country} disabled={busy} onChange={next => {
                      setCountry(next);
                      setMessage("");
                    }} />
                    <Input id="mobile-number" className="min-w-0 text-base" type="tel" autoComplete="tel-national" placeholder={smsAvailable ? "10-digit number" : "Mobile number"}
                      value={phone} onChange={(event) => setPhone(event.target.value)} aria-describedby="mobile-verification-hint" required disabled={busy} />
                  </div>
                  <p id="mobile-verification-hint" className="text-sm text-muted-foreground" aria-live="polite">{smsAvailable ? "We’ll send a six-digit code by SMS through 2Factor.in." : "SMS is currently available only for India (+91). Continue with Google or an existing email account."}</p>
                </div>
              )}
              <Button className="w-full" disabled={busy || (!emailMode && (!smsAvailable || (sentPhone ? code.length !== 6 : secondsLeft > 0)))}>
                {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {emailMode ? "Sign in" : sentPhone ? "Verify and continue" : "Send verification code"}
              </Button>
              {!emailMode && !!secondsLeft && !sentPhone && (
                <p className="text-sm text-muted-foreground">You can request a code in {secondsLeft}s.</p>
              )}
              {!emailMode && sentPhone && (
                <div className="flex flex-wrap justify-between gap-x-4">
                  <Button type="button" variant="link" className="px-0" disabled={busy} onClick={() => {
                    setSentPhone(null);
                    setCode("");
                    setMessage("");
                  }}>Change number</Button>
                  <Button type="button" variant="link" className="px-0" disabled={busy || !!secondsLeft} onClick={() => void sendCode()}>
                    {secondsLeft ? `Resend in ${secondsLeft}s` : "Resend code"}
                  </Button>
                </div>
              )}
            </form>
            {(message || auth.profileError) && (
              <div className="mt-4 flex gap-2 rounded-xl bg-slate-100 p-3 text-sm" role="status">
                <AlertCircle className="h-5 w-5 shrink-0 text-primary" />
                <span>{message || auth.profileError}</span>
              </div>
            )}
            <div className="my-5 border-t" />
            <Button variant="outline" className="w-full" disabled={busy} onClick={() => void run(async () => {
              const from = checkoutReturn ?? location.state?.from;
              if (typeof from === "string" && from.startsWith("/checkout/quranic-700?")) sessionStorage.setItem("checkoutReturn", from);
              else sessionStorage.removeItem("checkoutReturn");
              const { error } = await auth.signInWithGoogle();
              if (error) throw error;
            })}>Continue with Google</Button>
            <Button variant="ghost" className="mt-2 w-full" disabled={busy} onClick={toggleEmailMode}>
              {emailMode ? "Continue with mobile number" : "Sign in with an existing email account"}
            </Button>
            <p className="mt-4 text-center text-xs leading-5 text-muted-foreground">
              By creating an account, you agree to our <Link className="font-semibold text-primary underline" to="/terms">Terms</Link> and acknowledge our <Link className="font-semibold text-primary underline" to="/privacy-policy">Privacy Policy</Link>. A parent or guardian must manage accounts for anyone under 18.
            </p>
            {!checkoutReturn && <Button asChild variant="ghost" className="mt-3 w-full"><Link to="/">Back to website</Link></Button>}
          </CardContent>
        </Card>
  );
  if (checkoutReturn) return form;
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="hidden bg-slate-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <Link to="/" className="inline-flex w-fit rounded-2xl bg-white px-4 py-2">
          <img src="/brand-wordmark.png" alt="Al Afaque Academy" className="h-14 w-auto object-contain" />
        </Link>
        <h1 className="max-w-xl text-5xl font-black leading-tight">Continue your learning on web and mobile.</h1>
        <p className="text-sm text-slate-300">Use the same account to access your courses and progress.</p>
      </section>

      <main className="grid place-items-center bg-gradient-to-br from-amber-50 to-teal-50 p-4 py-10">
        {form}
      </main>
    </div>
  );
}
