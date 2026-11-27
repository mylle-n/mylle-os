
export type ActivityType =
  | "prova"
  | "trabalho"
  | "pratica"
  | "seminario"
  | "extensao"
  | "liga"
  | "estudo"
  | "outro";

export type ActivityStatus =
  | "pendente"
  | "em_andamento"
  | "concluida";

export type ActivityPriority =
  | "baixa"
  | "media"
  | "alta"
  | "urgente";

export interface AcademicSubject {
  id: string;
  user_id: string;
  name: string;
  professor: string | null;
  semester: string | null;
  description: string | null;
  color: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AcademicActivity {
  id: string;
  user_id: string;
  subject_id: string | null;
  title: string;
  description: string | null;
  activity_type: ActivityType;
  status: ActivityStatus;
  due_at: string | null;
  grade: number | null;
  priority: ActivityPriority;
  estimated_minutes: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface AcademicActivityTopic {
  id: string;
  user_id: string;
  activity_id: string;
  title: string;
  description: string | null;
  is_completed: boolean;
  sort_order: number;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AcademicClassSchedule {
  id: string;
  user_id: string;
  subject_id: string;
  title: string;
  description: string | null;
  weekday: number;
  start_time: string;
  end_time: string;
  location: string | null;
  start_date: string;
  end_date: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type SubjectInput = {
  name: string;
  professor?: string | null;
  semester?: string | null;
  description?: string | null;
  color?: string | null;
  is_active?: boolean;
};

export type ActivityInput = {
  subject_id?: string | null;
  title: string;
  description?: string | null;
  activity_type: ActivityType;
  status?: ActivityStatus;
  due_at?: string | null;
  grade?: number | null;
  priority?: ActivityPriority;
  estimated_minutes?: number | null;
  notes?: string | null;
};

export type TopicInput = {
  activity_id: string;
  title: string;
  description?: string | null;
  is_completed?: boolean;
  sort_order?: number;
};

export type ClassScheduleInput = {
  subject_id: string;
  title: string;
  description?: string | null;
  weekday: number;
  start_time: string;
  end_time: string;
  location?: string | null;
  start_date: string;
  end_date?: string | null;
  is_active?: boolean;
};
