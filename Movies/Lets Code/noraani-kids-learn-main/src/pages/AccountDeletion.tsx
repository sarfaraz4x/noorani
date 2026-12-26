import { useState } from "react";
import { Link } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";

const SUPPORT_EMAIL = "alafaque.app@gmail.com";

export default function AccountDeletion() {
  const { user, deleteAccount } = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const removeAccount = async () => {
    if (!window.confirm("Permanently delete your Alafaque account and associated learning data? This cannot be undone.")) return;
    setBusy(true);
    setMessage("");
    const { error } = await deleteAccount();
    setBusy(false);
    setMessage(error ? error.message : "Your account was permanently deleted.");
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f9f7f3]">
      <Header />
      <main className="flex-1">
        <section className="bg-gradient-to-b from-yellow-50 to-[#f9f7f3] py-14">
          <div className="container mx-auto max-w-3xl px-4">
            <h1 className="text-3xl font-bold text-primary sm:text-4xl">Delete your Alafaque account</h1>
            <p className="mt-4 text-slate-700">
              This page applies to the Alafaque Academy Android app and website. You can start deletion inside the app
              under <strong>Profile → Delete Account</strong>, or use the options below.
            </p>

            <div className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold text-primary">Delete online</h2>
              {user ? (
                <>
                  <p className="mt-2 text-slate-700">Signed in as {user.email || user.phone || "your account"}.</p>
                  <Button className="mt-5 bg-red-600 hover:bg-red-700" disabled={busy} onClick={removeAccount}>
                    {busy ? "Deleting…" : "Permanently delete account"}
                  </Button>
                </>
              ) : (
                <>
                  <p className="mt-2 text-slate-700">Sign in first so we can securely verify the account you want deleted.</p>
                  <Button asChild className="mt-5"><Link to="/auth">Sign in to delete account</Link></Button>
                </>
              )}
              {message && <p className="mt-4 rounded-lg bg-slate-100 p-3 text-sm" role="status">{message}</p>}
            </div>

            <div className="mt-6 rounded-2xl bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold text-primary">Cannot sign in?</h2>
              <p className="mt-2 text-slate-700">
                Email <a className="font-semibold text-primary underline" href={`mailto:${SUPPORT_EMAIL}?subject=Alafaque account deletion request`}>{SUPPORT_EMAIL}</a> from
                the email address on your account, or include the full phone number used to register. We may ask you
                to verify ownership before deletion. Requests are normally completed within 30 days.
              </p>
            </div>

            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-6 text-slate-700">
              <h2 className="font-bold text-primary">What is deleted</h2>
              <p className="mt-2">Your login, profile, phone/email association, progress, bookmarks, quiz history,
                reminders, enrollments and entitlement records are deleted or anonymised.</p>
              <p className="mt-3">Limited transaction, fraud-prevention or legal records may be retained where
                required by law. Deleting an account does not automatically cancel a subscription managed by an app
                store; cancel it in that store before deleting.</p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
