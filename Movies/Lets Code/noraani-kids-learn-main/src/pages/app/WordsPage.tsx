import { useOutletContext } from "react-router-dom";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Bookmark,
  BookOpenCheck,
  ChevronLeft,
  ChevronRight,
  Hash,
  Languages,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { VocabCategory, VocabProgress, VocabWord } from "@/types/app";

const PAGE_SIZE = 30;
type SortMode = "learning" | "frequency" | "alphabetical";

const difficultyNames: Record<number, string> = {
  1: "Foundation",
  2: "Beginner",
  3: "Intermediate",
  4: "Advanced",
  5: "Expert",
};

export default function WordsPage() {
  const premium = useOutletContext<boolean>();
  const { profile } = useAuth();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [difficulty, setDifficulty] = useState("all");
  const [sort, setSort] = useState<SortMode>("learning");
  const [page, setPage] = useState(0);

  const categoriesQuery = useQuery({
    queryKey: ["vocab-categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("vocab_categories").select("*").order("sort_order");
      if (error) throw error;
      return data as VocabCategory[];
    },
  });

  const summaryQuery = useQuery({
    queryKey: ["vocab-summary", premium, profile?.id],
    enabled: !!profile?.id,
    queryFn: async () => {
      const [words, progress] = await Promise.all([
        supabase.from("vocab_words").select("id", { count: "exact", head: true }),
        supabase.from("user_vocab_progress").select("mastery_level,is_bookmarked").eq("user_id", profile!.id),
      ]);
      const error = words.error || progress.error;
      if (error) throw error;
      return {
        total: words.count ?? 0,
        started: progress.data?.filter((item) => item.mastery_level > 0).length ?? 0,
        mastered: progress.data?.filter((item) => item.mastery_level >= 3).length ?? 0,
        saved: progress.data?.filter((item) => item.is_bookmarked).length ?? 0,
      };
    },
  });

  const wordsQuery = useQuery({
    queryKey: ["vocab-words", premium, category, difficulty, query, sort, page, profile?.id],
    enabled: !!profile?.id,
    queryFn: async () => {
      let request = supabase.from("vocab_words").select(
        "id,category_id,arabic,arabic_root,transliteration,meaning_en,meaning_ur,meaning_hi,part_of_speech,frequency_count,difficulty_level,audio_url,notes,sort_order,is_free",
        { count: "exact" },
      );
      if (category !== "all") request = request.eq("category_id", category);
      if (difficulty !== "all") request = request.eq("difficulty_level", Number(difficulty));
      const cleanQuery = query.trim().replace(/[,%()]/g, "");
      if (cleanQuery) {
        request = request.or(`arabic.ilike.%${cleanQuery}%,transliteration.ilike.%${cleanQuery}%,meaning_en.ilike.%${cleanQuery}%,meaning_ur.ilike.%${cleanQuery}%,meaning_hi.ilike.%${cleanQuery}%`);
      }
      if (sort === "frequency") request = request.order("frequency_count", { ascending: false });
      else if (sort === "alphabetical") request = request.order("meaning_en", { ascending: true });
      else request = request.order("sort_order", { ascending: true });

      const from = page * PAGE_SIZE;
      const { data, error, count } = await request.range(from, from + PAGE_SIZE - 1);
      if (error) throw error;
      const ids = (data ?? []).map((word) => word.id);
      const progress = ids.length
        ? await supabase.from("user_vocab_progress").select("id,word_id,mastery_level,times_reviewed,times_correct,is_bookmarked,last_reviewed_at").eq("user_id", profile!.id).in("word_id", ids)
        : { data: [], error: null };
      if (progress.error) throw progress.error;
      return { words: data as VocabWord[], count: count ?? 0, progress: progress.data as VocabProgress[] };
    },
  });

  const progressMap = useMemo(
    () => new Map(wordsQuery.data?.progress.map((item) => [item.word_id, item])),
    [wordsQuery.data],
  );
  const pageCount = Math.ceil((wordsQuery.data?.count ?? 0) / PAGE_SIZE);
  const currentCategory = categoriesQuery.data?.find((item) => item.id === category);
  const changeFilter = (callback: () => void) => { callback(); setPage(0); };
  const resetFilters = () => { setQuery(""); setCategory("all"); setDifficulty("all"); setSort("learning"); setPage(0); };
  const hasFilters = !!query || category !== "all" || difficulty !== "all" || sort !== "learning";
  const summaryCards: { value: number | string; label: string; icon: LucideIcon; color: string }[] = [
    { value: summaryQuery.data?.total ?? "—", label: "Total words", icon: Hash, color: "bg-blue-50 text-blue-700" },
    { value: summaryQuery.data?.started ?? "—", label: "Started", icon: Languages, color: "bg-violet-50 text-violet-700" },
    { value: summaryQuery.data?.mastered ?? "—", label: "Mastered", icon: BookOpenCheck, color: "bg-teal-50 text-teal-700" },
    { value: summaryQuery.data?.saved ?? "—", label: "Bookmarked", icon: Bookmark, color: "bg-amber-50 text-amber-700" },
  ];

  return <div className="space-y-7">
    <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-950 via-teal-950 to-teal-800 p-7 text-white md:p-10">
      <div className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-amber-300/20 blur-3xl" />
      <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-[.2em] text-amber-300"><Sparkles className="h-4 w-4" /> Quranic vocabulary</p>
          <h1 className="mt-3 text-4xl font-black md:text-5xl">The Quranic 700</h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-teal-50/80">Learn the most frequently used Quranic words with English and Roman Urdu meanings, Arabic roots, grammar, Quran frequency, examples and synchronized mastery.</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur">
          <div className="mb-2 flex justify-between gap-8 text-sm"><span className="text-teal-100">Mastered</span><strong>{summaryQuery.data?.mastered ?? 0}/{summaryQuery.data?.total || 700}</strong></div>
          <Progress className="h-2.5 w-64 bg-white/15" value={summaryQuery.data?.total ? (summaryQuery.data.mastered / summaryQuery.data.total) * 100 : 0} />
        </div>
      </div>
    </section>

    <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {summaryCards.map(({ value, label, icon: Icon, color }) => <Card key={label}><CardContent className="flex items-center gap-3 p-4 md:p-5"><span className={`rounded-2xl p-2.5 ${color}`}><Icon className="h-5 w-5" /></span><div><p className="text-2xl font-black">{value}</p><p className="text-xs text-muted-foreground md:text-sm">{label}</p></div></CardContent></Card>)}
    </section>

    <section className="sticky top-16 z-20 rounded-2xl border bg-white/95 p-4 shadow-lg shadow-slate-200/50 backdrop-blur">
      <div className="grid gap-3 lg:grid-cols-[1fr_180px_180px_auto]">
        <label className="relative"><span className="sr-only">Search words</span><Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" /><Input className="h-11 pl-10" placeholder="Search Arabic, English, Roman Urdu…" value={query} onChange={(event) => changeFilter(() => setQuery(event.target.value))} /></label>
        <label><span className="sr-only">Difficulty</span><select className="h-11 w-full rounded-md border bg-background px-3 text-sm" value={difficulty} onChange={(event) => changeFilter(() => setDifficulty(event.target.value))}><option value="all">All difficulty</option>{[1, 2, 3, 4, 5].map((level) => <option value={level} key={level}>{level}. {difficultyNames[level]}</option>)}</select></label>
        <label><span className="sr-only">Sort words</span><select className="h-11 w-full rounded-md border bg-background px-3 text-sm" value={sort} onChange={(event) => changeFilter(() => setSort(event.target.value as SortMode))}><option value="learning">Learning order</option><option value="frequency">Most used first</option><option value="alphabetical">English A–Z</option></select></label>
        <Button variant="outline" className="h-11" onClick={resetFilters} disabled={!hasFilters}><RotateCcw className="mr-2 h-4 w-4" />Reset</Button>
      </div>
      {categoriesQuery.data && categoriesQuery.data.length > 1 && <div className="mt-3 flex gap-2 overflow-x-auto pb-1"><Button size="sm" variant={category === "all" ? "default" : "outline"} onClick={() => changeFilter(() => setCategory("all"))}>All categories</Button>{categoriesQuery.data.map((item) => <Button key={item.id} size="sm" variant={category === item.id ? "default" : "outline"} className="whitespace-nowrap" onClick={() => changeFilter(() => setCategory(item.id))}>{item.name_en}</Button>)}</div>}
    </section>

    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-xl font-black">{currentCategory?.name_en || "All vocabulary"}</h2><p className="text-sm text-muted-foreground">{wordsQuery.data?.count ?? 0} words found</p></div>
      <Badge variant="outline" className="gap-2 px-3 py-1.5"><SlidersHorizontal className="h-3.5 w-3.5" />Page {page + 1} of {Math.max(1, pageCount)}</Badge>
    </div>

    {wordsQuery.error && <p className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-destructive">Vocabulary could not be loaded. Verify that all Quranic vocabulary migrations and RLS policies are deployed.</p>}

    {wordsQuery.isLoading ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 9 }).map((_, index) => <Skeleton key={index} className="h-64 rounded-3xl" />)}</div> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {wordsQuery.data?.words.map((word) => {
        const wordProgress = progressMap.get(word.id);
        const romanMeaning = word.meaning_hi || word.meaning_ur;
        return <Link to={`/app/words/${word.id}`} key={word.id} className="group focus:outline-none">
          <Card className="h-full overflow-hidden border-slate-200 transition duration-300 group-hover:-translate-y-1 group-hover:border-primary/30 group-hover:shadow-xl group-focus:ring-2 group-focus:ring-primary">
            <CardContent className="p-0">
              <div className="flex items-center justify-between border-b bg-gradient-to-r from-amber-50 to-teal-50 px-5 py-3">
                <div className="flex items-center gap-2"><span className="text-xs font-black text-slate-500">#{word.sort_order}</span><Badge variant="outline" className="bg-white/80 text-[11px]">{difficultyNames[word.difficulty_level] || `Level ${word.difficulty_level}`}</Badge></div>
                {wordProgress?.is_bookmarked && <Bookmark className="h-5 w-5 fill-primary text-primary" aria-label="Bookmarked" />}
              </div>
              <div className="p-5">
                <p lang="ar" dir="rtl" className="text-center font-serif text-6xl leading-[1.5] text-slate-900">{word.arabic}</p>
                <p className="text-center text-sm font-semibold text-primary">{word.transliteration || "Transliteration not available"}</p>
                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-50 p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">English</p><p className="mt-1 font-black text-slate-800">{word.meaning_en}</p></div>
                  <div className="rounded-xl bg-amber-50 p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-amber-600">Roman Urdu</p><p className="mt-1 font-black text-slate-800">{romanMeaning || "—"}</p></div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t pt-4 text-xs text-muted-foreground"><span className="capitalize">{word.part_of_speech || "Word"}</span><span className="font-semibold text-slate-600">Used {word.frequency_count.toLocaleString()}× in Quran</span></div>
                <div className="mt-3"><div className="mb-1 flex justify-between text-[11px] text-muted-foreground"><span>Mastery</span><span>{wordProgress?.mastery_level ?? 0}/5</span></div><div className="flex gap-1">{[1, 2, 3, 4, 5].map((level) => <span key={level} className={`h-1.5 flex-1 rounded-full ${level <= (wordProgress?.mastery_level ?? 0) ? "bg-primary" : "bg-slate-200"}`} />)}</div></div>
              </div>
            </CardContent>
          </Card>
        </Link>;
      })}
    </div>}

    {!wordsQuery.isLoading && !wordsQuery.data?.words.length && <div className="rounded-3xl border border-dashed bg-white p-12 text-center"><Search className="mx-auto h-10 w-10 text-slate-300" /><h3 className="mt-4 text-lg font-black">No words found</h3><p className="mt-1 text-muted-foreground">Try a different spelling or reset the filters.</p><Button variant="outline" className="mt-5" onClick={resetFilters}>Clear all filters</Button></div>}

    {pageCount > 1 && <nav className="flex flex-col items-center justify-between gap-4 rounded-2xl border bg-white p-4 sm:flex-row" aria-label="Vocabulary pages">
      <Button variant="outline" disabled={page === 0} onClick={() => { setPage((value) => value - 1); window.scrollTo({ top: 500, behavior: "smooth" }); }}><ChevronLeft className="mr-2 h-4 w-4" />Previous page</Button>
      <div className="flex items-center gap-1">{Array.from({ length: pageCount }, (_, index) => index).filter((index) => index === 0 || index === pageCount - 1 || Math.abs(index - page) <= 1).map((index, position, visible) => <span key={index} className="flex items-center">{position > 0 && index - visible[position - 1] > 1 && <span className="px-2 text-muted-foreground">…</span>}<Button size="icon" variant={index === page ? "default" : "ghost"} className="h-9 w-9" onClick={() => { setPage(index); window.scrollTo({ top: 500, behavior: "smooth" }); }} aria-label={`Go to page ${index + 1}`}>{index + 1}</Button></span>)}</div>
      <Button variant="outline" disabled={page >= pageCount - 1} onClick={() => { setPage((value) => value + 1); window.scrollTo({ top: 500, behavior: "smooth" }); }}>Next page<ChevronRight className="ml-2 h-4 w-4" /></Button>
    </nav>}
  </div>;
}
