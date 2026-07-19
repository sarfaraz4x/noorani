import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock3, GraduationCap, MailPlus, RefreshCw, Search, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";

type TeacherRow = { id: string | null; email: string; full_name: string | null; role: string | null; created_at: string; pending: boolean };

export default function AdminTeachersPage() {
  const [email, setEmail] = useState("");
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [removing, setRemoving] = useState<TeacherRow | null>(null);
  const queryClient = useQueryClient();
  const teachers = useQuery({ queryKey: ["admin-teachers"], queryFn: async () => { const { data, error } = await supabase.rpc("admin_list_teachers"); if (error) throw error; return data as TeacherRow[]; } });
  const filtered = useMemo(() => { const value = search.toLowerCase(); return (teachers.data ?? []).filter((teacher) => !value || teacher.email.toLowerCase().includes(value) || teacher.full_name?.toLowerCase().includes(value)); }, [search, teachers.data]);
  const setTeacher = useMutation({
    mutationFn: async ({ target, enabled }: { target: string; enabled: boolean }) => { const { error } = await supabase.rpc("admin_set_teacher", { p_email: target.trim().toLowerCase(), p_is_teacher: enabled }); if (error) throw error; },
    onSuccess: (_data, variables) => { setEmail(""); setAddOpen(false); setRemoving(null); setMessage(variables.enabled ? "Teacher access granted. Pending invitations activate automatically on signup." : "Teacher access removed."); queryClient.invalidateQueries({ queryKey: ["admin-teachers"] }); queryClient.invalidateQueries({ queryKey: ["admin-users"] }); queryClient.invalidateQueries({ queryKey: ["admin-stats"] }); },
    onError: (error) => setMessage(error.message),
  });
  const active = teachers.data?.filter((teacher) => !teacher.pending).length ?? 0;
  const pendingCount = teachers.data?.filter((teacher) => teacher.pending).length ?? 0;

  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="font-bold uppercase tracking-widest text-primary">Access control</p><h1 className="text-3xl font-black">Teacher management</h1><p className="mt-2 text-muted-foreground">Server-authoritative roles and invitations shared with the mobile app.</p></div><div className="flex gap-2"><Button variant="outline" onClick={() => teachers.refetch()} disabled={teachers.isFetching}><RefreshCw className={`mr-2 h-4 w-4 ${teachers.isFetching ? "animate-spin" : ""}`} />Refresh</Button><Dialog open={addOpen} onOpenChange={setAddOpen}><DialogTrigger asChild><Button><MailPlus className="mr-2 h-4 w-4" />Add teacher</Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>Grant teacher access</DialogTitle><DialogDescription>Existing users become teachers immediately. New email addresses receive a pending invitation that is applied when they sign up.</DialogDescription></DialogHeader><form onSubmit={(event) => { event.preventDefault(); setTeacher.mutate({ target: email, enabled: true }); }} className="space-y-4"><div><Label htmlFor="teacher-email">Email address</Label><Input id="teacher-email" type="email" autoFocus value={email} onChange={(event) => setEmail(event.target.value)} placeholder="teacher@example.com" required /></div><DialogFooter><Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button><Button disabled={setTeacher.isPending}>Grant access</Button></DialogFooter></form></DialogContent></Dialog></div></div>
    {message && <p className="rounded-xl border bg-white p-4 text-sm" role="status">{message}</p>}
    {teachers.error && <p className="rounded-xl bg-destructive/10 p-4 text-destructive">{teachers.error.message}</p>}
    <section className="grid gap-4 sm:grid-cols-3"><Card><CardContent className="p-5"><GraduationCap className="h-6 w-6 text-primary" /><p className="mt-3 text-3xl font-black">{teachers.data?.length ?? 0}</p><p className="text-sm text-muted-foreground">Total teacher access</p></CardContent></Card><Card><CardContent className="p-5"><UserCheck className="h-6 w-6 text-emerald-600" /><p className="mt-3 text-3xl font-black">{active}</p><p className="text-sm text-muted-foreground">Active accounts</p></CardContent></Card><Card><CardContent className="p-5"><Clock3 className="h-6 w-6 text-amber-600" /><p className="mt-3 text-3xl font-black">{pendingCount}</p><p className="text-sm text-muted-foreground">Pending signup</p></CardContent></Card></section>
    <Card><CardContent className="p-4"><label className="relative block"><Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" /><Input className="pl-10" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search teacher name or email" /></label></CardContent></Card>
    <Card className="overflow-hidden"><div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>Teacher</TableHead><TableHead>Status</TableHead><TableHead>Granted</TableHead><TableHead className="text-right">Action</TableHead></TableRow></TableHeader><TableBody>{filtered.map((teacher) => <TableRow key={teacher.id || teacher.email}><TableCell><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-full bg-amber-100 font-black text-amber-700">{(teacher.full_name || teacher.email).slice(0, 1).toUpperCase()}</span><div><p className="font-bold">{teacher.full_name || teacher.email.split("@")[0]}</p><p className="text-xs text-muted-foreground">{teacher.email}</p></div></div></TableCell><TableCell><Badge className={teacher.pending ? "bg-amber-500 hover:bg-amber-500" : "bg-emerald-600 hover:bg-emerald-600"}>{teacher.pending ? "Pending signup" : "Active teacher"}</Badge></TableCell><TableCell>{new Date(teacher.created_at).toLocaleDateString()}</TableCell><TableCell className="text-right"><Button size="sm" variant="destructive" onClick={() => setRemoving(teacher)}>Remove access</Button></TableCell></TableRow>)}{!teachers.isLoading && !filtered.length && <TableRow><TableCell colSpan={4} className="h-32 text-center text-muted-foreground">No teachers match your search.</TableCell></TableRow>}</TableBody></Table></div></Card>
    <AlertDialog open={!!removing} onOpenChange={(open) => !open && setRemoving(null)}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Remove teacher access?</AlertDialogTitle><AlertDialogDescription>{removing?.email} will return to the student role. Their account and existing content are not deleted.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => removing && setTeacher.mutate({ target: removing.email, enabled: false })}>Remove teacher</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </div>;
}
