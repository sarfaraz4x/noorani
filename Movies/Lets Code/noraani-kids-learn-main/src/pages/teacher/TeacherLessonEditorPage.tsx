import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, FileText, Film, Headphones, Image, Link2, Music, Plus, Trash2, Upload, Video, X } from "lucide-react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { uploadCourseFile } from "@/lib/courseUploads";
import { LessonResource, liveDuration, loadTeacherCourse, loadTeacherLiveClasses } from "@/lib/teacherData";
import { LessonAudioPlayer } from "@/components/app/LessonAudioPlayer";

type ResourceType = LessonResource["type"];
const empty = { title: "", description: "", videoUrl: "", audioUrl: "", audioFileName: "", duration: "", free: false, resources: [] as LessonResource[], sourceId: null as string | null, roomId: null as string | null, folderId: "" };
const resourceIcon = (type: ResourceType) => type === "pdf" ? FileText : type === "image" ? Image : type === "audio" ? Music : type === "video" ? Video : Link2;

export default function TeacherLessonEditorPage() {
  const { courseId = "", lessonId } = useParams();
  const [params] = useSearchParams();
  const isEdit = !!lessonId;
  const { profile } = useAuth(); const navigate = useNavigate(); const queryClient = useQueryClient();
  const [form, setForm] = useState(empty); const [selected, setSelected] = useState<string[]>([]);
  const [resource, setResource] = useState({ name: "", url: "", type: "pdf" as ResourceType }); const [message, setMessage] = useState("");
  const [videoProgress, setVideoProgress] = useState<number | null>(null); const [audioProgress, setAudioProgress] = useState<number | null>(null); const [resourceProgress, setResourceProgress] = useState<number | null>(null);
  const videoController = useRef<AbortController | null>(null); const audioController = useRef<AbortController | null>(null); const resourceController = useRef<AbortController | null>(null);
  const course = useQuery({ queryKey: ["teacher-course", courseId], enabled: !!profile?.id && !!courseId, queryFn: () => loadTeacherCourse(courseId, profile!.id) });
  const recordings = useQuery({ queryKey: ["teacher-recordings", profile?.id], enabled: !!profile?.id, queryFn: async () => (await loadTeacherLiveClasses(profile!.id)).filter((item) => item.status === "ended" && /^https?:\/\//i.test(item.recording_url || "")) });
  useEffect(() => () => { videoController.current?.abort(); audioController.current?.abort(); resourceController.current?.abort(); }, []);
  useEffect(() => {
    if (!course.data) return;
    const lesson = course.data.lessons?.find((item) => item.id === lessonId);
    if (lesson) {
      const legacyAudio = !lesson.audio_url ? (lesson.resources || []).find((item) => item.type === "audio") : undefined;
      setForm({ title: lesson.title, description: lesson.description || "", videoUrl: lesson.video_url || "", audioUrl: lesson.audio_url || legacyAudio?.url || "", audioFileName: lesson.audio_file_name || legacyAudio?.name || "", duration: String(lesson.duration_minutes || ""), free: lesson.is_free_preview, resources: (lesson.resources || []).filter((item) => item !== legacyAudio), sourceId: lesson.source_live_class_id, roomId: lesson.hms_room_id, folderId: lesson.folder_id || "" }); setSelected(lesson.source_live_class_id ? [lesson.source_live_class_id] : []);
    }
    else if (!isEdit) setForm((value) => ({ ...value, folderId: params.get("folderId") || "" }));
  }, [course.data, isEdit, lessonId, params]);
  const chosen = useMemo(() => recordings.data?.filter((item) => selected.includes(item.id)) ?? [], [recordings.data, selected]);
  const chooseRecording = (id: string) => {
    const item = recordings.data?.find((recording) => recording.id === id); if (!item) return;
    if (!isEdit) { setSelected((ids) => ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id]); return; }
    setSelected([id]); setForm({ ...form, title: form.title || item.title, description: form.description || item.description || "", videoUrl: item.recording_url || "", duration: String(liveDuration(item) || ""), sourceId: item.id, roomId: item.hms_room_id });
  };
  const save = useMutation({ mutationFn: async () => {
    if (!isEdit && chosen.length) {
      const start = (course.data?.lessons?.length || 0) + 1;
      const rows = chosen.map((item, index) => ({ course_id: courseId, title: item.title, description: item.description || null, video_url: item.recording_url, duration_minutes: liveDuration(item), sort_order: start + index, is_free_preview: form.free, resources: [], hms_room_id: item.hms_room_id, source_live_class_id: item.id, folder_id: form.folderId || null }));
      const { error } = await supabase.from("lessons").insert(rows); if (error) throw error; return;
    }
    if (!form.title.trim()) throw new Error("Lesson title is required.");
    const videoUrl = form.videoUrl.trim(); const audioUrl = form.audioUrl.trim();
    if (!videoUrl && !audioUrl) throw new Error("Upload a video or an audio lesson.");
    if (videoUrl && !/^https?:\/\//i.test(videoUrl)) throw new Error("Enter a valid HTTP(S) video URL.");
    if (audioUrl && !/^https?:\/\//i.test(audioUrl)) throw new Error("Enter a valid HTTP(S) audio URL.");
    const payload = { title: form.title.trim(), description: form.description.trim() || null, video_url: videoUrl || null, audio_url: audioUrl || null, audio_file_name: form.audioFileName.trim() || null, duration_minutes: Math.max(0, Number(form.duration) || 0), is_free_preview: form.free, resources: form.resources, hms_room_id: form.roomId, source_live_class_id: form.sourceId, folder_id: form.folderId || null };
    if (isEdit) { const { error } = await supabase.from("lessons").update(payload).eq("id", lessonId!).eq("course_id", courseId); if (error) throw error; }
    else { const { error } = await supabase.from("lessons").insert({ ...payload, course_id: courseId, sort_order: (course.data?.lessons?.length || 0) + 1 }); if (error) throw error; }
  }, onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["teacher-course", courseId] }); queryClient.invalidateQueries({ queryKey: ["teacher-courses"] }); navigate(`/teacher/courses/${courseId}`); }, onError: (error: Error) => setMessage(error.message) });
  const remove = useMutation({ mutationFn: async () => { const { error } = await supabase.from("lessons").delete().eq("id", lessonId!).eq("course_id", courseId); if (error) throw error; }, onSuccess: () => navigate(`/teacher/courses/${courseId}`), onError: (error: Error) => setMessage(error.message) });
  const uploadVideo = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; event.target.value = ""; if (!file || videoProgress !== null) return;
    if (!/^(video\/mp4|video\/webm|video\/quicktime)$/.test(file.type)) { setMessage("Choose an MP4, WebM, or MOV video."); return; }
    const controller = new AbortController(); videoController.current = controller; setVideoProgress(0); setMessage("");
    try { const videoUrl = await uploadCourseFile({ courseId, kind: "video", file, signal: controller.signal, onProgress: setVideoProgress }); setForm((value) => ({ ...value, videoUrl, sourceId: null, roomId: null, title: value.title || file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ") })); detectMediaDuration(videoUrl, "video"); }
    catch (error: unknown) { if (!(error instanceof Error && error.name === "AbortError")) setMessage(error instanceof Error ? error.message : "Video upload failed."); }
    finally { if (videoController.current === controller) { videoController.current = null; setVideoProgress(null); } }
  };
  const detectMediaDuration = (url: string, kind: "video" | "audio") => {
    if (!/^https?:\/\//i.test(url)) return;
    const media = document.createElement(kind);
    const timeout = window.setTimeout(() => { media.src = ""; }, 8000);
    media.preload = "metadata";
    media.onloadedmetadata = () => { window.clearTimeout(timeout); if (Number.isFinite(media.duration)) setForm((value) => ({ ...value, duration: String(Math.max(1, Math.ceil(media.duration / 60))) })); };
    media.onerror = () => window.clearTimeout(timeout);
    media.src = url;
  };
  const uploadAudio = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; event.target.value = ""; if (!file || audioProgress !== null) return;
    if (!/^(audio\/mpeg|audio\/mp4|audio\/wav|audio\/ogg|audio\/aac|audio\/x-m4a)$/.test(file.type)) { setMessage("Choose an MP3, M4A, WAV, AAC, or OGG audio file."); return; }
    const controller = new AbortController(); audioController.current = controller; setAudioProgress(0); setMessage("");
    try { const audioUrl = await uploadCourseFile({ courseId, kind: "audio", file, signal: controller.signal, onProgress: setAudioProgress }); setForm((value) => ({ ...value, audioUrl, audioFileName: file.name, title: value.title || file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ") })); detectMediaDuration(audioUrl, "audio"); }
    catch (error: unknown) { if (!(error instanceof Error && error.name === "AbortError")) setMessage(error instanceof Error ? error.message : "Audio upload failed."); }
    finally { if (audioController.current === controller) { audioController.current = null; setAudioProgress(null); } }
  };
  const uploadResource = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; event.target.value = ""; if (!file || resourceProgress !== null) return;
    const type: ResourceType = file.type === "application/pdf" ? "pdf" : file.type.startsWith("image/") ? "image" : "link";
    if (type === "link") { setMessage("Choose a PDF, JPG, PNG, or WebP resource. Use Audio lesson above for audio."); return; }
    const controller = new AbortController(); resourceController.current = controller; setResourceProgress(0); setMessage("");
    try { const url = await uploadCourseFile({ courseId, kind: "resource", file, signal: controller.signal, onProgress: setResourceProgress }); setForm((value) => ({ ...value, resources: [...value.resources, { name: file.name, url, type }] })); }
    catch (error: unknown) { if (!(error instanceof Error && error.name === "AbortError")) setMessage(error instanceof Error ? error.message : "Resource upload failed."); }
    finally { if (resourceController.current === controller) { resourceController.current = null; setResourceProgress(null); } }
  };
  const addResource = () => { if (!resource.name.trim() || !/^https?:\/\//i.test(resource.url)) { setMessage("Enter a resource name and valid URL."); return; } setForm({ ...form, resources: [...form.resources, { ...resource, name: resource.name.trim(), url: resource.url.trim() }] }); setResource({ name: "", url: "", type: "pdf" }); };

  if (course.isLoading) return <p>Loading lesson studio…</p>;
  if (course.error || !course.data) return <p className="rounded-xl bg-destructive/10 p-4 text-destructive">{course.error?.message || "Course not found."}</p>;
  return <div className="space-y-6"><Button asChild variant="ghost"><Link to={`/teacher/courses/${courseId}`}><ArrowLeft className="mr-2 h-4 w-4" />Back to course</Link></Button><div><p className="font-bold uppercase tracking-widest text-primary">Lesson studio</p><h1 className="text-3xl font-black">{isEdit ? "Edit lesson" : "Add lesson"}</h1><p className="mt-2 text-muted-foreground">Use recordings, upload video or audio to R2, or paste a hosted media URL.</p></div>{message && <p className="rounded-xl bg-destructive/10 p-4 text-destructive">{message}</p>}
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]"><div className="space-y-6">
      <Card><CardContent className="grid gap-4 p-6">
        <div><Label>Lesson title *</Label><Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Introduction to Tajweed" /></div>
        <div><Label>Description</Label><Textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></div>
        <div><Label>Module</Label><select className="mt-2 h-10 w-full rounded-md border bg-background px-3" value={form.folderId} onChange={(event) => setForm({ ...form, folderId: event.target.value })}><option value="">Unfiled lessons</option>{(course.data.folders || []).map((folder) => <option value={folder.id} key={folder.id}>{folder.sort_order}. {folder.title}</option>)}</select></div>
        <div className="border-t pt-5"><h2 className="flex items-center gap-2 text-lg font-black"><Film className="h-5 w-5 text-primary" />Video lesson</h2><p className="text-sm text-muted-foreground">Upload a video or use a hosted URL.</p></div>
        <div><Label>Hosted video URL</Label><Input type="url" value={form.videoUrl} onBlur={() => detectMediaDuration(form.videoUrl, "video")} onChange={(event) => { setSelected([]); setForm({ ...form, videoUrl: event.target.value, sourceId: null, roomId: null }); }} placeholder="https://…" /></div>
        <div className="flex flex-wrap items-center gap-3"><label className="inline-flex"><input className="sr-only" type="file" accept="video/mp4,video/webm,video/quicktime" onChange={uploadVideo} disabled={videoProgress !== null} /><Button type="button" asChild variant="outline"><span><Upload className="mr-2 h-4 w-4" />Upload MP4, WebM or MOV</span></Button></label>{videoProgress !== null && <UploadProgress value={videoProgress} label="Video" onCancel={() => videoController.current?.abort()} />}</div>
        <div className="border-t pt-5"><h2 className="flex items-center gap-2 text-lg font-black"><Headphones className="h-5 w-5 text-primary" />Audio lesson</h2><p className="text-sm text-muted-foreground">Students listen inside the website or app—no new tab or download step.</p></div>
        {form.audioUrl && audioProgress === null ? <div className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-4"><div className="min-w-0"><p className="text-xs font-black uppercase tracking-wider text-emerald-700">Audio ready</p><p className="truncate font-bold">{form.audioFileName || form.audioUrl}</p></div><div className="flex gap-2"><label><input className="sr-only" type="file" accept="audio/mpeg,audio/mp4,audio/wav,audio/ogg,audio/aac,audio/x-m4a" onChange={uploadAudio} /><Button type="button" size="sm" variant="outline" asChild><span>Replace</span></Button></label><Button type="button" size="icon" variant="ghost" className="text-destructive" onClick={() => setForm({ ...form, audioUrl: "", audioFileName: "" })} aria-label="Remove audio lesson"><Trash2 className="h-4 w-4" /></Button></div></div><LessonAudioPlayer url={form.audioUrl} title={form.title || "Lesson audio"} fileName={form.audioFileName} /></div> : <div className="flex flex-wrap items-center gap-3"><label className="inline-flex"><input className="sr-only" type="file" accept="audio/mpeg,audio/mp4,audio/wav,audio/ogg,audio/aac,audio/x-m4a" onChange={uploadAudio} disabled={audioProgress !== null} /><Button type="button" asChild variant="outline"><span><Headphones className="mr-2 h-4 w-4" />Upload MP3, M4A, WAV, AAC or OGG</span></Button></label>{audioProgress !== null && <UploadProgress value={audioProgress} label="Audio" onCancel={() => audioController.current?.abort()} />}</div>}
        <div><Label>Hosted audio URL</Label><Input type="url" value={form.audioUrl} onBlur={() => detectMediaDuration(form.audioUrl, "audio")} onChange={(event) => setForm({ ...form, audioUrl: event.target.value, audioFileName: event.target.value ? form.audioFileName : "" })} placeholder="https://…/lesson.mp3" /></div>
        <div><Label>Duration (minutes)</Label><Input type="number" min="0" value={form.duration} onChange={(event) => setForm({ ...form, duration: event.target.value })} /></div>
        <div className="flex items-center justify-between rounded-xl border p-4"><div><p className="font-bold">Free preview</p><p className="text-sm text-muted-foreground">Allow playback without purchasing the course.</p></div><Switch checked={form.free} onCheckedChange={(free) => setForm({ ...form, free })} /></div>
      </CardContent></Card>
      <Card><CardContent className="p-6"><h2 className="text-xl font-black">Lesson resources</h2><p className="mb-4 text-sm text-muted-foreground">Attach PDFs, worksheets, images, videos, or links. Use Audio lesson above for audio.</p><div className="space-y-2">{form.resources.map((item, index) => { const Icon = resourceIcon(item.type); return <div key={`${item.url}-${index}`} className="flex items-center gap-3 rounded-xl bg-slate-50 p-3"><Icon className="h-5 w-5 text-primary" /><div className="min-w-0 flex-1"><p className="font-bold">{item.name}</p><a className="block truncate text-xs text-primary" href={item.url} target="_blank" rel="noreferrer">{item.url}</a></div><Button size="icon" variant="ghost" onClick={() => setForm({ ...form, resources: form.resources.filter((_, position) => position !== index) })}><Trash2 className="h-4 w-4" /></Button></div>; })}</div><div className="mt-4 flex flex-wrap items-center gap-3"><label className="inline-flex"><input className="sr-only" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={uploadResource} disabled={resourceProgress !== null} /><Button type="button" asChild variant="outline"><span><Upload className="mr-2 h-4 w-4" />Upload resource</span></Button></label>{resourceProgress !== null && <UploadProgress value={resourceProgress} label="Resource" onCancel={() => resourceController.current?.abort()} />}</div><div className="mt-5 grid gap-3 sm:grid-cols-[130px_1fr_1fr_auto]"><select className="h-10 rounded-md border px-3" value={resource.type} onChange={(event) => setResource({ ...resource, type: event.target.value as ResourceType })}>{["pdf", "image", "video", "link"].map((type) => <option key={type}>{type}</option>)}</select><Input placeholder="External resource name" value={resource.name} onChange={(event) => setResource({ ...resource, name: event.target.value })} /><Input placeholder="https://…" value={resource.url} onChange={(event) => setResource({ ...resource, url: event.target.value })} /><Button type="button" onClick={addResource}><Plus className="h-4 w-4" /></Button></div></CardContent></Card></div>
      <aside><Card className="sticky top-24"><CardContent className="p-5"><h2 className="flex items-center gap-2 text-lg font-black"><Film className="text-primary" />Completed recordings</h2><p className="mt-1 text-sm text-muted-foreground">{isEdit ? "Select one recording for this lesson." : "Select multiple completed recordings. Each selection becomes its own lesson in the chosen module."}</p><div className="mt-4 max-h-[440px] space-y-2 overflow-y-auto">{recordings.data?.map((item) => { const active = selected.includes(item.id); return <button type="button" key={item.id} onClick={() => chooseRecording(item.id)} className={`w-full rounded-xl border p-3 text-left ${active ? "border-primary bg-primary/5 ring-2 ring-primary/10" : "hover:bg-slate-50"}`}><div className="flex items-start gap-3"><span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${active ? "bg-primary text-white" : "bg-slate-100 text-primary"}`}>{active ? <Check className="h-4 w-4" /> : <Film className="h-4 w-4" />}</span><div className="min-w-0"><p className="truncate font-bold">{item.title}</p><p className="text-xs text-muted-foreground">{item.ended_at ? new Date(item.ended_at).toLocaleDateString() : "Ended"} · {liveDuration(item)} min</p></div></div></button>; })}{!recordings.isLoading && !recordings.data?.length && <p className="rounded-xl bg-slate-50 p-4 text-sm text-muted-foreground">No playable recordings yet.</p>}</div>{chosen.length > 0 && <p className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">{chosen.length} recording{chosen.length === 1 ? "" : "s"} selected for {form.folderId ? "this module" : "Unfiled lessons"}.</p>}</CardContent></Card></aside></div>
    <div className="flex flex-wrap justify-between gap-3"><div>{isEdit && <Button variant="destructive" onClick={() => confirm("Delete this lesson permanently?") && remove.mutate()}><Trash2 className="mr-2 h-4 w-4" />Delete lesson</Button>}</div><div className="flex gap-2"><Button asChild variant="outline"><Link to={`/teacher/courses/${courseId}`}>Cancel</Link></Button><Button onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? "Saving…" : !isEdit && chosen.length ? `Add ${chosen.length} recorded lesson${chosen.length === 1 ? "" : "s"}` : "Save lesson"}</Button></div></div>
  </div>;
}

function UploadProgress({ value, label, onCancel }: { value: number; label: string; onCancel: () => void }) { return <div className="flex min-w-52 flex-1 items-center gap-2 rounded-lg border bg-slate-50 p-2 text-xs"><div className="h-2 flex-1 overflow-hidden rounded bg-slate-200"><div className="h-full bg-primary transition-all" style={{ width: `${Math.round(value * 100)}%` }} /></div><span>{label} {Math.round(value * 100)}%</span><Button type="button" size="sm" variant="ghost" onClick={onCancel}><X className="mr-1 h-3.5 w-3.5" />Cancel</Button></div>; }
