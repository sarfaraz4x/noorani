import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Clock, GraduationCap } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Course } from "@/types/app";

export default function CoursesPage() {
  const { data = [], isLoading, error } = useQuery({ queryKey: ["published-courses"], queryFn: async () => {
    const { data, error } = await supabase.from("courses").select("id,title,description,instructor_name,thumbnail_url,total_lessons,total_duration_minutes,difficulty,rating,is_free,price,currency,enrolled_count,is_published,teacher_id").eq("is_published", true).order("created_at", { ascending: false });
    if (error) throw error; return data as Course[];
  }});
  return <div><h1 className="text-3xl font-black">Courses</h1><p className="mb-7 mt-2 text-muted-foreground">Published learning programs from Alafaque teachers.</p>
    {error && <p className="rounded-xl bg-destructive/10 p-4 text-destructive">Courses could not be loaded.</p>}
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3" aria-busy={isLoading}>{data.map((course) => <Card key={course.id} className="group overflow-hidden transition hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl"><Link to={`/app/courses/${course.id}`} className="block"><div className="aspect-video overflow-hidden bg-slate-100">{course.thumbnail_url ? <img src={course.thumbnail_url} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" /> : <div className="grid h-full place-items-center"><GraduationCap className="h-12 w-12 text-slate-300" /></div>}</div></Link><CardContent className="p-5"><div className="mb-3 flex gap-2"><Badge>{course.difficulty || "All levels"}</Badge><Badge variant="outline">{course.is_free ? "Free" : `${course.currency} ${course.price}`}</Badge></div><Link to={`/app/courses/${course.id}`}><h2 className="text-xl font-bold transition hover:text-primary">{course.title}</h2></Link><p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{course.description}</p><div className="mt-4 flex justify-between text-sm text-muted-foreground"><span>{course.instructor_name}</span><span className="flex items-center gap-1"><Clock className="h-4 w-4" />{course.total_lessons} lessons</span></div><Button asChild className="mt-5 w-full"><Link to={`/app/courses/${course.id}`}>Open course <ArrowRight className="ml-2 h-4 w-4" /></Link></Button></CardContent></Card>)}</div>
    {!isLoading && !data.length && <div className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">No published courses are available yet.</div>}
  </div>;
}
