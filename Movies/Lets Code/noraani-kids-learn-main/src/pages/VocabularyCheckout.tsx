import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, Outlet, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

import Auth from "./Auth";
import { Check, LockKeyhole, Smartphone, BookOpen } from "lucide-react";

const store = import.meta.env.VITE_PLAY_STORE_URL?.trim() || "https://play.google.com/store/apps/details?id=com.alafaque.academy";
const playUrl = /^https:\/\/play\.google\.com\/store\/apps\/details\?id=/.test(store) ? store : "";
const plans = { annual: 199, lifetime: 299 };
type Plan = keyof typeof plans;
type Receipt = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open(): void };
  }
}

function useAccess() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["paid-vocabulary", user?.id],
    enabled: !!user,
    refetchInterval: 60000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("has_vocabulary_access");
      if (error) throw error;
      return data === true;
    },
  });
}

export function VocabularyGate() {
  const access = useAccess();
  if (access.isPending) return <p>Checking access…</p>;
  if (access.isError) return <Button onClick={() => access.refetch()}>Retry access check</Button>;
  return <>
    {!access.data && <aside className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-teal-950 p-5 text-white">
      <div><strong>10 free words</strong><p className="text-sm text-teal-100">Get all 700 on the website and Android app.</p></div>
      <Button asChild><Link to="/checkout/quranic-700">Unlock from ₹199</Link></Button>
    </aside>}
    <Outlet context={access.data} />
  </>;
}

async function purchase(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke("vocabulary-purchase", { body });
  if (error || !data || data.error) throw new Error("Payment service unavailable");
  return data;
}

