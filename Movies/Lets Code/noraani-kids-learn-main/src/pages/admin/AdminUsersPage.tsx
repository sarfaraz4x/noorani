import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Crown, GraduationCap, RefreshCw, Search, ShieldAlert, UserRound, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";

type UserRole = "student" | "teacher" | "super_admin";
type UserRow = { id: string; full_name: string; email: string | null; role: UserRole; avatar_url: string | null; streak_count: number; total_minutes_learned: number; created_at: string };
type SubscriptionRow = { id: string; user_id: string; status: string; plan: string; expires_at: string; amount: number; currency: string };
type PendingAction = { user: UserRow; kind: "premium" | "free" | "teacher" };

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [message, setMessage] = useState("");

  const usersQuery = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const profiles = await supabase.from("profiles").select("id,full_name,email,role,avatar_url,streak_count,total_minutes_learned,created_at").order("created_at", { ascending: false });
      if (profiles.error) throw profiles.error;
      const users = profiles.data as UserRow[];
      const subscriptions = users.length
        ? await supabase.from("subscriptions").select("id,user_id,status,plan,expires_at,amount,currency").in("user_id", users.map((user) => user.id)).eq("status", "active").gte("expires_at", new Date().toISOString())
        : { data: [], error: null };
      return { users, subscriptions: (subscriptions.data ?? []) as SubscriptionRow[], subscriptionError: subscriptions.error?.message ?? null };
    },
  });

  const planByUser = useMemo(() => new Map(usersQuery.data?.subscriptions.map((subscription) => [subscription.user_id, subscription])), [usersQuery.data?.subscriptions]);
  const filtered = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    return (usersQuery.data?.users ?? []).filter((user) => {
      const matchesSearch = !normalized || user.full_name?.toLowerCase().includes(normalized) || user.email?.toLowerCase().includes(normalized);
      return matchesSearch && (roleFilter === "all" || user.role === roleFilter);
    });
  }, [roleFilter, search, usersQuery.data?.users]);

  const action = useMutation({
    mutationFn: async ({ user, kind }: PendingAction) => {
      if (kind === "teacher") {
        if (!user.email) throw new Error("This profile has no email address.");
        const { error } = await supabase.rpc("admin_set_teacher", { p_email: user.email, p_is_teacher: true });
        if (error) throw error;
        return "Teacher access granted.";
      }
      if (kind === "premium") {
        const { error } = await supabase.from("subscriptions").insert({ user_id: user.id, status: "active", plan: "lifetime", amount: 199, currency: "INR", razorpay_payment_id: "manual_admin_web", starts_at: new Date().toISOString(), expires_at: "9999-12-31T23:59:59.999Z" });
        if (error) throw error;
        return "Lifetime access activated.";
      }
      const { error } = await supabase.from("subscriptions").update({ status: "cancelled", updated_at: new Date().toISOString() }).eq("user_id", user.id).eq("status", "active");
      if (error) throw error;
      return "Premium access cancelled.";
    },
    onSuccess: (result) => { setMessage(result); setPending(null); queryClient.invalidateQueries({ queryKey: ["admin-users"] }); queryClient.invalidateQueries({ queryKey: ["admin-stats"] }); },
    onError: (error) => { setMessage(error.message); setPending(null); },
  });

  const roleCounts = { all: usersQuery.data?.users.length ?? 0, student: usersQuery.data?.users.filter((user) => user.role === "student").length ?? 0, teacher: usersQuery.data?.users.filter((user) => user.role === "teacher").length ?? 0, super_admin: usersQuery.data?.users.filter((user) => user.role === "super_admin").length ?? 0 };

  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="font-bold uppercase tracking-widest text-primary">User management</p><h1 className="text-3xl font-black">All registered users</h1><p className="mt-2 text-muted-foreground">Profiles and access changes are read from and written to the shared Supabase backend.</p></div><Button variant="outline" onClick={() => usersQuery.refetch()} disabled={usersQuery.isFetching}><RefreshCw className={`mr-2 h-4 w-4 ${usersQuery.isFetching ? "animate-spin" : ""}`} />Refresh</Button></div>
    {message && <div className="rounded-xl border bg-white p-4 text-sm" role="status">{message}</div>}
    {usersQuery.data?.subscriptionError && <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><ShieldAlert className="h-5 w-5 shrink-0" /><div><strong>Subscription administration requires a deployed admin policy/RPC.</strong><p className="mt-1">User profiles remain available, but subscription status may show as Free until the backend authorizes super-admin access. No device-local fallback is used.</p></div></div>}
    {usersQuery.error && <p className="rounded-xl bg-destructive/10 p-4 text-destructive">{usersQuery.error.message}</p>}

    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[
      { key: "all", label: "All profiles", Icon: Users },
      { key: "student", label: "Students", Icon: UserRound },
      { key: "teacher", label: "Teachers", Icon: GraduationCap },
      { key: "super_admin", label: "Administrators", Icon: Crown },
    ].map(({ key, label, Icon }) => <button key={key} onClick={() => setRoleFilter(key)} className={`rounded-2xl border bg-white p-4 text-left transition hover:shadow-md ${roleFilter === key ? "border-primary ring-2 ring-primary/15" : ""}`}><Icon className="h-5 w-5 text-primary" /><p className="mt-3 text-2xl font-black">{roleCounts[key as keyof typeof roleCounts]}</p><p className="text-sm text-muted-foreground">{label}</p></button>)}</section>

    <Card><CardContent className="p-4"><div className="grid gap-3 md:grid-cols-[1fr_200px]"><label className="relative"><Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" /><Input className="pl-10" placeholder="Search name or email" value={search} onChange={(event) => setSearch(event.target.value)} /></label><select className="h-10 rounded-md border bg-background px-3 text-sm" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}><option value="all">All roles</option><option value="student">Students</option><option value="teacher">Teachers</option><option value="super_admin">Administrators</option></select></div></CardContent></Card>

    <Card className="overflow-hidden"><div className="overflow-x-auto"><Table><TableHeader><TableRow><TableHead>User</TableHead><TableHead>Role</TableHead><TableHead>Learning</TableHead><TableHead>Plan</TableHead><TableHead>Joined</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader><TableBody>{filtered.map((user) => { const subscription = planByUser.get(user.id); return <TableRow key={user.id}><TableCell><div className="flex items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/10 font-black text-primary">{user.full_name?.slice(0, 1).toUpperCase() || "U"}</span><div><p className="font-bold">{user.full_name || "Unknown user"}</p><p className="text-xs text-muted-foreground">{user.email || user.id}</p></div></div></TableCell><TableCell><Badge variant={user.role === "super_admin" ? "destructive" : user.role === "teacher" ? "default" : "secondary"} className="capitalize">{user.role.replace("_", " ")}</Badge></TableCell><TableCell><p className="font-semibold">🔥 {user.streak_count || 0} day streak</p><p className="text-xs text-muted-foreground">{Math.round((user.total_minutes_learned || 0) / 60)} hours learned</p></TableCell><TableCell>{subscription ? <div><Badge className="bg-amber-500 hover:bg-amber-500">{subscription.plan === "lifetime" ? "Lifetime" : "Monthly"}</Badge>{subscription.plan === "lifetime" ? <p className="mt-1 text-xs text-muted-foreground">₹{subscription.amount} one-time</p> : <p className="mt-1 text-xs text-muted-foreground">Until {new Date(subscription.expires_at).toLocaleDateString()}</p>}</div> : <Badge variant="outline">Free</Badge>}</TableCell><TableCell className="whitespace-nowrap text-sm">{new Date(user.created_at).toLocaleDateString()}</TableCell><TableCell><div className="flex justify-end gap-2">{user.role === "student" && user.email && <Button size="sm" variant="outline" onClick={() => setPending({ user, kind: "teacher" })}><GraduationCap className="mr-1.5 h-4 w-4" />Make teacher</Button>}{user.role !== "super_admin" && <Button size="sm" variant={subscription ? "destructive" : "default"} onClick={() => setPending({ user, kind: subscription ? "free" : "premium" })}>{subscription ? "Set free" : "Give lifetime"}</Button>}</div></TableCell></TableRow>; })}{!usersQuery.isLoading && !filtered.length && <TableRow><TableCell colSpan={6} className="h-32 text-center text-muted-foreground">No matching users.</TableCell></TableRow>}</TableBody></Table></div></Card>

    <AlertDialog open={!!pending} onOpenChange={(open) => !open && setPending(null)}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{pending?.kind === "teacher" ? "Grant teacher access?" : pending?.kind === "premium" ? "Activate lifetime access?" : "Cancel premium access?"}</AlertDialogTitle><AlertDialogDescription>{pending?.kind === "teacher" ? `${pending.user.full_name} will receive the teacher role and see teacher tools on both web and mobile.` : pending?.kind === "premium" ? `${pending?.user.full_name} will receive lifetime access at the ₹199 plan value. This is a manual admin grant, not a Razorpay payment.` : `${pending?.user.full_name} will return to free access.`}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => pending && action.mutate(pending)} disabled={action.isPending}>Confirm change</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </div>;
}
