import { NavLink, Outlet } from "react-router-dom";
import { BookOpen, ChartNoAxesCombined, Clapperboard, GraduationCap, LayoutDashboard, LogOut, Menu, Radio, ShieldCheck, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

const studentLinks = [
  ["/app", "Dashboard", LayoutDashboard],
  ["/app/courses", "Courses", GraduationCap],
  ["/app/words", "Quranic 700", BookOpen],
  ["/app/progress", "Progress", ChartNoAxesCombined],
] as const;

export function AppShell() {
  const { profile, role, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const roleLinks = role === "super_admin"
    ? [
        ["/admin", "Admin dashboard", ShieldCheck],
        ["/teacher", "Teacher studio", GraduationCap],
      ] as const
    : role === "teacher"
      ? [
          ["/teacher", "Teacher dashboard", ShieldCheck],
          ["/teacher/courses", "My courses", GraduationCap],
          ["/teacher/live-classes", "Live classes", Radio],
          ["/teacher/recordings", "Recordings", Clapperboard],
        ] as const
      : [];
  const links = [...studentLinks, ...roleLinks];

  return <div className="min-h-screen bg-slate-50">
    <aside className={cn("fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r bg-slate-950 text-white transition-transform lg:translate-x-0", open ? "translate-x-0" : "-translate-x-full")}>
      <div className="flex h-20 items-center justify-between border-b border-white/10 px-5">
        <NavLink to="/" className="flex items-center gap-3" onClick={() => setOpen(false)}>
          <img src="/brand-mark.png" alt="Al Afaque Academy" className="h-11 w-11 rounded-xl bg-white object-contain p-1" />
          <span className="font-bold tracking-wide">AL AFAQUE</span>
        </NavLink>
        <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close navigation"><X /></button>
      </div>
      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto p-4" aria-label="Application navigation">
        {links.map(([to, label, Icon]) => <NavLink key={to} to={to} end={to === "/app" || to === "/admin" || to === "/teacher"} onClick={() => setOpen(false)} className={({ isActive }) => cn("flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-slate-300 hover:bg-white/10 hover:text-white", isActive && "bg-primary text-white")}><Icon className="h-5 w-5" />{label}</NavLink>)}
      </nav>
      <div className="mx-4 mb-4 rounded-xl border border-white/10 bg-white/5 p-4">
        <p className="truncate font-semibold">{profile?.full_name}</p>
        <p className="mb-3 text-xs capitalize text-slate-400">{role?.replace("_", " ")}</p>
        <Button variant="ghost" className="w-full justify-start text-slate-200 hover:bg-white/10 hover:text-white" onClick={() => signOut()}><LogOut className="mr-2 h-4 w-4" />Sign out</Button>
      </div>
    </aside>
    {open && <button className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu overlay" />}
    <div className="lg:pl-72">
      <header className="sticky top-0 z-30 flex h-16 items-center border-b bg-white/90 px-4 backdrop-blur lg:px-8">
        <button className="mr-3 rounded-lg p-2 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu /></button>
        <p className="text-sm text-muted-foreground">Assalamu alaikum, <span className="font-semibold text-foreground">{profile?.full_name}</span></p>
      </header>
      <main className="mx-auto max-w-7xl p-4 md:p-8"><Outlet /></main>
    </div>
  </div>;
}
