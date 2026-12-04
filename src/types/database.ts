export type ActivityPriority = 'low' | 'medium' | 'high' | 'critical';
export type ActivityStatus = 'planned' | 'completed' | 'skipped' | 'rescheduled';
export type LinkedModule = 'learning' | 'library' | 'habits' | 'physical' | 'journal' | 'goals';

export type LearningTopicStatus = 'not_started' | 'in_progress' | 'completed';
export type LearningPathStatus = 'active' | 'completed' | 'paused';
export type LearningJournalLinkStatus = 'to_study' | 'studying' | 'completed';

export type BookStatus = 'want_to_read' | 'reading' | 'completed' | 'paused' | 'abandoned';
export type BookNoteType = 'note' | 'highlight' | 'quote';

export type HabitType = 'boolean' | 'numeric';
export type HabitFrequencyType = 'daily' | 'specific_days' | 'weekly_target';
export type HabitLogStatus = 'completed' | 'skipped' | 'partial';

export type GoalDomain = 'general' | 'learning' | 'library' | 'habits' | 'physical' | 'journal';
export type GoalStatus = 'active' | 'completed' | 'paused' | 'archived';

export type JournalEntryType =
  | 'daily_reflection'
  | 'knowledge_note'
  | 'idea'
  | 'learning_note'
  | 'free_writing';

export type KnowledgeNoteCategory =
  | 'belajar'
  | 'artikel'
  | 'buku'
  | 'video'
  | 'riset'
  | 'praktik'
  | 'lainnya';

export type PrayerCalculationMethod =
  | 'kemenag'
  | 'mwl'
  | 'isna'
  | 'egypt'
  | 'makkah'
  | 'karachi'
  | 'singapore'
  | 'tehran'
  | 'turkey';

export type PrayerMadhab = 'shafi' | 'hanafi';

export type CompetitionStatus =
  | 'exploring'
  | 'registered'
  | 'in_progress'
  | 'submitted'
  | 'finalist'
  | 'finished'
  | 'withdrawn';

export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';

