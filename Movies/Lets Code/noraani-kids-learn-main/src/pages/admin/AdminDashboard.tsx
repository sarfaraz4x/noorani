import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, Clapperboard, GraduationCap, Radio, RefreshCw, ShieldCheck, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";

const management = [
  { to: "/teacher", title: "Teacher studio", description: "Create your own courses, add recorded lessons and teach live as a super administrator.", icon: GraduationCap, tone: "bg-teal-50 text-teal-700" },
  { to: "/admin/users", title: "All users", description: "Search profiles, review activity, manage access plans and promote teachers.", icon: Users, tone: "bg-emerald-50 text-emerald-700" },
  { to: "/admin/teachers", title: "Teacher management", description: "Invite teachers, review active access and remove teacher roles.", icon: GraduationCap, tone: "bg-amber-50 text-amber-700" },
  { to: "/admin/courses", title: "Course oversight", description: "Review publishing, pricing, ownership, lessons and enrollment totals.", icon: BookOpen, tone: "bg-blue-50 text-blue-700" },
  { to: "/admin/live-classes", title: "Live-class control", description: "Monitor scheduled and live sessions, force-end classes and manage recordings.", icon: Radio, tone: "bg-rose-50 text-rose-700" },
  { to: "/admin/recordings", title: "Recordings library", description: "Open and audit recordings from completed classes in one desktop library.", icon: Clapperboard, tone: "bg-violet-50 text-violet-700" },
];

export default function AdminDashboard() {
  const stats = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const [students, teachers, courses, live, recordings] = await Promise.all([
        supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "student"),
        supabase.rpc("admin_list_teachers"),
        supabase.from("courses").select("id", { count: "exact", head: true }),
        supabase.from("live_classes").select("id", { count: "exact", head: true }).eq("status", "live"),
        supabase.from("live_classes").select("id", { count: "exact", head: true }).eq("status", "ended").not("recording_url", "is", null),
      ]);
      const error = students.error || teachers.error || courses.error || live.error || recordings.error;
      if (error) throw error;
      return { students: students.count ?? 0, teachers: teachers.data?.length ?? 0, courses: courses.count ?? 0, live: live.count ?? 0, recordings: recordings.count ?? 0 };
    },
  });
  const statCards = [
    { value: stats.data?.students ?? 0, label: "Total students", icon: Users, tone: "bg-emerald-50 text-emerald-700" },
    { value: stats.data?.teachers ?? 0, label: "Active teachers", icon: GraduationCap, tone: "bg-amber-50 text-amber-700" },
    { value: stats.data?.live ?? 0, label: "Live classes", icon: Radio, tone: "bg-rose-50 text-rose-700" },
    { value: stats.data?.courses ?? 0, label: "Total courses", icon: BookOpen, tone: "bg-blue-50 text-blue-700" },
    { value: stats.data?.recordings ?? 0, label: "Recordings", icon: Clapperboard, tone: "bg-violet-50 text-violet-700" },
  ];

  return <div className="space-y-8">
    <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-950 via-slate-900 to-teal-900 p-7 text-white md:p-10">
      <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-primary/20 blur-3xl" />
      <div className="relative flex flex-wrap items-end justify-between gap-6"><div><p className="flex items-center gap-2 text-sm font-bold uppercase tracking-[.2em] text-amber-300"><ShieldCheck className="h-4 w-4" />Super administrator</p><h1 className="mt-3 text-4xl font-black">Academy control center</h1><p className="mt-3 max-w-2xl text-slate-300">Manage the same users, teachers, courses, live classes and recordings used by the Alafaque mobile app.</p></div><Button variant="secondary" onClick={() => stats.refetch()} disabled={stats.isFetching}><RefreshCw className={`mr-2 h-4 w-4 ${stats.isFetching ? "animate-spin" : ""}`} />Refresh data</Button></div>
    </section>

    {stats.error && <p className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-destructive">Some admin metrics could not be read. Confirm the deployed super-admin RLS and RPC migrations.</p>}
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">{stats.isLoading ? Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-32 rounded-2xl" />) : statCards.map(({ value, label, icon: Icon, tone }) => <Card key={label}><CardContent className="p-5"><span className={`inline-flex rounded-2xl p-2.5 ${tone}`}><Icon className="h-5 w-5" /></span><p className="mt-4 text-3xl font-black">{value}</p><p className="text-sm text-muted-foreground">{label}</p></CardContent></Card>)}</section>

    <section><div className="mb-4"><h2 className="text-2xl font-black">Management</h2><p className="text-muted-foreground">All operational areas from the mobile admin panel, adapted for desktop.</p></div><div className="grid gap-4 lg:grid-cols-2">{management.map(({ to, title, description, icon: Icon, tone }) => <Link key={to} to={to} className="group"><Card className="h-full transition group-hover:-translate-y-0.5 group-hover:border-primary/30 group-hover:shadow-lg"><CardContent className="flex items-center gap-4 p-5"><span className={`rounded-2xl p-3 ${tone}`}><Icon className="h-6 w-6" /></span><div className="min-w-0 flex-1"><h3 className="font-black">{title}</h3><p className="mt-1 text-sm leading-6 text-muted-foreground">{description}</p></div><ArrowRight className="h-5 w-5 text-slate-300 transition group-hover:translate-x-1 group-hover:text-primary" /></CardContent></Card></Link>)}</div></section>
  </div>;
}
