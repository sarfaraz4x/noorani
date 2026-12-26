import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock3, Film, Link2, Play, RefreshCw, Search, VideoOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { AdminLiveClass, loadAdminLiveClasses } from "@/lib/adminLiveClasses";
import { PlayerVideo, VideoPlayerDialog } from "@/components/app/VideoPlayerDialog";

type RecordingFilter = "all" | "available" | "missing";

function classDuration(item: AdminLiveClass) {
  if (!item.started_at || !item.ended_at) return 0;
  return Math.max(0, Math.round((new Date(item.ended_at).getTime() - new Date(item.started_at).getTime()) / 60000));
}

function formatDuration(minutes: number) {
  if (!minutes) return "Not recorded";
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return hours ? `${hours}h ${remainder}m` : `${remainder} min`;
}

export default function AdminRecordingsPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<RecordingFilter>("all");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<AdminLiveClass | null>(null);
  const [recordingUrl, setRecordingUrl] = useState("");
  const [message, setMessage] = useState("");
  const [playing, setPlaying] = useState<PlayerVideo | null>(null);

  const recordings = useQuery({
    queryKey: ["admin-recordings"],
    queryFn: async () => (await loadAdminLiveClasses()).filter((item) => item.status === "ended"),
  });

  useEffect(() => {
    const channel = supabase.channel("admin-recordings-library").on("postgres_changes", { event: "*", schema: "public", table: "live_classes" }, () => {
      queryClient.invalidateQueries({ queryKey: ["admin-recordings"] });
    }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [queryClient]);

  const saveRecording = useMutation({
    mutationFn: async () => {
      if (!editing) return;
      const { error } = await supabase.from("live_classes").update({ recording_url: recordingUrl.trim() || null }).eq("id", editing.id);
      if (error) throw error;
    },
    onSuccess: () => {
      setMessage(recordingUrl.trim() ? "Recording link saved." : "Recording link removed.");
      setEditing(null);
      setRecordingUrl("");
      queryClient.invalidateQueries({ queryKey: ["admin-recordings"] });
      queryClient.invalidateQueries({ queryKey: ["admin-live-classes"] });
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
    },
    onError: (error) => setMessage(`${error.message} Confirm that the backend grants super_admin permission to update live classes.`),
  });

  const available = recordings.data?.filter((item) => !!item.recording_url).length ?? 0;
  const missing = (recordings.data?.length ?? 0) - available;
  const totalMinutes = recordings.data?.reduce((sum, item) => sum + classDuration(item), 0) ?? 0;
  const filtered = useMemo(() => {
    const value = search.trim().toLowerCase();
    return (recordings.data ?? []).filter((item) => {
      const matchesFilter = filter === "all" || (filter === "available" ? !!item.recording_url : !item.recording_url);
      const matchesSearch = !value || item.title.toLowerCase().includes(value) || item.teacher_name?.toLowerCase().includes(value);
      return matchesFilter && matchesSearch;
    });
  }, [filter, recordings.data, search]);

  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="font-bold uppercase tracking-widest text-primary">Media library</p><h1 className="text-3xl font-black">Class recordings</h1><p className="mt-2 text-muted-foreground">Audit completed sessions and manage the recording links shared with the mobile app.</p></div>
      <Button variant="outline" onClick={() => recordings.refetch()} disabled={recordings.isFetching}><RefreshCw className={`mr-2 h-4 w-4 ${recordings.isFetching ? "animate-spin" : ""}`} />Refresh</Button>
    </div>

    {message && <p className="rounded-xl border bg-white p-4 text-sm" role="status">{message}</p>}
    {recordings.error && <p className="rounded-xl bg-destructive/10 p-4 text-destructive">{recordings.error.message}</p>}

    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Metric icon={Film} value={recordings.data?.length ?? 0} label="Completed classes" tone="text-violet-600" />
      <Metric icon={Link2} value={available} label="Recordings available" tone="text-emerald-600" />
      <Metric icon={VideoOff} value={missing} label="Links still missing" tone="text-amber-600" />
      <Metric icon={Clock3} value={formatDuration(totalMinutes)} label="Recorded class time" tone="text-blue-600" />
    </section>

    <Card><CardContent className="grid gap-3 p-4 md:grid-cols-[1fr_190px]"><label className="relative"><Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" /><Input className="pl-10" placeholder="Search class or teacher" value={search} onChange={(event) => setSearch(event.target.value)} /></label><select className="h-10 rounded-md border bg-background px-3 text-sm" value={filter} onChange={(event) => setFilter(event.target.value as RecordingFilter)}><option value="all">All completed</option><option value="available">Recording available</option><option value="missing">Recording missing</option></select></CardContent></Card>

    <section className="grid gap-4 lg:grid-cols-2">{filtered.map((item) => {
      const course = Array.isArray(item.course) ? item.course[0] : item.course;
      return <Card key={item.id} className="overflow-hidden"><CardContent className="p-5"><div className="flex items-start justify-between gap-4"><div className="min-w-0"><h2 className="truncate text-lg font-black">{item.title}</h2><p className="mt-1 text-sm text-muted-foreground">{item.teacher_name || "Unknown teacher"}{course?.title ? ` · ${course.title}` : ""}</p></div><Badge className={item.recording_url ? "bg-emerald-600 hover:bg-emerald-600" : "bg-amber-500 hover:bg-amber-500"}>{item.recording_url ? "Available" : "Missing link"}</Badge></div><div className="mt-5 grid grid-cols-2 gap-3 text-sm"><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-muted-foreground">Class ended</p><p className="mt-1 font-semibold">{item.ended_at ? new Date(item.ended_at).toLocaleString() : "Date unavailable"}</p></div><div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-muted-foreground">Duration</p><p className="mt-1 font-semibold">{formatDuration(classDuration(item))}</p></div></div><div className="mt-5 flex flex-wrap gap-2">{item.recording_url && <Button size="sm" onClick={() => setPlaying({ url: item.recording_url!, title: item.title, subtitle: course?.title || item.teacher_name || "Class recording", description: item.description, durationMinutes: classDuration(item) })}><Play className="mr-1.5 h-4 w-4 fill-current" />Play recording</Button>}<Button size="sm" variant="outline" onClick={() => { setEditing(item); setRecordingUrl(item.recording_url || ""); }}><Link2 className="mr-1.5 h-4 w-4" />{item.recording_url ? "Edit link" : "Add link"}</Button></div></CardContent></Card>;
    })}</section>

    {!recordings.isLoading && !filtered.length && <div className="rounded-3xl border border-dashed bg-white p-12 text-center"><VideoOff className="mx-auto h-10 w-10 text-slate-300" /><h3 className="mt-3 font-black">No matching recordings</h3><p className="text-muted-foreground">Completed classes will appear here automatically.</p></div>}

    <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}><DialogContent><DialogHeader><DialogTitle>Manage recording link</DialogTitle><DialogDescription>Set the HTTPS URL for “{editing?.title}”. Leave it empty to remove the current link.</DialogDescription></DialogHeader><div><Label htmlFor="library-recording-url">Recording URL</Label><Input id="library-recording-url" type="url" placeholder="https://…" value={recordingUrl} onChange={(event) => setRecordingUrl(event.target.value)} /></div><DialogFooter><Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={() => saveRecording.mutate()} disabled={saveRecording.isPending || (!!recordingUrl && !/^https?:\/\//i.test(recordingUrl))}>Save recording</Button></DialogFooter></DialogContent></Dialog>
    <VideoPlayerDialog video={playing} onOpenChange={(open) => !open && setPlaying(null)} />
  </div>;
}

function Metric({ icon: Icon, value, label, tone }: { icon: typeof Film; value: string | number; label: string; tone: string }) {
  return <Card><CardContent className="p-5"><Icon className={`h-6 w-6 ${tone}`} /><p className="mt-3 text-3xl font-black">{value}</p><p className="text-sm text-muted-foreground">{label}</p></CardContent></Card>;
}
