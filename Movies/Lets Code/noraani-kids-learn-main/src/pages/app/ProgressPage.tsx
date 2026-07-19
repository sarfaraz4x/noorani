import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

export default function ProgressPage() {
  const { profile } = useAuth();
  const { data, isLoading } = useQuery({ queryKey: ["all-progress", profile?.id], enabled: !!profile?.id, queryFn: async () => {
    const [words, quizzes, lessons] = await Promise.all([
      supabase.from("user_vocab_progress").select("mastery_level,times_reviewed,times_correct,last_reviewed_at").eq("user_id", profile!.id),
      supabase.from("user_quiz_attempts").select("total_questions,correct_answers,xp_earned,completed_at").eq("user_id", profile!.id).order("completed_at", { ascending: false }).limit(10),
      supabase.from("lesson_progress").select("is_completed,watched_seconds").eq("user_id", profile!.id),
    ]); const error = words.error || quizzes.error || lessons.error; if (error) throw error; return { words: words.data ?? [], quizzes: quizzes.data ?? [], lessons: lessons.data ?? [] };
  }});
  const learned = data?.words.filter((word) => word.mastery_level >= 1).length ?? 0;
  const mastered = data?.words.filter((word) => word.mastery_level >= 3).length ?? 0;
  const correct = data?.quizzes.reduce((sum, item) => sum + item.correct_answers, 0) ?? 0;
  const questions = data?.quizzes.reduce((sum, item) => sum + item.total_questions, 0) ?? 0;
  return <div className="space-y-6"><div><h1 className="text-3xl font-black">Your progress</h1><p className="mt-2 text-muted-foreground">Only synchronized Supabase activity is shown here.</p></div><div className="grid gap-4 md:grid-cols-3"><Card><CardContent className="p-6"><p className="text-3xl font-black">{isLoading ? "—" : learned}</p><p className="text-muted-foreground">Words started</p></CardContent></Card><Card><CardContent className="p-6"><p className="text-3xl font-black">{isLoading ? "—" : mastered}</p><p className="text-muted-foreground">Words mastered</p></CardContent></Card><Card><CardContent className="p-6"><p className="text-3xl font-black">{questions ? Math.round(correct / questions * 100) : 0}%</p><p className="text-muted-foreground">Quiz accuracy</p></CardContent></Card></div><Card><CardHeader><CardTitle>Quranic 700 completion</CardTitle></CardHeader><CardContent><div className="mb-2 flex justify-between text-sm"><span>Mastery level 3+</span><span>{mastered}/700</span></div><Progress value={mastered / 7} /></CardContent></Card><Card><CardHeader><CardTitle>Recent quiz attempts</CardTitle></CardHeader><CardContent className="space-y-3">{data?.quizzes.map((quiz, index) => <div key={`${quiz.completed_at}-${index}`} className="flex items-center justify-between rounded-xl border p-4"><span>{new Date(quiz.completed_at).toLocaleDateString()}</span><span className="font-bold">{quiz.correct_answers}/{quiz.total_questions}</span></div>)}{!data?.quizzes.length && !isLoading && <p className="text-muted-foreground">No synchronized quiz attempts yet.</p>}</CardContent></Card></div>;
}
