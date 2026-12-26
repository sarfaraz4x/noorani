import { supabase } from "@/integrations/supabase/client";

export type AdminLiveClass = {
  id: string;
  title: string;
  description: string | null;
  teacher_id: string | null;
  teacher_name: string | null;
  course_id: string | null;
  scheduled_at: string | null;
  started_at: string | null;
  ended_at: string | null;
  status: "scheduled" | "live" | "ended";
  hms_room_code: string | null;
  hms_room_id: string | null;
  hms_teacher_code: string | null;
  hms_student_code: string | null;
  recording_url: string | null;
  viewer_count: number;
  is_free_preview: boolean;
  course?: { title: string } | { title: string }[] | null;
};

export async function loadAdminLiveClasses() {
  const { data, error } = await supabase.from("live_classes").select("id,title,description,teacher_id,teacher_name,course_id,scheduled_at,started_at,ended_at,status,hms_room_code,hms_room_id,hms_teacher_code,hms_student_code,recording_url,viewer_count,is_free_preview,course:courses(title)").order("scheduled_at", { ascending: false });
  if (error) throw error;
  return (data || []) as AdminLiveClass[];
}
