export type AppRole = "student" | "teacher" | "super_admin";

export interface Profile {
  id: string;
  full_name: string;
  avatar_url: string | null;
  email?: string | null;
  phone?: string | null;
  role: AppRole;
  learning_goal: "quran" | "arabic" | "hadith" | "general" | null;
  streak_count: number;
  longest_streak: number;
  total_minutes_learned: number;
  last_active_date: string | null;
  preferred_language: string;
  created_at: string;
  updated_at: string;
}

export interface VocabCategory {
  id: string;
  name_en: string;
  name_ar: string;
  slug: string;
  description: string | null;
  icon_name: string | null;
  color: string | null;
  word_count: number;
  sort_order: number;
  is_free: boolean;
}

export interface VocabWord {
  id: string;
  category_id: string | null;
  arabic: string;
  arabic_root: string | null;
  transliteration: string;
  meaning_en: string;
  meaning_ur: string | null;
  meaning_hi?: string | null;
  part_of_speech: string | null;
  frequency_count: number;
  difficulty_level: number;
  audio_url: string | null;
  notes: string | null;
  sort_order: number;
  is_free: boolean;
}

export interface VocabProgress {
  id: string;
  word_id: string;
  mastery_level: number;
  times_reviewed: number;
  times_correct: number;
  is_bookmarked: boolean;
  last_reviewed_at: string | null;
  next_review_at?: string | null;
}

export interface VocabExample {
  id: string;
  word_id: string;
  surah_number: number;
  ayah_number: number;
  surah_name_en: string;
  surah_name_ar: string;
  verse_arabic: string;
  verse_translation: string;
  verse_translation_hi?: string | null;
  word_position: number | null;
  context_note: string | null;
  sort_order: number;
}

export interface Course {
  id: string;
  title: string;
  description: string | null;
  instructor_name: string;
  thumbnail_url: string | null;
  total_lessons: number;
  total_duration_minutes: number;
  difficulty: "beginner" | "intermediate" | "advanced" | null;
  rating: number;
  is_free: boolean;
  price: number;
  currency: string;
  enrolled_count: number;
  is_published: boolean;
  teacher_id: string | null;
}