export default function VocabularyCheckout() {
  const { user, loading } = useAuth();
  const access = useAccess();
  const { pathname, search } = useLocation();
  const [plan, setPlan] = useState<Plan>(new URLSearchParams(search).get("plan") === "lifetime" ? "lifetime" : "annual");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [paid, setPaid] = useState(false);
  const pending = "vocab-order-" + user?.id;
  const [retry, setRetry] = useState(false);
  useEffect(() => { setRetry(!!localStorage.getItem(pending)); }, [pending]);
  useEffect(() => {
    if (!paid || !playUrl || !access.data || !/Android/i.test(navigator.userAgent)) return;
    const id = setTimeout(() => window.location.assign(playUrl), 8000);
    return () => clearTimeout(id);
  }, [paid, access.data]);

  async function verify(receipt: Receipt) {
    setBusy(true);
    setMessage("");
    try {
      localStorage.setItem(pending, JSON.stringify(receipt));
      const result = await purchase({ action: "verify", orderId: receipt.razorpay_order_id,
        paymentId: receipt.razorpay_payment_id, signature: receipt.razorpay_signature });
      if (!result.success || !(await access.refetch()).data) throw new Error();
      localStorage.removeItem(pending);
      setPaid(true);
    } catch {
      setRetry(true);
      setMessage("Payment confirmation is pending. Retry verification without paying again. If it persists, contact support with your payment ID.");
    } finally { setBusy(false); }
  }

  async function recover() {
    setBusy(true);
    setMessage("");
    try {
      const result = await purchase({ action: "recover" });
      if ((await access.refetch()).data) {
        localStorage.removeItem(pending);
        setPaid(result.success);
      } else {
        setMessage("No confirmed payment found in your last five pending orders. If charged, please contact support before paying again.");
      }
    } catch {
      setMessage("Couldn’t check payment status. Please retry before paying again.");
    } finally { setBusy(false); }
  }

  async function pay() {
    setBusy(true);
    setMessage("");
    try {
      if (retry) return await verify(JSON.parse(localStorage.getItem(pending)!));
      if (!window.Razorpay) await new Promise<void>((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = () => resolve();
        script.onerror = reject;
        document.head.appendChild(script);
      });
      const order = await purchase({ action: "create", plan });
      if (order.owned) { await access.refetch(); setBusy(false); return; }
      if (!window.Razorpay || order.amount !== plans[plan] * 100 || order.currency !== "INR") throw new Error();
      new window.Razorpay({
        key: order.keyId, amount: order.amount, currency: order.currency, order_id: order.orderId,
        name: "Alafaque Academy", description: "Quranic 700 • " + plan,
        prefill: { email: user?.email, contact: user?.phone },
        handler: (receipt: Receipt) => void verify(receipt),
        modal: { ondismiss: () => setBusy(false) },
      }).open();
    } catch { setMessage("Couldn’t open checkout. Please try again."); setBusy(false); }
  }

  const params = new URLSearchParams(search);
  params.set("plan", plan);
  const from = pathname + "?" + params;
  const step = access.data ? 3 : user ? 2 : 1;
  const android = /Android/i.test(navigator.userAgent);
  return <main className="min-h-screen bg-[#f6f6f0] px-4 pb-10 text-slate-900">
    <header className="mx-auto flex max-w-5xl items-center justify-between py-5">
      <Link to="/"><img src="/brand-wordmark.png" alt="Alafaque Academy" className="h-10 sm:h-14" /></Link>
      <span className="flex items-center gap-2 text-xs font-bold text-teal-900"><LockKeyhole size={15}/> Secure checkout</span>
    </header>
    <section className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl shadow-teal-950/10 md:grid-cols-[.9fr_1.1fr]">
      <div className="flex flex-col justify-between gap-5 bg-[#073d38] p-6 text-white md:p-10">
        <div>
          <h1 className="text-3xl font-black tracking-tight md:text-5xl">Quranic 700</h1>
          <p className="mt-3 leading-relaxed text-teal-50">Learn 700 Quranic words with transliterations, meanings and examples from the Quran.</p>
        </div>
        <div className="hidden rounded-2xl border border-white/20 bg-white/5 p-7 md:block">
          <p className="text-xs font-bold uppercase tracking-widest text-amber-200">Word preview</p>
          <p lang="ar" dir="rtl" className="my-8 text-center font-serif text-7xl">مِنْ</p>
          <div className="flex justify-between border-t border-white/20 pt-4"><strong>Min</strong><span>From</span></div>
        </div>
        <div className="space-y-3 text-sm">
          <p className="flex items-center gap-3"><Smartphone size={18}/> One account for web and Android</p>
          {!access.data && <Link className="flex items-center gap-3 text-amber-200 underline underline-offset-4" to="/app/words"><BookOpen size={18}/> Try 10 words free</Link>}
        </div>
      </div>
      <div className="p-5 sm:p-9 [&_button:not(.text-primary)]:transition-colors">
        <ol className="mb-5 flex justify-between gap-1 border-b pb-5 text-xs font-bold sm:text-sm">
          {["Sign in","Payment","Access"].map((label,i) => <li key={label} aria-current={step === i+1 ? "step" : undefined} className={"flex items-center gap-1.5 "+(step>i?"text-teal-800":"text-slate-500")}>
            <span className={"grid size-6 place-items-center rounded-full "+(step>i?"bg-teal-800 text-white":"bg-slate-100")}>{step>i+1?<Check size={14}/>:i+1}</span>{label}
          </li>)}
        </ol>
        {loading || (user && access.isPending) ? <p>Checking access…</p> :
          access.isError ? <Button onClick={() => access.refetch()}>Retry access check</Button> :
          access.data ? <div className="space-y-5 py-4">
            <Check size={48} className="rounded-full bg-teal-100 p-2 text-teal-800"/>
            <h2 className="text-3xl font-black">{paid ? "Payment confirmed" : "Your access is active"}</h2>
            <p>All 700 words are ready. Sign in to Alafaque Academy on Android with <strong className="break-all">{user?.phone || user?.email}</strong>.</p>
            <Button asChild className="w-full bg-teal-800 hover:bg-teal-900"><a href={playUrl}>Get Alafaque on Google Play</a></Button>
            <Button asChild variant="outline" className="w-full"><Link to="/app/words">Start learning on the website</Link></Button>
            {paid && android && <p className="text-sm">Opening Google Play shortly. <button className="underline" onClick={() => setPaid(false)}>Stay here</button></p>}
          </div> : !user ? <>
            <p className="text-sm text-slate-600">₹199 for one year or ₹299 for lifetime access. Choose after signing in.</p>
            <Auth checkoutReturn={from}/>
          </> : <div className="space-y-5">
            <h2 className="text-2xl font-black">Choose your plan</h2>
            <p className="break-all text-sm">Access for <strong>{user.phone || user.email}</strong></p>
            {(["annual","lifetime"] as const).map(key => <label key={key} className={"flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-4 transition-colors hover:border-teal-600 " + (key === plan ? "border-teal-700 bg-teal-50" : "")}>
              <input type="radio" name="plan" className="accent-teal-700" checked={plan === key} disabled={busy || retry} onChange={() => setPlan(key)} />
              <span className="flex-1 font-bold">{key === "annual" ? "One year" : "Lifetime"}</span>
              <strong className="text-xl">₹{plans[key]}</strong>
            </label>)}
            <p className="text-sm">One payment. No automatic renewal.</p>
            <Button className="h-12 w-full bg-teal-800 hover:bg-teal-900" disabled={busy} onClick={pay}>{busy ? "Please wait…" : retry ? "Retry payment verification" : "Pay ₹" + plans[plan] + " with Razorpay"}</Button>
            {message && <p role="alert">{message}</p>}
            <button className="w-full text-sm font-bold text-teal-800 hover:underline" disabled={busy} onClick={recover}>Already paid? Check payment status</button>
            <p className="text-center text-sm"><Link to="/terms">Terms</Link> · <Link to="/refund-policy">Refund policy</Link></p>
          </div>}
      </div>
    </section>
  </main>;
}
