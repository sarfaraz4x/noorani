import { supabase } from "@/integrations/supabase/client";

export type Difficulty = "beginner" | "intermediate" | "advanced";
export type LessonResource = { name: string; url: string; type: "pdf" | "image" | "link" | "video" | "audio" };
export type TeacherLesson = { id: string; course_id: string; folder_id: string | null; title: string; description: string | null; video_url: string | null; audio_url: string | null; audio_file_name: string | null; duration_minutes: number; sort_order: number; is_free_preview: boolean; resources: LessonResource[]; hms_room_id: string | null; source_live_class_id: string | null; created_at: string };
export type TeacherCourseFolder = { id: string; course_id: string; title: string; description: string | null; sort_order: number; created_at: string; updated_at: string };
export type TeacherCourse = { id: string; title: string; description: string | null; category_slug: string; difficulty: Difficulty; thumbnail_url: string | null; is_published: boolean; is_free: boolean; price: number; currency: string; teacher_id: string; instructor_name: string; total_lessons: number; total_duration_minutes: number; enrolled_count: number; created_at: string; updated_at: string; lessons?: TeacherLesson[]; folders?: TeacherCourseFolder[] };
export type TeacherLiveClass = { id: string; title: string; description: string | null; teacher_id: string; teacher_name: string | null; course_id: string; scheduled_at: string; started_at: string | null; ended_at: string | null; status: "scheduled" | "live" | "ended"; hms_room_id: string | null; hms_teacher_code: string | null; hms_student_code: string | null; hms_room_code: string | null; recording_url: string | null; viewer_count: number; is_free_preview: boolean; course?: { title: string } | { title: string }[] | null };

export async function loadTeacherCourses(teacherId: string, includeLessons = false) {
  const fields = `id,title,description,category_slug,difficulty,thumbnail_url,is_published,is_free,price,currency,teacher_id,instructor_name,total_lessons,total_duration_minutes,enrolled_count,created_at,updated_at${includeLessons ? ",lessons(*)" : ""}`;
  const { data, error } = await supabase.from("courses").select(fields).eq("teacher_id", teacherId).order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as TeacherCourse[];
}

export async function loadTeacherCourse(courseId: string, teacherId: string) {
  const [{ data, error }, { data: folders, error: foldersError }] = await Promise.all([
    supabase.from("courses").select("id,title,description,category_slug,difficulty,thumbnail_url,is_published,is_free,price,currency,teacher_id,instructor_name,total_lessons,total_duration_minutes,enrolled_count,created_at,updated_at,lessons(*)").eq("id", courseId).eq("teacher_id", teacherId).maybeSingle(),
    supabase.from("course_folders").select("*").eq("course_id", courseId).order("sort_order"),
  ]);
  if (error) throw error;
  if (!data) throw new Error("Course not found or you do not own it.");
  const course = data as unknown as TeacherCourse;
  course.lessons = [...(course.lessons ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  // Existing courses remain editable if folders have not reached an older backend yet.
  course.folders = (foldersError ? [] : (folders ?? []) as unknown as TeacherCourseFolder[]).sort((a, b) => a.sort_order - b.sort_order);
  return course;
}

export async function loadTeacherLiveClasses(teacherId: string) {
  const { data, error } = await supabase.from("live_classes").select("id,title,description,teacher_id,teacher_name,course_id,scheduled_at,started_at,ended_at,status,hms_room_id,hms_teacher_code,hms_student_code,hms_room_code,recording_url,viewer_count,is_free_preview,course:courses(title)").eq("teacher_id", teacherId).order("scheduled_at", { ascending: false });
  if (error) throw error;
  return (data || []) as unknown as TeacherLiveClass[];
}

export function liveDuration(item: Pick<TeacherLiveClass, "started_at" | "ended_at">) {
  if (!item.started_at || !item.ended_at) return 0;
  return Math.max(1, Math.round((new Date(item.ended_at).getTime() - new Date(item.started_at).getTime()) / 60000));
}
