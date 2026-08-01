import { ChangeEvent, useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, Check, ChevronDown, ChevronUp, Clock3, Edit3, Eye, EyeOff, Film, FolderPlus, ImageUp, Link2, Pencil, Play, Plus, Trash2, Upload, Users, X } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PlayerVideo, VideoPlayerDialog } from "@/components/app/VideoPlayerDialog";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { uploadCourseFile } from "@/lib/courseUploads";
import { Difficulty, loadTeacherCourse, TeacherCourseFolder, TeacherLesson } from "@/lib/teacherData";

type CourseForm = { title: string; description: string; category: string; difficulty: Difficulty; thumbnail: string; price: string };
const emptyFolder = { title: "", description: "", sortOrder: "" };

export default function TeacherCourseEditorPage() {
  const { courseId = "" } = useParams();
  const { profile } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<CourseForm>({ title: "", description: "", category: "general", difficulty: "beginner", thumbnail: "", price: "0" });
  const [folderForm, setFolderForm] = useState(emptyFolder);
  const [editingFolder, setEditingFolder] = useState<TeacherCourseFolder | null>(null);
  const [folderEditorOpen, setFolderEditorOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [deleting, setDeleting] = useState<"course" | "folder" | string | null>(null);
  const [playing, setPlaying] = useState<PlayerVideo | null>(null);
  const [thumbnailProgress, setThumbnailProgress] = useState<number | null>(null);
  const thumbnailController = useRef<AbortController | null>(null);

  const course = useQuery({ queryKey: ["teacher-course", courseId], enabled: !!profile?.id && !!courseId, queryFn: () => loadTeacherCourse(courseId, profile!.id) });
  useEffect(() => {
    if (!course.data) return;
    setForm({ title: course.data.title, description: course.data.description || "", category: course.data.category_slug || "general", difficulty: course.data.difficulty, thumbnail: course.data.thumbnail_url || "", price: String(course.data.price || 0) });
  }, [course.data]);
  useEffect(() => () => thumbnailController.current?.abort(), []);
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["teacher-course", courseId] });
    queryClient.invalidateQueries({ queryKey: ["teacher-courses"] });
  };

  const action = useMutation({
    mutationFn: async ({ kind, lesson, folder }: { kind: "saveCourse" | "publish" | "deleteCourse" | "deleteLesson" | "deleteFolder" | "saveFolder" | "moveLesson"; lesson?: TeacherLesson; folder?: TeacherCourseFolder }) => {
      if (kind === "saveCourse") {
        const { error } = await supabase.from("courses").update({ title: form.title.trim(), description: form.description.trim() || null, category_slug: form.category, difficulty: form.difficulty, thumbnail_url: form.thumbnail.trim() || null, price: Math.max(0, Math.round(Number(form.price) || 0)), is_free: Number(form.price) === 0, updated_at: new Date().toISOString() }).eq("id", courseId).eq("teacher_id", profile!.id);
        if (error) throw error;
      } else if (kind === "publish") {
        if (!course.data?.is_published && !course.data?.lessons?.length) throw new Error("Add at least one lesson before publishing.");
        const { error } = await supabase.from("courses").update({ is_published: !course.data?.is_published, updated_at: new Date().toISOString() }).eq("id", courseId).eq("teacher_id", profile!.id);
        if (error) throw error;
      } else if (kind === "deleteCourse") {
        const { error } = await supabase.from("courses").delete().eq("id", courseId).eq("teacher_id", profile!.id);
        if (error) throw error;
      } else if (kind === "deleteLesson") {
        const { error } = await supabase.from("lessons").delete().eq("id", lesson!.id).eq("course_id", courseId);
        if (error) throw error;
      } else if (kind === "deleteFolder") {
        const { error } = await supabase.from("course_folders").delete().eq("id", folder!.id).eq("course_id", courseId);
        if (error) throw error;
      } else if (kind === "saveFolder") {
        if (!folderForm.title.trim()) throw new Error("Module title is required.");
        const payload = { title: folderForm.title.trim(), description: folderForm.description.trim() || null, sort_order: Math.max(0, Number(folderForm.sortOrder) || (course.data?.folders?.length || 0) + 1), updated_at: new Date().toISOString() };
        const result = editingFolder
          ? await supabase.from("course_folders").update(payload).eq("id", editingFolder.id).eq("course_id", courseId)
          : await supabase.from("course_folders").insert({ ...payload, course_id: courseId });
        if (result.error) throw result.error;
      } else if (kind === "moveLesson") {
        const delta = (lesson as TeacherLesson & { delta?: number }).delta || 0;
        const siblings = (course.data?.lessons || []).filter((item) => (item.folder_id || null) === (lesson!.folder_id || null)).sort((a, b) => a.sort_order - b.sort_order);
        const index = siblings.findIndex((item) => item.id === lesson!.id);
        const target = index + delta;
        if (target < 0 || target >= siblings.length) return;
        [siblings[index], siblings[target]] = [siblings[target], siblings[index]];
        const results = await Promise.all(siblings.map((item, sortOrder) => supabase.from("lessons").update({ sort_order: sortOrder + 1 }).eq("id", item.id).eq("course_id", courseId)));
        const failed = results.find((result) => result.error);
        if (failed?.error) throw failed.error;
      }
    },
    onSuccess: (_, variables) => {
      setMessage(variables.kind === "saveFolder" ? "Module saved." : "Changes saved and synchronized.");
      setEditing(false); setEditingFolder(null); setFolderEditorOpen(false); setFolderForm(emptyFolder); setDeleting(null); refresh();
      if (variables.kind === "deleteCourse") navigate("/teacher/courses");
    },
    onError: (error: Error) => setMessage(error.message),
  });

  const uploadThumbnail = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; event.target.value = "";
    if (!file || thumbnailProgress !== null) return;
    if (!/image\/(jpeg|png|webp)/.test(file.type)) { setMessage("Choose a JPG, PNG, or WebP thumbnail."); return; }
    const controller = new AbortController(); thumbnailController.current = controller; setThumbnailProgress(0); setMessage("");
    try { const url = await uploadCourseFile({ courseId, kind: "thumbnail", file, signal: controller.signal, onProgress: setThumbnailProgress }); setForm((value) => ({ ...value, thumbnail: url })); setMessage("Thumbnail uploaded. Save course settings to publish it."); }
    catch (error: unknown) { if (!(error instanceof Error && error.name === "AbortError")) setMessage(error instanceof Error ? error.message : "Thumbnail upload failed."); }
    finally { if (thumbnailController.current === controller) { thumbnailController.current = null; setThumbnailProgress(null); } }
  };
  const openFolder = (folder?: TeacherCourseFolder) => { setEditingFolder(folder || null); setFolderEditorOpen(true); setFolderForm(folder ? { title: folder.title, description: folder.description || "", sortOrder: String(folder.sort_order) } : { ...emptyFolder, sortOrder: String((course.data?.folders?.length || 0) + 1) }); };
  const lessonsFor = (folderId: string | null) => {
    const knownFolders = new Set((course.data?.folders || []).map((folder) => folder.id));
    return (course.data?.lessons || []).filter((lesson) => folderId === null ? !lesson.folder_id || !knownFolders.has(lesson.folder_id) : lesson.folder_id === folderId).sort((a, b) => a.sort_order - b.sort_order);
  };

  if (course.isLoading) return <p>Loading course…</p>;
  if (course.error || !course.data) return <p className="rounded-xl bg-destructive/10 p-4 text-destructive">{course.error?.message || "Course not found."}</p>;
  const data = course.data;
  const LessonRow = ({ lesson, number, count }: { lesson: TeacherLesson; number: number; count: number }) => <Card key={lesson.id}><CardContent className="flex flex-wrap items-center gap-3 p-4"><span className="grid h-10 w-10 place-items-center rounded-full bg-primary/10 font-black text-primary">{number}</span><div className="min-w-0 flex-1"><Link to={`/teacher/courses/${courseId}/lessons/${lesson.id}`} className="font-black hover:text-primary">{lesson.title}</Link><p className="mt-1 text-xs text-muted-foreground">{lesson.duration_minutes || 0} min {lesson.video_url ? "· Video" : ""}{lesson.audio_url ? " · Audio" : ""}{lesson.resources?.length ? ` · ${lesson.resources.length} resource${lesson.resources.length === 1 ? "" : "s"}` : ""}{lesson.is_free_preview ? " · Free preview" : ""}</p></div><div className="flex gap-1"><Button size="icon" variant="ghost" disabled={number === 1} onClick={() => action.mutate({ kind: "moveLesson", lesson: { ...lesson, delta: -1 } as TeacherLesson })}><ChevronUp className="h-4 w-4" /></Button><Button size="icon" variant="ghost" disabled={number === count} onClick={() => action.mutate({ kind: "moveLesson", lesson: { ...lesson, delta: 1 } as TeacherLesson })}><ChevronDown className="h-4 w-4" /></Button>{lesson.video_url && <Button size="sm" variant="outline" onClick={() => setPlaying({ url: lesson.video_url!, title: lesson.title, subtitle: data.title, description: lesson.description, durationMinutes: lesson.duration_minutes })}><Play className="mr-1 h-4 w-4 fill-current" />Play</Button>}<Button asChild size="icon" variant="ghost"><Link to={`/teacher/courses/${courseId}/lessons/${lesson.id}`}><Edit3 className="h-4 w-4" /></Link></Button><Button size="icon" variant="ghost" className="text-destructive" onClick={() => setDeleting(lesson.id)}><Trash2 className="h-4 w-4" /></Button></div></CardContent></Card>;

  return <div className="space-y-6"><Button asChild variant="ghost"><Link to="/teacher/courses"><ArrowLeft className="mr-2 h-4 w-4" />Back to courses</Link></Button>{message && <p className="rounded-xl border bg-white p-4 text-sm">{message}</p>}
    <Card className="overflow-hidden"><CardContent className="p-0"><div className="grid lg:grid-cols-[280px_1fr]">{data.thumbnail_url ? <img src={data.thumbnail_url} alt="" className="h-full min-h-64 w-full object-cover" /> : <div className="grid min-h-64 place-items-center bg-slate-100"><BookOpen className="h-16 w-16 text-slate-300" /></div>}<div className="p-6">{editing ? <div className="grid gap-4"><div><Label>Title</Label><Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} /></div><div><Label>Description</Label><Textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></div><div className="grid gap-3 sm:grid-cols-3"><select className="h-10 rounded-md border px-3" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{["quran", "hadith", "arabic", "fiqh", "seerah", "general"].map((item) => <option key={item}>{item}</option>)}</select><select className="h-10 rounded-md border px-3" value={form.difficulty} onChange={(event) => setForm({ ...form, difficulty: event.target.value as Difficulty })}>{["beginner", "intermediate", "advanced"].map((item) => <option key={item}>{item}</option>)}</select><Input type="number" min="0" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} /></div><div className="grid gap-2 sm:grid-cols-[1fr_auto]"><Input type="url" placeholder="Paste thumbnail URL (optional)" value={form.thumbnail} onChange={(event) => setForm({ ...form, thumbnail: event.target.value })} /><label className="inline-flex"><input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadThumbnail} disabled={thumbnailProgress !== null} /><Button type="button" variant="outline" asChild><span><ImageUp className="mr-2 h-4 w-4" />Upload image</span></Button></label></div>{thumbnailProgress !== null && <UploadProgress value={thumbnailProgress} onCancel={() => thumbnailController.current?.abort()} label="Thumbnail" />}<div className="flex gap-2"><Button onClick={() => action.mutate({ kind: "saveCourse" })} disabled={action.isPending}>Save course</Button><Button variant="outline" onClick={() => setEditing(false)}>Cancel</Button></div></div> : <><div className="flex flex-wrap items-start justify-between gap-4"><div><Badge className={data.is_published ? "bg-emerald-600" : "bg-slate-500"}>{data.is_published ? "Published" : "Draft"}</Badge><h1 className="mt-3 text-3xl font-black">{data.title}</h1><p className="mt-2 max-w-2xl text-muted-foreground">{data.description || "No description yet."}</p></div><Button variant="outline" onClick={() => setEditing(true)}><Edit3 className="mr-2 h-4 w-4" />Course settings</Button></div><div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4"><Stat icon={BookOpen} value={data.lessons?.length || 0} label="Lessons" /><Stat icon={Clock3} value={`${data.total_duration_minutes || 0}m`} label="Duration" /><Stat icon={Users} value={data.enrolled_count} label="Students" /><Stat icon={Film} value={data.is_free ? "Free" : `₹${data.price}`} label="Price" /></div><div className="mt-6 flex flex-wrap gap-2"><Button onClick={() => action.mutate({ kind: "publish" })}>{data.is_published ? <EyeOff className="mr-2 h-4 w-4" /> : <Eye className="mr-2 h-4 w-4" />}{data.is_published ? "Unpublish" : "Publish"}</Button><Button variant="destructive" onClick={() => setDeleting("course")}><Trash2 className="mr-2 h-4 w-4" />Delete course</Button></div></>}</div></div></CardContent></Card>
    <section><div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><p className="font-bold uppercase tracking-[.18em] text-primary">Course curriculum</p><h2 className="mt-2 text-2xl font-black">Modules and lessons</h2><p className="text-muted-foreground">Organize completed recordings and uploads into a clear course path.</p></div><div className="flex gap-2"><Button variant="outline" onClick={() => openFolder()}><FolderPlus className="mr-2 h-4 w-4" />Add module</Button><Button asChild><Link to={`/teacher/courses/${courseId}/lessons/new`}><Plus className="mr-2 h-4 w-4" />Add lesson</Link></Button></div></div>
      {folderEditorOpen && <Card className="mb-4 border-primary/30"><CardContent className="grid gap-3 p-5"><div className="flex items-center justify-between"><h3 className="font-black">{editingFolder ? "Edit module" : "New module"}</h3><Button size="icon" variant="ghost" onClick={() => setFolderEditorOpen(false)}><X className="h-4 w-4" /></Button></div><div className="grid gap-3 sm:grid-cols-[1fr_140px]"><Input placeholder="Module title" value={folderForm.title} onChange={(event) => setFolderForm({ ...folderForm, title: event.target.value })} /><Input type="number" min="0" placeholder="Sort order" value={folderForm.sortOrder} onChange={(event) => setFolderForm({ ...folderForm, sortOrder: event.target.value })} /></div><Textarea placeholder="Optional short description" value={folderForm.description} onChange={(event) => setFolderForm({ ...folderForm, description: event.target.value })} /><div className="flex gap-2"><Button onClick={() => action.mutate({ kind: "saveFolder" })} disabled={action.isPending}><Check className="mr-2 h-4 w-4" />Save module</Button><Button variant="outline" onClick={() => setFolderEditorOpen(false)}>Cancel</Button></div></CardContent></Card>}
      <div className="space-y-5">{(data.folders || []).map((folder) => { const lessons = lessonsFor(folder.id); return <Card key={folder.id} className="overflow-hidden"><CardContent className="p-0"><div className="flex flex-wrap items-start justify-between gap-3 border-b bg-slate-50 p-5"><div><p className="text-xs font-bold uppercase tracking-widest text-primary">Module {folder.sort_order}</p><h3 className="mt-1 text-xl font-black">{folder.title}</h3>{folder.description && <p className="mt-1 text-sm text-muted-foreground">{folder.description}</p>}</div><div className="flex gap-1"><Button size="sm" variant="outline" onClick={() => openFolder(folder)}><Pencil className="mr-1.5 h-4 w-4" />Edit</Button><Button size="icon" variant="ghost" className="text-destructive" onClick={() => { setEditingFolder(folder); setDeleting("folder"); }}><Trash2 className="h-4 w-4" /></Button></div></div><div className="space-y-2 p-3">{lessons.map((lesson, index) => <LessonRow key={lesson.id} lesson={lesson} number={index + 1} count={lessons.length} />)}{!lessons.length && <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">No lessons in this module yet. <Link className="font-bold text-primary" to={`/teacher/courses/${courseId}/lessons/new?folderId=${folder.id}`}>Add one</Link>.</p>}</div></CardContent></Card>; })}
        <Card className="border-dashed"><CardContent className="p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-black">Unfiled lessons</h3><p className="text-sm text-muted-foreground">Lessons without a module remain available here.</p></div><Button asChild variant="outline"><Link to={`/teacher/courses/${courseId}/lessons/new`}><Plus className="mr-2 h-4 w-4" />Add unfiled lesson</Link></Button></div><div className="mt-4 space-y-2">{lessonsFor(null).map((lesson, index, values) => <LessonRow key={lesson.id} lesson={lesson} number={index + 1} count={values.length} />)}{!lessonsFor(null).length && <p className="rounded-xl bg-slate-50 p-4 text-sm text-muted-foreground"><Link2 className="mr-2 inline h-4 w-4" />No unfiled lessons.</p>}</div></CardContent></Card></div></section>
    <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{deleting === "course" ? "Delete course and every lesson?" : deleting === "folder" ? "Delete this module?" : "Delete this lesson?"}</AlertDialogTitle><AlertDialogDescription>{deleting === "folder" ? "Its lessons will be kept and moved to Unfiled lessons." : "This action permanently removes the selected content and cannot be undone."}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => deleting === "course" ? action.mutate({ kind: "deleteCourse" }) : deleting === "folder" && editingFolder ? action.mutate({ kind: "deleteFolder", folder: editingFolder }) : action.mutate({ kind: "deleteLesson", lesson: data.lessons?.find((item) => item.id === deleting) })}>Delete</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    <VideoPlayerDialog video={playing} onOpenChange={(open) => !open && setPlaying(null)} />
  </div>;
}

function UploadProgress({ value, label, onCancel }: { value: number; label: string; onCancel: () => void }) { return <div className="flex items-center gap-3 rounded-lg border bg-slate-50 p-3 text-sm"><div className="h-2 min-w-24 flex-1 overflow-hidden rounded bg-slate-200"><div className="h-full bg-primary transition-all" style={{ width: `${Math.round(value * 100)}%` }} /></div><span className="font-semibold">{label} {Math.round(value * 100)}%</span><Button type="button" size="sm" variant="outline" onClick={onCancel}><X className="mr-1 h-4 w-4" />Cancel upload</Button></div>; }
function Stat({ icon: Icon, value, label }: { icon: typeof BookOpen; value: string | number; label: string }) { return <div className="rounded-xl bg-slate-50 p-3"><Icon className="h-4 w-4 text-primary" /><p className="mt-2 font-black">{value}</p><p className="text-xs text-muted-foreground">{label}</p></div>; }
