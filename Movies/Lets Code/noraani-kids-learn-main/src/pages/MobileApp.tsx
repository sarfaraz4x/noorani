import { useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Check,
  Download,
  GraduationCap,
  Languages,
  LockKeyhole,
  Play,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  WifiOff,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

// Add the public APK path here after uploading it, for example: "/downloads/alafaque.apk".
const APK_DOWNLOAD_URL = "";

const features = [
  { icon: BookOpen, title: "Quranic 700", text: "Learn high-frequency Quranic words with meanings, transliteration and examples." },
  { icon: GraduationCap, title: "Guided courses", text: "Follow structured lessons from Alafaque teachers wherever you are." },
  { icon: Trophy, title: "Synced progress", text: "Your lessons, vocabulary and achievements stay connected to your web account." },
  { icon: Volume2, title: "Learn by listening", text: "Practice Arabic pronunciation with clear, focused audio learning tools." },
  { icon: Languages, title: "Built for understanding", text: "Arabic learning supported by familiar meanings and simple explanations." },
  { icon: ShieldCheck, title: "Safe learning space", text: "A focused, child-friendly experience powered by secure Alafaque accounts." },
];

export default function MobileApp() {
  useEffect(() => window.scrollTo(0, 0), []);

  return <div className="min-h-screen overflow-hidden bg-[#fffdf8]">
    <Header />

    <main>
      <section className="relative isolate overflow-hidden border-b bg-gradient-to-br from-teal-50 via-amber-50 to-rose-50">
        <div className="absolute -left-20 top-24 -z-10 h-72 w-72 rounded-full bg-teal-200/40 blur-3xl" />
        <div className="absolute -right-24 bottom-10 -z-10 h-96 w-96 rounded-full bg-rose-200/50 blur-3xl" />
        <div className="container mx-auto grid min-h-[720px] items-center gap-12 px-4 py-16 lg:grid-cols-[1.05fr_.95fr] lg:px-6 lg:py-20">
          <div className="mx-auto max-w-2xl text-center lg:mx-0 lg:text-left">
            <Badge className="mb-5 rounded-full bg-teal-100 px-4 py-2 text-sm font-bold text-teal-800 hover:bg-teal-100">
              <Sparkles className="mr-2 h-4 w-4" /> Learning that travels with you
            </Badge>
            <h1 className="text-5xl font-black leading-[1.05] tracking-tight text-slate-900 sm:text-6xl lg:text-7xl">
              Alafaque learning,
              <span className="block bg-gradient-to-r from-teal-600 to-primary bg-clip-text text-transparent">now in your pocket.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-slate-600 lg:mx-0">
              Help your child build Quranic Arabic and Islamic knowledge through a warm, guided mobile experience—using the same account and progress as the website.
            </p>

            <div className="mx-auto mt-6 flex w-fit items-center gap-3 rounded-2xl border border-amber-200 bg-white/80 px-5 py-3 shadow-sm backdrop-blur lg:mx-0">
              <span className="text-3xl font-black text-slate-900">₹199</span>
              <span className="border-l border-amber-200 pl-3 text-left text-sm font-bold leading-5 text-slate-600">
                Lifetime access
                <span className="block text-xs font-semibold text-teal-700">One-time payment</span>
              </span>
            </div>

            <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row lg:items-start">
              {APK_DOWNLOAD_URL ? <Button size="lg" className="h-14 rounded-2xl px-7 text-base font-black shadow-xl shadow-primary/20" asChild>
                <a href={APK_DOWNLOAD_URL} download>
                  <Download className="mr-2 h-5 w-5" /> Download APK
                </a>
              </Button> : <Button size="lg" className="h-14 rounded-2xl px-7 text-base font-black" disabled>
                <Download className="mr-2 h-5 w-5" /> APK coming soon
              </Button>}
              <Button size="lg" variant="outline" className="h-14 rounded-2xl border-2 px-7 text-base font-bold" asChild>
                <Link to="/auth">
                  Use the web app <ArrowRight className="ml-2 h-5 w-5" />
                </Link>
              </Button>
            </div>
            <div className="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm font-semibold text-slate-600 lg:justify-start">
              <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-teal-600" /> Android APK</span>
              <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-teal-600" /> One shared account</span>
              <span className="flex items-center gap-1.5"><Check className="h-4 w-4 text-teal-600" /> Child-friendly design</span>
            </div>
          </div>

          <div className="relative mx-auto flex w-full max-w-[570px] items-center justify-center py-6">
            <div className="absolute left-1 top-20 hidden rounded-2xl bg-white p-4 shadow-xl sm:block">
              <div className="flex items-center gap-3"><span className="rounded-xl bg-amber-100 p-2 text-amber-600"><Star className="h-5 w-5 fill-current" /></span><div><p className="text-xs text-slate-500">Daily streak</p><p className="font-black text-slate-900">7 days strong!</p></div></div>
            </div>
            <div className="absolute bottom-20 right-0 z-20 hidden rounded-2xl bg-white p-4 shadow-xl sm:block">
              <div className="flex items-center gap-3"><span className="rounded-xl bg-teal-100 p-2 text-teal-700"><BookOpen className="h-5 w-5" /></span><div><p className="text-xs text-slate-500">Quranic 700</p><p className="font-black text-slate-900">Keep learning</p></div></div>
            </div>

            <div className="relative w-[285px] rounded-[3.25rem] border-[9px] border-slate-900 bg-slate-900 p-1.5 shadow-[0_35px_80px_-20px_rgba(15,23,42,.5)] sm:w-[310px]">
              <div className="absolute left-1/2 top-3 z-20 h-6 w-28 -translate-x-1/2 rounded-full bg-slate-900" />
              <div className="min-h-[610px] overflow-hidden rounded-[2.6rem] bg-[#fffaf1]">
                <div className="bg-gradient-to-br from-slate-950 to-teal-900 px-5 pb-7 pt-12 text-white">
                  <div className="flex items-center justify-between"><div><p className="text-xs text-teal-200">Assalamu alaikum</p><p className="font-black">Young Learner</p></div><img src="/alafaque.png" alt="" className="h-11 w-11 rounded-full bg-white object-cover" /></div>
                  <div className="mt-6 rounded-2xl bg-white/10 p-4 backdrop-blur"><div className="flex items-center justify-between"><span className="text-xs text-teal-100">Today’s learning</span><span className="text-xs font-bold text-amber-300">60%</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-white/15"><div className="h-full w-3/5 rounded-full bg-amber-300" /></div></div>
                </div>
                <div className="space-y-4 p-5">
                  <div><p className="text-xs font-bold uppercase tracking-widest text-primary">Word of the day</p><div className="mt-2 rounded-3xl bg-gradient-to-br from-amber-100 to-rose-100 p-5 text-center"><p lang="ar" dir="rtl" className="font-serif text-5xl leading-relaxed text-slate-900">عِلْم</p><p className="font-black text-slate-800">Knowledge</p><p className="text-xs text-slate-500">ʿilm</p><button className="mt-3 rounded-full bg-white p-2 text-primary shadow" aria-label="Play example"><Play className="h-4 w-4 fill-current" /></button></div></div>
                  <div className="grid grid-cols-2 gap-3"><div className="rounded-2xl bg-teal-50 p-3"><BookOpen className="h-5 w-5 text-teal-600" /><p className="mt-2 text-sm font-black">700 Words</p><p className="text-[11px] text-slate-500">Continue lesson</p></div><div className="rounded-2xl bg-amber-50 p-3"><Trophy className="h-5 w-5 text-amber-600" /><p className="mt-2 text-sm font-black">Quick Quiz</p><p className="text-[11px] text-slate-500">Test yourself</p></div></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 lg:py-28">
        <div className="container mx-auto px-4 lg:px-6">
          <div className="mx-auto max-w-2xl text-center"><p className="font-bold uppercase tracking-[.2em] text-teal-600">Made for meaningful learning</p><h2 className="mt-3 text-4xl font-black text-slate-900 md:text-5xl">Everything your learner needs</h2><p className="mt-4 text-lg text-slate-600">A calm, focused experience that makes daily learning feel achievable and rewarding.</p></div>
          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{features.map(({ icon: Icon, title, text }) => <article key={title} className="group rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-xl"><span className="inline-flex rounded-2xl bg-teal-50 p-3 text-teal-700 transition group-hover:bg-teal-600 group-hover:text-white"><Icon className="h-6 w-6" /></span><h3 className="mt-5 text-xl font-black text-slate-900">{title}</h3><p className="mt-2 leading-7 text-slate-600">{text}</p></article>)}</div>
        </div>
      </section>

      <section className="px-4 pb-20 lg:pb-28">
        <div className="container mx-auto max-w-5xl overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-teal-950 via-teal-900 to-slate-950 px-6 py-12 text-white shadow-2xl shadow-teal-950/15 md:px-12 lg:grid lg:grid-cols-[1fr_auto] lg:items-center lg:gap-12 lg:py-14">
          <div>
            <Badge className="rounded-full bg-amber-300 px-4 py-1.5 font-black text-slate-950 hover:bg-amber-300">Quranic 700</Badge>
            <h2 className="mt-5 text-3xl font-black md:text-5xl">Understand more—without another monthly bill.</h2>
            <p className="mt-4 max-w-2xl text-lg leading-8 text-teal-50/80">Learn 700 high-frequency Quranic words with meanings, transliteration, examples, quizzes and synced progress.</p>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm font-bold text-teal-50">
              <span className="flex items-center gap-2"><Check className="h-5 w-5 text-amber-300" /> Lifetime access</span>
              <span className="flex items-center gap-2"><Check className="h-5 w-5 text-amber-300" /> One-time payment</span>
              <span className="flex items-center gap-2"><Check className="h-5 w-5 text-amber-300" /> Web and mobile learning</span>
            </div>
          </div>
          <div className="mt-9 rounded-3xl border border-white/10 bg-white/10 p-6 text-center backdrop-blur lg:mt-0 lg:min-w-64">
            <p className="text-sm font-bold uppercase tracking-[.2em] text-amber-300">Lifetime price</p>
            <p className="mt-2 text-6xl font-black">₹199</p>
            <p className="mt-1 text-sm font-semibold text-teal-100">Pay once. Learn for life.</p>
            <Button size="lg" className="mt-6 h-14 w-full rounded-2xl bg-amber-300 font-black text-slate-950 hover:bg-amber-200" asChild>
              <Link to="/auth">Get lifetime access <ArrowRight className="ml-2 h-5 w-5" /></Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="px-4 pb-20 lg:pb-28">
        <div className="container mx-auto overflow-hidden rounded-[2.5rem] bg-slate-950 px-6 py-12 text-white md:px-12 lg:flex lg:items-center lg:justify-between lg:py-16">
          <div className="max-w-2xl"><div className="mb-4 flex items-center gap-2 text-amber-300"><LockKeyhole className="h-5 w-5" /><WifiOff className="h-5 w-5" /></div><h2 className="text-3xl font-black md:text-4xl">Be first to get the Alafaque APK</h2><p className="mt-3 text-slate-300">The download button is ready. Once the APK is attached, it will become available here without changing the page design.</p></div>
          <div className="mt-7 lg:mt-0">{APK_DOWNLOAD_URL ? <Button size="lg" className="h-14 rounded-2xl px-7 font-black" asChild><a href={APK_DOWNLOAD_URL} download><Download className="mr-2 h-5 w-5" />Download APK</a></Button> : <Button size="lg" className="h-14 rounded-2xl px-7 font-black" disabled><Download className="mr-2 h-5 w-5" />APK coming soon</Button>}</div>
        </div>
      </section>
    </main>
    <Footer />
  </div>;
}
