import { useQuery } from "@tanstack/react-query";
import { Clock, GraduationCap } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import type { Course } from "@/types/app";

export default function CoursesPage() {
  const { data = [], isLoading, error } = useQuery({ queryKey: ["published-courses"], queryFn: async () => {
    const { data, error } = await supabase.from("courses").select("id,title,description,instructor_name,thumbnail_url,total_lessons,total_duration_minutes,difficulty,rating,is_free,price,currency,enrolled_count,is_published,teacher_id").eq("is_published", true).order("created_at", { ascending: false });
    if (error) throw error; return data as Course[];
  }});
  return <div><h1 className="text-3xl font-black">Courses</h1><p className="mb-7 mt-2 text-muted-foreground">Published learning programs from Alafaque teachers.</p>
    {error && <p className="rounded-xl bg-destructive/10 p-4 text-destructive">Courses could not be loaded.</p>}
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3" aria-busy={isLoading}>{data.map((course) => <Card key={course.id} className="overflow-hidden"><div className="aspect-video bg-slate-100">{course.thumbnail_url ? <img src={course.thumbnail_url} alt="" className="h-full w-full object-cover" loading="lazy" /> : <div className="grid h-full place-items-center"><GraduationCap className="h-12 w-12 text-slate-300" /></div>}</div><CardContent className="p-5"><div className="mb-3 flex gap-2"><Badge>{course.difficulty || "All levels"}</Badge><Badge variant="outline">{course.is_free ? "Free" : `${course.currency} ${course.price}`}</Badge></div><h2 className="text-xl font-bold">{course.title}</h2><p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{course.description}</p><div className="mt-4 flex justify-between text-sm text-muted-foreground"><span>{course.instructor_name}</span><span className="flex items-center gap-1"><Clock className="h-4 w-4" />{course.total_lessons} lessons</span></div></CardContent></Card>)}</div>
    {!isLoading && !data.length && <div className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">No published courses are available yet.</div>}
  </div>;
}