export interface Profile {
  id: string;
  full_name: string;
  bio: string | null;
  avatar_path: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserSettings {
  id: string;
  user_id: string;
  timezone: string;
  locale: string;
  week_starts_on: number;
  daily_plan_target_pct: number;
  monthly_books_target: number;
  monthly_journal_target: number;
  monthly_exercise_target: number;
  monthly_learning_target: number;
  created_at: string;
  updated_at: string;
}

export interface Goal {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  domain: GoalDomain;
  target_value: number | null;
  current_value: number;
  unit: string | null;
  target_date: string | null;
  status: GoalStatus;
  is_daily_priority: boolean;
  created_at: string;
  updated_at: string;
}

export interface ActivityCategory {
  id: string;
  user_id: string;
  name: string;
  slug: string;
  color_token: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface RecurrenceRule {
  id: string;
  user_id: string;
  frequency: 'daily' | 'weekly' | 'monthly';
  interval_count: number;
  days_of_week: number[];
  ends_on: string | null;
  created_at: string;
  updated_at: string;
}

export interface Activity {
  id: string;
  user_id: string;
  category_id: string | null;
  recurrence_rule_id: string | null;
  goal_id: string | null;
  title: string;
  description: string | null;
  scheduled_date: string;
  start_time: string | null;
  end_time: string | null;
  timezone_snapshot: string;
  priority: ActivityPriority;
  status: ActivityStatus;
  is_daily_priority: boolean;
  linked_module: LinkedModule | null;
  linked_entity_id: string | null;
  notes: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PrayerPreferences {
  id: string;
  user_id: string;
  location_label: string | null;
  latitude: number | null;
  longitude: number | null;
  calculation_method: PrayerCalculationMethod;
  madhab: PrayerMadhab;
  timezone: string;
  reminders_enabled: boolean;
  reminder_offset_minutes: number;
  created_at: string;
  updated_at: string;
}

export interface PrayerTimeCache {
  id: string;
  user_id: string;
  cache_date: string;
  latitude: number;
  longitude: number;
  calculation_method: string;
  timezone: string;
  subuh: string;
  zuhur: string;
  asar: string;
  magrib: string;
  isya: string;
  provider_source: string;
  fetched_at: string;
  is_stale: boolean;
  created_at: string;
  updated_at: string;
}

export interface LearningSubject {
  id: string;
  user_id: string;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface LearningPath {
  id: string;
  user_id: string;
  subject_id: string;
  title: string;
  description: string | null;
  target_hours: number | null;
  status: LearningPathStatus;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface LearningTopic {
  id: string;
  user_id: string;
  subject_id: string;
  path_id: string | null;
  parent_topic_id: string | null;
  title: string;
  status: LearningTopicStatus;
  sort_order: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface StudySession {
  id: string;
  user_id: string;
  subject_id: string;
  path_id: string | null;
  topic_id: string | null;
  session_date: string;
  started_at: string | null;
  duration_minutes: number;
  summary: string | null;
  key_takeaways: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface LearningJournalLink {
  id: string;
  user_id: string;
  subject_id: string;
  url: string;
  title: string | null;
  status: LearningJournalLinkStatus;
  created_at: string;
  updated_at: string;
}

export interface Book {
  id: string;
  user_id: string;
  title: string;
  author: string;
  category: string | null;
  description: string | null;
  cover_storage_path: string | null;
  total_pages: number | null;
  current_page: number;
  status: BookStatus;
  rating: number | null;
  review: string | null;
  started_on: string | null;
  completed_on: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReadingSession {
  id: string;
  user_id: string;
  book_id: string;
  session_date: string;
  start_page: number | null;
  end_page: number | null;
  pages_read: number;
  duration_minutes: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface BookNote {
  id: string;
  user_id: string;
  book_id: string;
  note_type: BookNoteType;
  page_number: number | null;
  chapter: string | null;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface Habit {
  id: string;
  user_id: string;
  goal_id: string | null;
  title: string;
  description: string | null;
  habit_type: HabitType;
  frequency_type: HabitFrequencyType;
  target_days: number[];
  weekly_target_count: number | null;
  target_value: number | null;
  unit: string | null;
  allow_multiple_logs: boolean;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface HabitLog {
  id: string;
  user_id: string;
  habit_id: string;
  log_date: string;
  status: HabitLogStatus;
  numeric_value: number | null;
  is_primary: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface RunningSession {
  id: string;
  user_id: string;
  session_date: string;
  title: string | null;
  distance_km: number | null;
  duration_seconds: number;
  pace_sec_per_km: number | null;
  elevation_gain_m: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface WorkoutExercise {
  name: string;
  sets?: number | null;
  reps?: string | null;
  weight_kg?: number | null;
}

export interface WorkoutSession {
  id: string;
  user_id: string;
  session_date: string;
  workout_type: string;
  duration_minutes: number;
  exercises_json: WorkoutExercise[];
  perceived_effort: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface JournalEntry {
  id: string;
  user_id: string;
  entry_type: JournalEntryType;
  title: string;
  content_markdown: string;
  entry_date: string;
  subject_id: string | null;
  study_session_id: string | null;
  book_id: string | null;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeNote {
  id: string;
  user_id: string;
  title: string;
  content_markdown: string;
  category: KnowledgeNoteCategory;
  source_reference: string | null;
  source_url: string | null;
  subject_id: string | null;
  book_id: string | null;
  journal_entry_id: string | null;
  study_session_id: string | null;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface Tag {
  id: string;
  user_id: string;
  name: string;
  slug: string;
  created_at: string;
  updated_at: string;
}

export interface WeeklyReview {
  id: string;
  user_id: string;
  week_start_date: string;
  week_end_date: string;
  metrics_snapshot: Record<string, unknown>;
  wins: string | null;
  challenges: string | null;
  reflection: string;
  next_week_focus: string | null;
  created_at: string;
  updated_at: string;
}

export interface MonthlyReview {
  id: string;
  user_id: string;
  month_start_date: string;
  metrics_snapshot: Record<string, unknown>;
  highlights: string | null;
  lessons_learned: string | null;
  reflection: string;
  next_month_focus: string | null;
  created_at: string;
  updated_at: string;
}

export interface Competition {
  id: string;
  user_id: string;
  title: string;
  organizer: string | null;
  category: string | null;
  status: CompetitionStatus;
  registration_deadline: string | null;
  submission_deadline: string | null;
  event_date: string | null;
  team_info: string | null;
  url: string | null;
  result_notes: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  user_id: string;
  competition_id: string | null;
  subject_id: string | null;
  title: string;
  description: string | null;
  context_label: string | null;
  due_date: string | null;
  due_time: string | null;
  priority: ActivityPriority;
  status: TaskStatus;
  submission_url: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
