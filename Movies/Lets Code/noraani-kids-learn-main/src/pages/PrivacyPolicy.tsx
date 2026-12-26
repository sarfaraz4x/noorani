import { useEffect } from "react";
import { Link } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section>
    <h2 className="mb-3 text-xl font-bold text-primary">{title}</h2>
    <div className="space-y-3 leading-7 text-slate-700">{children}</div>
  </section>
);

export default function PrivacyPolicy() {
  useEffect(() => window.scrollTo(0, 0), []);

  return (
    <div className="flex min-h-screen flex-col bg-[#f9f7f3]">
      <Header />
      <main className="flex-1">
        <div className="container mx-auto max-w-4xl space-y-9 px-4 py-14">
          <header>
            <h1 className="text-3xl font-bold text-primary sm:text-4xl">Privacy Policy</h1>
            <p className="mt-2 text-sm text-slate-500">Effective and last updated: July 28, 2026</p>
            <p className="mt-5 leading-7 text-slate-700">
              Al Afaque (“Alafaque”, “we”, “our” or “us”) provides the Alafaque Academy mobile app,
              website and online Islamic education services. This policy explains the information we
              process, why we process it, the service providers involved, and the choices available to
              students, parents and guardians.
            </p>
          </header>

          <Section title="1. Information we collect">
            <ul className="list-disc space-y-2 pl-6">
              <li><strong>Account and contact data:</strong> name, email address, phone number, country code, profile image, authentication identifiers and account role.</li>
              <li><strong>Learning data:</strong> enrollments, lesson and video progress, quiz responses and scores, vocabulary activity, bookmarks, saved words, streaks, reminders and certificates.</li>
              <li><strong>Class data:</strong> class schedules, attendance and information you submit during live classes. Audio/video is processed when you choose to join a live class; a class may be recorded when participants have been notified and the parent or account holder has consented.</li>
              <li><strong>Teacher content:</strong> course descriptions, lessons, videos, audio, PDFs, thumbnails and other files uploaded by authorised teachers.</li>
              <li><strong>Purchase data:</strong> product, amount, currency, transaction identifiers, entitlement and subscription status. Card, bank and UPI credentials are handled by the payment provider and are not stored by Alafaque.</li>
              <li><strong>Technical and support data:</strong> IP address and basic device/browser information processed in server logs, diagnostics, local app storage, and messages sent to support.</li>
            </ul>
          </Section>

          <Section title="2. How we use information">
            <ul className="list-disc space-y-2 pl-6">
              <li>Create and secure accounts, verify phone numbers, prevent abuse and provide customer support.</li>
              <li>Deliver courses, live classes, recordings, progress tracking and purchased access.</li>
              <li>Operate, troubleshoot and protect the app, website, users and educational content.</li>
              <li>Process payments, refunds and accounting records, and comply with legal obligations.</li>
              <li>Send service messages. Marketing messages are sent only where permitted and can be opted out of.</li>
            </ul>
          </Section>

          <Section title="3. Children and parental supervision">
            <p>
              Our educational services include content for children. A parent or legal guardian must
              create and manage an account for a learner under 18 and supervise use of live classes.
              We ask parents to provide their own phone number or email for account and support
              communications. We do not knowingly serve behavioural advertising or sell children’s data.
            </p>
            <p>
              If you believe a child supplied personal data without appropriate parental permission,
              contact us and we will investigate and delete it where required.
            </p>
          </Section>

          <Section title="4. Service providers and disclosures">
            <p>We do not sell or rent personal information. We use providers only to operate the service, including:</p>
            <ul className="list-disc space-y-2 pl-6">
              <li><strong>Supabase:</strong> authentication, database, storage and server functions.</li>
              <li><strong>2Factor.in:</strong> delivery of phone verification SMS messages.</li>
              <li><strong>100ms:</strong> live video classrooms and class recordings.</li>
              <li><strong>Cloudflare R2:</strong> hosted learning media and recordings.</li>
              <li><strong>Google:</strong> optional Google sign-in and Google Play billing/distribution on Android.</li>
              <li><strong>Razorpay:</strong> payments made on our website and other supported non-Play channels.</li>
              <li><strong>Vercel and Expo/EAS:</strong> website hosting and mobile app build/update infrastructure.</li>
            </ul>
            <p>We may also disclose information when required by law, to protect users and the service, or as part of a business transfer with appropriate notice and safeguards.</p>
          </Section>

          <Section title="5. Permissions, cookies and local storage">
            <p>
              The Android app requests only permissions needed for features you choose to use. A live
              classroom provider may ask for camera or microphone access at the moment you join; you can
              decline, though interactive class features may then be limited. The website and app use
              local storage or essential cookies to keep you signed in and remember settings. We do not
              currently use third-party behavioural advertising.
            </p>
          </Section>

          <Section title="6. Retention and account deletion">
            <p>
              We keep account and learning information while the account is active. When you delete an
              account, associated personal and learning data is deleted or anonymised, normally within
              30 days. Limited payment, fraud-prevention, dispute, security or tax records may be retained
              for the period required by law, then deleted or anonymised.
            </p>
            <p>
              Start deletion in the app under <strong>Profile → Delete Account</strong> or visit our{" "}
              <Link className="font-semibold text-primary underline" to="/account-deletion">account deletion page</Link>.
              Deleting an account does not by itself cancel a subscription billed by an app store.
            </p>
          </Section>

          <Section title="7. Security and international processing">
            <p>
              We use access controls, encrypted transport, restricted server credentials and database
              row-level security. No online service is completely risk-free. Providers may process data
              in India or other countries where they operate, subject to their contractual and legal safeguards.
            </p>
          </Section>

          <Section title="8. Your choices and rights">
            <p>
              Depending on applicable law, you may request access, correction, deletion or a copy of your
              information, withdraw optional consent, or object to certain processing. You may edit your
              profile in the service or contact us. We may verify identity before completing a request.
            </p>
          </Section>

          <Section title="9. Changes and contact">
            <p>Material changes will be posted here with a new effective date and communicated in the service when appropriate.</p>
            <div className="rounded-2xl bg-white p-6 shadow-sm">
              <p><strong>Al Afaque Academy</strong></p>
              <p>Email: <a className="underline" href="mailto:alafaque.app@gmail.com">alafaque.app@gmail.com</a></p>
              <p>Phone/WhatsApp: +91 74610 27503</p>
              <p>Website: <a className="underline" href="https://www.alafaque.com">www.alafaque.com</a></p>
            </div>
          </Section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
