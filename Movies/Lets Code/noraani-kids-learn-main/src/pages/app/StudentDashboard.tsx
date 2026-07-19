import { useQuery } from "@tanstack/react-query";
import { BookOpen, Flame, GraduationCap, Trophy } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

type EnrollmentRow = { course_id: string; course: { id: string; title: string; total_lessons: number } | { id: string; title: string; total_lessons: number }[] | null };

export default function StudentDashboard() {
  const { profile } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ["student-dashboard", profile?.id],
    enabled: !!profile?.id,
    queryFn: async () => {
      const [enrollments, lessonProgress, vocabStats] = await Promise.all([
        supabase.from("enrollments").select("course_id, course:courses(id,title,total_lessons)").eq("user_id", profile!.id),
        supabase.from("lesson_progress").select("lesson_id,course_id,is_completed,last_watched_at").eq("user_id", profile!.id),
        supabase.from("user_vocab_stats").select("total_words_learned,total_xp,current_streak").eq("user_id", profile!.id).maybeSingle(),
      ]);
      const error = enrollments.error || lessonProgress.error || vocabStats.error;
      if (error) throw error;
      return { enrollments: (enrollments.data ?? []) as EnrollmentRow[], progress: lessonProgress.data ?? [], stats: vocabStats.data };
    },
  });
  const completed = data?.progress.filter((item) => item.is_completed).length ?? 0;
  const stats = [
    [data?.enrollments.length ?? 0, "Enrolled courses", GraduationCap],
    [completed, "Lessons completed", Trophy],
    [data?.stats?.total_words_learned ?? 0, "Words learned", BookOpen],
    [data?.stats?.current_streak ?? 0, "Day streak", Flame],
  ] as const;

  return <div className="space-y-8">
    <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 to-teal-900 p-7 text-white md:p-10">
      <p className="mb-2 text-sm font-bold uppercase tracking-[.2em] text-amber-300">Your learning space</p>
      <h1 className="max-w-2xl text-3xl font-black md:text-5xl">Build Quranic Arabic, one word at a time.</h1>
      <p className="mt-4 max-w-xl text-slate-200">Your course, vocabulary and quiz activity is saved to the same Alafaque account used in the mobile app.</p>
      <Button asChild className="mt-6"><Link to="/app/words">Continue Quranic 700</Link></Button>
    </section>
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-busy={isLoading}>
      {stats.map(([value, label, Icon]) => <Card key={label}><CardContent className="flex items-center gap-4 p-5"><span className="rounded-2xl bg-primary/10 p-3 text-primary"><Icon /></span><div><p className="text-2xl font-black">{isLoading ? "—" : value}</p><p className="text-sm text-muted-foreground">{label}</p></div></CardContent></Card>)}
    </section>
    <Card><CardHeader><CardTitle>Your courses</CardTitle></CardHeader><CardContent className="space-y-4">
      {!data?.enrollments.length && !isLoading ? <div className="rounded-2xl border border-dashed p-8 text-center"><p className="text-muted-foreground">You are not enrolled in a course yet.</p><Button asChild variant="outline" className="mt-4"><Link to="/app/courses">Browse courses</Link></Button></div> : data?.enrollments.map((enrollment) => {
        const items = data.progress.filter((item) => item.course_id === enrollment.course_id);
        const done = items.filter((item) => item.is_completed).length;
        const course = Array.isArray(enrollment.course) ? enrollment.course[0] : enrollment.course;
        const total = course?.total_lessons || 1;
        return <div key={enrollment.course_id} className="rounded-2xl border p-4"><div className="mb-2 flex justify-between gap-4"><span className="font-bold">{course?.title}</span><span className="text-sm text-muted-foreground">{done}/{total}</span></div><Progress value={(done / total) * 100} /></div>;
      })}
    </CardContent></Card>
  </div>;
}
