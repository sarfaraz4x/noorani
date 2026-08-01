import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Crown, Diamond, GraduationCap, Mail, Phone, RefreshCw, Search, ShieldAlert, UserRound, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";

type UserRole = "student" | "teacher" | "super_admin";
type UserRow = { id: string; full_name: string; email: string | null; phone: string | null; role: UserRole; avatar_url: string | null; streak_count: number; total_minutes_learned: number; created_at: string };
type PublishedCourse = { id: string; title: string; instructor_name: string; is_free: boolean };
type UserEntitlements = { vocabulary: boolean; vocabularyOwned: boolean; adminCourseIds: string[]; ownedCourseIds: string[] };

const emptyEntitlements = (): UserEntitlements => ({ vocabulary: false, vocabularyOwned: false, adminCourseIds: [], ownedCourseIds: [] });
const displayName = (user: UserRow) => user.full_name && user.full_name !== "Alafaque learner" ? user.full_name : user.email?.split("@")[0] || (user.phone ? `Learner ••••${user.phone.slice(-4)}` : "Learner");
const errorDetails = (error: { message?: string; details?: string; hint?: string; code?: string } | null) => error ? [error.message, error.details, error.hint, error.code ? `Code: ${error.code}` : ""].filter(Boolean).join(" · ") : "";

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [editingUser, setEditingUser] = useState<UserRow | null>(null);
  const [draftVocabulary, setDraftVocabulary] = useState(false);
  const [draftCourseIds, setDraftCourseIds] = useState<string[]>([]);
  const [message, setMessage] = useState("");

  const usersQuery = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const [profiles, courses, entitlementResult] = await Promise.all([
        supabase.from("profiles").select("id,full_name,email,phone,role,avatar_url,streak_count,total_minutes_learned,created_at").order("created_at", { ascending: false }),
        supabase.from("courses").select("id,title,instructor_name,is_free").eq("is_published", true).order("created_at", { ascending: false }),
        supabase.rpc("admin_list_user_entitlements"),
      ]);
      if (profiles.error) throw profiles.error;
      if (courses.error) throw courses.error;
      const entitlements: Record<string, UserEntitlements> = {};
      if (!entitlementResult.error) (entitlementResult.data || []).forEach((row) => {
        entitlements[row.user_id] = {
          vocabulary: row.vocabulary_admin_grant === true,
          vocabularyOwned: row.vocabulary_owned === true,
          adminCourseIds: row.admin_course_ids || [],
          ownedCourseIds: row.owned_course_ids || [],
        };
      });
      return { users: profiles.data as UserRow[], courses: courses.data as PublishedCourse[], entitlements, entitlementError: errorDetails(entitlementResult.error) };
    },
  });

  const filtered = useMemo(() => {
    const value = search.trim().toLowerCase();
    return (usersQuery.data?.users ?? []).filter((user) => {
      const matches = !value || displayName(user).toLowerCase().includes(value) || user.email?.toLowerCase().includes(value) || user.phone?.includes(value);
      return matches && (roleFilter === "all" || user.role === roleFilter);
    });
  }, [roleFilter, search, usersQuery.data?.users]);

  const openAccess = (user: UserRow) => {
    const access = usersQuery.data?.entitlements[user.id] || emptyEntitlements();
    setEditingUser(user); setDraftVocabulary(access.vocabulary || access.vocabularyOwned); setDraftCourseIds([...access.adminCourseIds]); setMessage("");
  };
  const toggleCourse = (courseId: string) => {
    if (editingUser && usersQuery.data?.entitlements[editingUser.id]?.ownedCourseIds.includes(courseId)) return;
    setDraftCourseIds((ids) => ids.includes(courseId) ? ids.filter((id) => id !== courseId) : [...ids, courseId]);
  };

  const saveAccess = useMutation({
    mutationFn: async () => {
      if (!editingUser) throw new Error("Select a user first.");
      const { error } = await supabase.rpc("admin_set_user_entitlements", { p_user_id: editingUser.id, p_vocabulary_lifetime: draftVocabulary, p_course_ids: draftCourseIds });
      if (error) throw error;
    },
    onSuccess: () => { setEditingUser(null); setMessage("User access updated."); queryClient.invalidateQueries({ queryKey: ["admin-users"] }); },
    onError: (error: Error) => setMessage(error.message),
  });
  const promote = useMutation({
    mutationFn: async (user: UserRow) => { if (!user.email) throw new Error("This profile has no email address."); const { error } = await supabase.rpc("admin_set_teacher", { p_email: user.email, p_is_teacher: true }); if (error) throw error; },
    onSuccess: () => { setMessage("Teacher access granted."); queryClient.invalidateQueries({ queryKey: ["admin-users"] }); queryClient.invalidateQueries({ queryKey: ["admin-teachers"] }); queryClient.invalidateQueries({ queryKey: ["admin-stats"] }); },
    onError: (error: Error) => setMessage(error.message),
  });

  const roleCounts = { all: usersQuery.data?.users.length ?? 0, student: usersQuery.data?.users.filter((user) => user.role === "student").length ?? 0, teacher: usersQuery.data?.users.filter((user) => user.role === "teacher").length ?? 0, super_admin: usersQuery.data?.users.filter((user) => user.role === "super_admin").length ?? 0 };
  const accessForEditing = editingUser ? usersQuery.data?.entitlements[editingUser.id] || emptyEntitlements() : emptyEntitlements();

  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="font-bold uppercase tracking-widest text-primary">User management</p><h1 className="text-3xl font-black">All registered users</h1><p className="mt-2 text-muted-foreground">Review account contacts and grant Quranic 700 or individual course access.</p></div><Button variant="outline" onClick={() => usersQuery.refetch()} disabled={usersQuery.isFetching}><RefreshCw className={`mr-2 h-4 w-4 ${usersQuery.isFetching ? "animate-spin" : ""}`} />Refresh</Button></div>
    {message && <div className="rounded-xl border bg-white p-4 text-sm" role="status">{message}</div>}
    {usersQuery.data?.entitlementError && <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><ShieldAlert className="h-5 w-5 shrink-0" /><div><strong>Access management needs the latest admin migration.</strong><p className="mt-1">{usersQuery.data.entitlementError}</p></div></div>}
    {usersQuery.error && <p className="rounded-xl bg-destructive/10 p-4 text-destructive">{usersQuery.error.message}</p>}

    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[
      { key: "all", label: "All profiles", Icon: Users }, { key: "student", label: "Students", Icon: UserRound }, { key: "teacher", label: "Teachers", Icon: GraduationCap }, { key: "super_admin", label: "Administrators", Icon: Crown },
    ].map(({ key, label, Icon }) => <button key={key} onClick={() => setRoleFilter(key)} className={`rounded-2xl border bg-white p-4 text-left transition hover:shadow-md ${roleFilter === key ? "border-primary ring-2 ring-primary/15" : ""}`}><Icon className="h-5 w-5 text-primary" /><p className="mt-3 text-2xl font-black">{roleCounts[key as keyof typeof roleCounts]}</p><p className="text-sm text-muted-foreground">{label}</p></button>)}</section>

    <Card><CardContent className="p-4"><div className="grid gap-3 md:grid-cols-[1fr_200px]"><label className="relative"><Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" /><Input className="pl-10" placeholder="Search name, email or phone" value={search} onChange={(event) => setSearch(event.target.value)} /></label><select className="h-10 rounded-md border bg-background px-3 text-sm" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}><option value="all">All roles</option><option value="student">Students</option><option value="teacher">Teachers</option><option value="super_admin">Administrators</option></select></div></CardContent></Card>

    <Card className="overflow-hidden"><div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>User</TableHead><TableHead>Role</TableHead><TableHead>Learning</TableHead><TableHead>Access</TableHead><TableHead>Joined</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader><TableBody>{filtered.map((user) => {
      const access = usersQuery.data?.entitlements[user.id] || emptyEntitlements(); const courseCount = new Set([...access.adminCourseIds, ...access.ownedCourseIds]).size;
      return <TableRow key={user.id}><TableCell><div className="flex min-w-64 items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/10 font-black text-primary">{displayName(user).slice(0, 1).toUpperCase()}</span><div className="min-w-0"><p className="font-bold">{displayName(user)}</p><p className="flex items-center gap-1 truncate text-xs text-muted-foreground"><Mail className="h-3 w-3" />{user.email || "Email not provided"}</p><p className="flex items-center gap-1 truncate text-xs text-muted-foreground"><Phone className="h-3 w-3" />{user.phone || "Phone not provided"}{user.phone && <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold">CONTACT ONLY</span>}</p></div></div></TableCell><TableCell><Badge variant={user.role === "super_admin" ? "destructive" : user.role === "teacher" ? "default" : "secondary"} className="capitalize">{user.role.replace("_", " ")}</Badge></TableCell><TableCell><p className="font-semibold">🔥 {user.streak_count || 0} day streak</p><p className="text-xs text-muted-foreground">{Math.round((user.total_minutes_learned || 0) / 60)} hours learned</p></TableCell><TableCell><div className="flex flex-wrap gap-1">{access.vocabulary || access.vocabularyOwned ? <Badge className="bg-amber-500 hover:bg-amber-500"><Diamond className="mr-1 h-3 w-3" />700 Words</Badge> : <Badge variant="outline">Free vocabulary</Badge>}{courseCount > 0 && <Badge variant="secondary"><BookOpen className="mr-1 h-3 w-3" />{courseCount} course{courseCount === 1 ? "" : "s"}</Badge>}</div></TableCell><TableCell className="whitespace-nowrap text-sm">{new Date(user.created_at).toLocaleDateString()}</TableCell><TableCell><div className="flex justify-end gap-2">{user.role === "student" && user.email && <Button size="sm" variant="outline" onClick={() => promote.mutate(user)} disabled={promote.isPending}><GraduationCap className="mr-1.5 h-4 w-4" />Make teacher</Button>}{user.role !== "super_admin" && <Button size="sm" onClick={() => openAccess(user)} disabled={Boolean(usersQuery.data?.entitlementError)}>Manage Access</Button>}</div></TableCell></TableRow>;
    })}{!usersQuery.isLoading && !filtered.length && <TableRow><TableCell colSpan={6} className="h-32 text-center text-muted-foreground">No matching users.</TableCell></TableRow>}</TableBody></Table></div></Card>

    <Dialog open={!!editingUser} onOpenChange={(open) => !open && !saveAccess.isPending && setEditingUser(null)}><DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto"><DialogHeader><DialogTitle>Manage access for {editingUser ? displayName(editingUser) : "user"}</DialogTitle><DialogDescription>Select exactly what this user can access. Paid purchases remain protected and cannot be removed here.</DialogDescription></DialogHeader>
      <div className="space-y-5"><div className="flex items-center gap-4 rounded-2xl border bg-amber-50 p-4"><span className="rounded-xl bg-amber-200 p-2 text-amber-800"><Diamond /></span><div className="min-w-0 flex-1"><p className="font-black">700 Quranic Words — Lifetime</p><p className="text-sm text-muted-foreground">Unlock the complete vocabulary library for this user only.</p></div><Switch checked={draftVocabulary} onCheckedChange={setDraftVocabulary} disabled={accessForEditing.vocabularyOwned} /></div>{accessForEditing.vocabularyOwned && <p className="rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">This user purchased lifetime access, so it cannot be removed from the admin panel.</p>}
        <div><h3 className="font-black">Published courses</h3><p className="text-sm text-muted-foreground">Select multiple teacher courses. Courses already owned cannot be removed here.</p></div>
        <div className="space-y-2">{usersQuery.data?.courses.map((course) => { const owned = accessForEditing.ownedCourseIds.includes(course.id); const selected = owned || draftCourseIds.includes(course.id); return <button type="button" key={course.id} disabled={owned} onClick={() => toggleCourse(course.id)} className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left ${selected ? "border-primary bg-primary/5" : "hover:bg-slate-50"} ${owned ? "cursor-not-allowed opacity-70" : ""}`}><Checkbox checked={selected} disabled={owned} tabIndex={-1} /><div className="min-w-0 flex-1"><p className="font-bold">{course.title}</p><p className="text-xs text-muted-foreground">By {course.instructor_name || "Teacher"}{course.is_free ? " · Free course" : ""}</p></div>{owned && <Badge variant="outline">Already owned</Badge>}</button>; })}{!usersQuery.data?.courses.length && <p className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">No teacher has published a course yet.</p>}</div>
      </div>
      <DialogFooter><Button variant="outline" onClick={() => setEditingUser(null)} disabled={saveAccess.isPending}>Cancel</Button><Button onClick={() => saveAccess.mutate()} disabled={saveAccess.isPending}>{saveAccess.isPending ? "Saving…" : "Save Access"}</Button></DialogFooter>
    </DialogContent></Dialog>
  </div>;
}
