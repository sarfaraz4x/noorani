import { useOutletContext } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleGauge,
  Hash,
  Languages,
  Lightbulb,
  Loader2,
  Play,
  Quote,
  RotateCcw,
  Tag,
  Target,
  Volume2,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import type { VocabExample, VocabProgress, VocabWord } from "@/types/app";

type NeighborWord = { id: string; arabic: string; meaning_en: string; sort_order: number };
type WordWithCategory = VocabWord & { category?: { name_en: string; name_ar: string } | { name_en: string; name_ar: string }[] | null };

const difficultyNames: Record<number, string> = {
  1: "Foundation",
  2: "Beginner",
  3: "Intermediate",
  4: "Advanced",
  5: "Expert",
};

const containsArabicScript = (value?: string | null) => !!value && /[\u0600-\u06ff]/.test(value);

export default function WordDetailPage() {
  const premium = useOutletContext<boolean>();
  const { wordId = "" } = useParams();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState("");
  const [audioPlaying, setAudioPlaying] = useState(false);

  const detail = useQuery({
    queryKey: ["vocab-word", premium, wordId, profile?.id],
    enabled: !!wordId && !!profile?.id,
    queryFn: async () => {
      const wordResult = await supabase.from("vocab_words").select("*, category:vocab_categories(name_en,name_ar)").eq("id", wordId).single();
      if (wordResult.error) throw wordResult.error;
      const word = wordResult.data as WordWithCategory;
      const [examples, progress, previous, next] = await Promise.all([
        supabase.from("vocab_examples").select("id,word_id,surah_number,ayah_number,surah_name_en,surah_name_ar,verse_arabic,verse_translation,verse_translation_hi,word_position,context_note,sort_order").eq("word_id", wordId).order("sort_order"),
        supabase.from("user_vocab_progress").select("*").eq("user_id", profile!.id).eq("word_id", wordId).maybeSingle(),
        supabase.from("vocab_words").select("id,arabic,meaning_en,sort_order").lt("sort_order", word.sort_order).order("sort_order", { ascending: false }).limit(1).maybeSingle(),
        supabase.from("vocab_words").select("id,arabic,meaning_en,sort_order").gt("sort_order", word.sort_order).order("sort_order", { ascending: true }).limit(1).maybeSingle(),
      ]);
      const error = examples.error || progress.error || previous.error || next.error;
      if (error) throw error;
      return {
        word,
        examples: (examples.data ?? []) as VocabExample[],
        progress: progress.data as VocabProgress | null,
        previous: previous.data as NeighborWord | null,
        next: next.data as NeighborWord | null,
      };
    },
  });

  const update = useMutation({
    mutationFn: async (kind: "learn" | "bookmark" | "reset") => {
      const current = detail.data?.progress;
      const payload = kind === "bookmark"
        ? { is_bookmarked: !current?.is_bookmarked }
        : kind === "reset"
          ? { mastery_level: 0, times_reviewed: 0, times_correct: 0, last_reviewed_at: null }
          : {
              mastery_level: Math.min(5, (current?.mastery_level ?? 0) + 1),
              times_reviewed: (current?.times_reviewed ?? 0) + 1,
              times_correct: (current?.times_correct ?? 0) + 1,
              last_reviewed_at: new Date().toISOString(),
            };
      const { error } = await supabase.from("user_vocab_progress").upsert({ user_id: profile!.id, word_id: wordId, ...payload }, { onConflict: "user_id,word_id" });
      if (error) throw error;
      return kind;
    },
    onSuccess: (kind) => {
      setMessage(kind === "bookmark" ? "Bookmark updated" : kind === "reset" ? "Mastery reset" : "Great work — mastery updated");
      queryClient.invalidateQueries({ queryKey: ["vocab-word", premium, wordId] });
      queryClient.invalidateQueries({ queryKey: ["vocab-summary"] });
      queryClient.invalidateQueries({ queryKey: ["vocab-words"] });
    },
    onError: () => setMessage("This change could not be saved. Please try again."),
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft" && detail.data?.previous) navigate(`/app/words/${detail.data.previous.id}`);
      if (event.key === "ArrowRight" && detail.data?.next) navigate(`/app/words/${detail.data.next.id}`);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [detail.data?.next, detail.data?.previous, navigate]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    setMessage("");
  }, [wordId]);

  const playAudio = () => {
    if (!detail.data?.word.audio_url) return;
    setAudioPlaying(true);
    const audio = new Audio(detail.data.word.audio_url);
    audio.onended = () => setAudioPlaying(false);
    audio.onerror = () => { setAudioPlaying(false); setMessage("Pronunciation audio could not be played."); };
    audio.play().catch(() => { setAudioPlaying(false); setMessage("Pronunciation audio could not be played."); });
  };

  const word = detail.data?.word;
  const wordProgress = detail.data?.progress;
  const category = useMemo(() => {
    if (!word?.category) return null;
    return Array.isArray(word.category) ? word.category[0] : word.category;
  }, [word?.category]);
  const romanMeaning = word?.meaning_hi || (!containsArabicScript(word?.meaning_ur) ? word?.meaning_ur : null);
  const urduMeaning = containsArabicScript(word?.meaning_ur) ? word?.meaning_ur : null;
  const accuracy = wordProgress?.times_reviewed ? Math.round((wordProgress.times_correct / wordProgress.times_reviewed) * 100) : 0;

  if (detail.isLoading) return <div className="mx-auto max-w-6xl space-y-6"><Skeleton className="h-12 w-56" /><Skeleton className="h-[520px] rounded-[2rem]" /><div className="grid gap-4 md:grid-cols-3"><Skeleton className="h-32 rounded-2xl" /><Skeleton className="h-32 rounded-2xl" /><Skeleton className="h-32 rounded-2xl" /></div></div>;
  if (!word || detail.error) return <div className="mx-auto max-w-xl rounded-3xl border bg-white p-10 text-center"><BookOpen className="mx-auto h-10 w-10 text-slate-300" /><h1 className="mt-4 text-2xl font-black">Word unavailable</h1><p className="mt-2 text-destructive">This vocabulary record or its supporting fields could not be loaded.</p><Button asChild variant="outline" className="mt-5"><Link to="/app/words"><ArrowLeft className="mr-2 h-4 w-4" />Back to all words</Link></Button></div>;

  return <div className="mx-auto max-w-6xl space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Button asChild variant="ghost"><Link to="/app/words"><ArrowLeft className="mr-2 h-4 w-4" />All 700 words</Link></Button>
      <div className="flex items-center gap-2 text-sm text-muted-foreground"><span>Word {word.sort_order}</span><span>•</span><span>{category?.name_en || "Quranic vocabulary"}</span></div>
    </div>

    <nav className="grid grid-cols-2 gap-3" aria-label="Word navigation">
      {detail.data.previous ? <Button asChild variant="outline" className="h-auto justify-start rounded-2xl p-4"><Link to={`/app/words/${detail.data.previous.id}`}><ChevronLeft className="mr-3 h-5 w-5 shrink-0" /><span className="min-w-0 text-left"><span className="block text-xs font-normal text-muted-foreground">Previous word</span><span className="block truncate font-bold"><span lang="ar" dir="rtl" className="mr-2 text-lg">{detail.data.previous.arabic}</span>{detail.data.previous.meaning_en}</span></span></Link></Button> : <div />}
      {detail.data.next && <Button asChild variant="outline" className="h-auto justify-end rounded-2xl p-4"><Link to={`/app/words/${detail.data.next.id}`}><span className="min-w-0 text-right"><span className="block text-xs font-normal text-muted-foreground">Next word</span><span className="block truncate font-bold">{detail.data.next.meaning_en}<span lang="ar" dir="rtl" className="ml-2 text-lg">{detail.data.next.arabic}</span></span></span><ChevronRight className="ml-3 h-5 w-5 shrink-0" /></Link></Button>}
    </nav>

    <Card className="overflow-hidden rounded-[2rem] border-0 shadow-xl shadow-slate-200/70">
      <div className="grid lg:grid-cols-[.9fr_1.1fr]">
        <div className="relative flex min-h-[430px] flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-teal-950 via-teal-800 to-emerald-600 p-8 text-white">
          <div className="absolute -left-10 -top-10 h-40 w-40 rounded-full bg-amber-300/20 blur-3xl" />
          <div className="absolute -bottom-10 -right-10 h-48 w-48 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute left-6 top-6 flex gap-2"><Badge className="border-white/20 bg-white/10 text-white hover:bg-white/10">#{word.sort_order} · {difficultyNames[word.difficulty_level] || `Level ${word.difficulty_level}`}</Badge>{word.is_free && <Badge className="bg-amber-300 text-amber-950 hover:bg-amber-300">Free access</Badge>}</div>
          <Button size="icon" variant="ghost" className="absolute right-6 top-5 rounded-full text-white hover:bg-white/15 hover:text-white" onClick={() => update.mutate("bookmark")} disabled={update.isPending} aria-label={wordProgress?.is_bookmarked ? "Remove bookmark" : "Bookmark word"}><Bookmark className={`h-6 w-6 ${wordProgress?.is_bookmarked ? "fill-amber-300 text-amber-300" : ""}`} /></Button>
          <p lang="ar" dir="rtl" className="relative font-serif text-8xl leading-[1.5] md:text-9xl">{word.arabic}</p>
          <p className="relative mt-2 text-xl font-bold text-amber-200">{word.transliteration || "—"}</p>
          {word.audio_url && <Button variant="secondary" className="relative mt-6 rounded-full" onClick={playAudio} disabled={audioPlaying}>{audioPlaying ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Volume2 className="mr-2 h-4 w-4" />}Listen to pronunciation</Button>}
        </div>

        <CardContent className="flex flex-col justify-center p-7 md:p-10">
          <p className="text-xs font-black uppercase tracking-[.2em] text-primary">Complete meaning</p>
          <h1 className="mt-2 text-4xl font-black text-slate-900 md:text-5xl">{word.meaning_en}</h1>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-700"><Languages className="h-4 w-4" />Roman Urdu / Hindi</div><p className="mt-2 text-xl font-black text-slate-900">{romanMeaning || "Not available"}</p></div>
            {urduMeaning && <div className="rounded-2xl border border-teal-200 bg-teal-50 p-4"><p className="text-xs font-bold uppercase tracking-wider text-teal-700">Urdu</p><p lang="ur" dir="rtl" className="mt-2 text-2xl font-black text-slate-900">{urduMeaning}</p></div>}
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <InfoTile icon={Hash} label="Quran rank" value={`#${word.sort_order}`} />
            <InfoTile icon={Target} label="Used in Quran" value={`${word.frequency_count.toLocaleString()}×`} />
            <InfoTile icon={Tag} label="Grammar" value={word.part_of_speech || "—"} capitalize />
            <InfoTile icon={CircleGauge} label="Difficulty" value={`${word.difficulty_level}/5`} />
          </div>
          <div className="mt-7 rounded-2xl border bg-slate-50 p-5"><div className="flex items-center justify-between"><div><p className="font-black">Your mastery</p><p className="text-sm text-muted-foreground">Review this word until you reach level 5.</p></div><span className="text-2xl font-black text-primary">{wordProgress?.mastery_level ?? 0}/5</span></div><Progress className="mt-3 h-2.5" value={((wordProgress?.mastery_level ?? 0) / 5) * 100} /><div className="mt-4 flex flex-wrap gap-2"><Button onClick={() => update.mutate("learn")} disabled={update.isPending || wordProgress?.mastery_level === 5}><Check className="mr-2 h-4 w-4" />{wordProgress?.mastery_level === 5 ? "Mastered" : "I learned this word"}</Button>{wordProgress && <Button variant="ghost" size="sm" onClick={() => update.mutate("reset")} disabled={update.isPending}><RotateCcw className="mr-2 h-4 w-4" />Reset</Button>}</div></div>
          {message && <p className="mt-4 rounded-xl bg-primary/10 p-3 text-sm font-semibold text-primary" role="status">{message}</p>}
        </CardContent>
      </div>
    </Card>

    <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <Card><CardContent className="p-5"><p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Arabic root</p><p lang="ar" dir="rtl" className="mt-2 font-serif text-3xl font-black">{word.arabic_root || "—"}</p><p className="mt-1 text-xs text-muted-foreground">Root data appears when available in the source.</p></CardContent></Card>
      <Card><CardContent className="p-5"><p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Review history</p><p className="mt-2 text-3xl font-black">{wordProgress?.times_reviewed ?? 0}</p><p className="mt-1 text-xs text-muted-foreground">Total review attempts</p></CardContent></Card>
      <Card><CardContent className="p-5"><p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Accuracy</p><p className="mt-2 text-3xl font-black">{accuracy}%</p><p className="mt-1 text-xs text-muted-foreground">{wordProgress?.times_correct ?? 0} correct answers</p></CardContent></Card>
      <Card><CardContent className="p-5"><p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Last reviewed</p><p className="mt-2 text-lg font-black">{wordProgress?.last_reviewed_at ? new Date(wordProgress.last_reviewed_at).toLocaleDateString() : "Not yet"}</p><p className="mt-1 text-xs text-muted-foreground">{wordProgress?.next_review_at ? `Next: ${new Date(wordProgress.next_review_at).toLocaleDateString()}` : "Review to begin your learning history"}</p></CardContent></Card>
    </section>

    {(word.notes || word.arabic_root) && <Card className="border-blue-100 bg-blue-50/50"><CardContent className="flex gap-4 p-6"><span className="h-fit rounded-xl bg-blue-100 p-2 text-blue-700"><Lightbulb className="h-5 w-5" /></span><div><h2 className="font-black text-slate-900">Language notes</h2><p className="mt-1 leading-7 text-slate-600">{word.notes || `This word comes from the Arabic root ${word.arabic_root}.`}</p></div></CardContent></Card>}

    <Card className="overflow-hidden rounded-[2rem]"><CardHeader className="border-b bg-slate-50"><CardTitle className="flex items-center gap-3"><Quote className="h-6 w-6 text-primary" />Quranic examples <Badge variant="secondary">{detail.data.examples.length}</Badge></CardTitle></CardHeader><CardContent className="space-y-5 p-5 md:p-7">
      {detail.data.examples.length ? detail.data.examples.map((example, index) => <article key={example.id} className="overflow-hidden rounded-2xl border bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-gradient-to-r from-amber-50 to-teal-50 px-5 py-3"><div className="flex items-center gap-2"><span className="grid h-7 w-7 place-items-center rounded-full bg-primary text-xs font-black text-white">{index + 1}</span><span className="font-bold">Surah {example.surah_name_en}</span>{example.surah_name_ar && <span lang="ar" dir="rtl" className="text-muted-foreground">{example.surah_name_ar}</span>}</div><div className="flex gap-2">{example.word_position != null && <Badge variant="secondary">Word position {example.word_position}</Badge>}<Badge variant="outline" className="bg-white">{example.surah_number}:{example.ayah_number}</Badge></div></div>
        <div className="p-5 md:p-7"><p lang="ar" dir="rtl" className="font-serif text-3xl leading-[2.1] text-slate-900 md:text-4xl">{example.verse_arabic}</p><div className="mt-5 grid gap-3 md:grid-cols-2"><div className="rounded-xl bg-slate-50 p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">English translation</p><p className="mt-2 leading-7 text-slate-700">{example.verse_translation}</p></div>{example.verse_translation_hi && <div className="rounded-xl bg-amber-50 p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-amber-600">Roman Urdu / Hindi</p><p className="mt-2 leading-7 text-slate-700">{example.verse_translation_hi}</p></div>}</div>{example.context_note && <div className="mt-4 flex gap-2 rounded-xl border border-teal-100 bg-teal-50 p-4 text-sm leading-6 text-teal-900"><Lightbulb className="mt-0.5 h-4 w-4 shrink-0" />{example.context_note}</div>}</div>
      </article>) : <div className="py-10 text-center"><Quote className="mx-auto h-10 w-10 text-slate-200" /><h3 className="mt-3 font-black">Example being prepared</h3><p className="mt-1 text-muted-foreground">No Quranic verse example is stored for this word yet.</p></div>}
    </CardContent></Card>

    <nav className="sticky bottom-4 z-20 grid grid-cols-2 gap-3 rounded-2xl border bg-white/95 p-3 shadow-2xl backdrop-blur" aria-label="Continue learning">
      <Button asChild variant="outline" size="lg" disabled={!detail.data.previous}><Link to={detail.data.previous ? `/app/words/${detail.data.previous.id}` : "#"}><ChevronLeft className="mr-2 h-5 w-5" />Previous</Link></Button>
      <Button asChild size="lg" disabled={!detail.data.next}><Link to={detail.data.next ? `/app/words/${detail.data.next.id}` : "#"}>Next word<ChevronRight className="ml-2 h-5 w-5" /></Link></Button>
    </nav>
  </div>;
}

function InfoTile({ icon: Icon, label, value, capitalize = false }: { icon: typeof Hash; label: string; value: string; capitalize?: boolean }) {
  return <div className="rounded-xl border p-3"><Icon className="h-4 w-4 text-primary" /><p className="mt-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p><p className={`mt-0.5 truncate text-sm font-black text-slate-800 ${capitalize ? "capitalize" : ""}`} title={value}>{value}</p></div>;
}
