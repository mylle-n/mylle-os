
import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

import type {
  AcademicSubject,
  AcademicActivity,
  AcademicActivityTopic,
  AcademicClassSchedule,
  SubjectInput,
  ActivityInput,
  TopicInput,
  ClassScheduleInput,
} from "../types";

interface FacultyData {
  subjects: AcademicSubject[];
  activities: AcademicActivity[];
  topics: AcademicActivityTopic[];
  schedules: AcademicClassSchedule[];
}

const activityTypeLabels: Record<string, string> = {
  prova: "Prova",
  trabalho: "Trabalho",
  pratica: "Prática",
  seminario: "Seminário",
  extensao: "Extensão",
  liga: "Liga",
  estudo: "Estudo",
  outro: "Atividade acadêmica",
};

const activityStatusLabels: Record<string, string> = {
  pendente: "Pendente",
  em_andamento: "Em andamento",
  concluida: "Concluída",
};

export function useFaculty() {
  const [subjects, setSubjects] = useState<AcademicSubject[]>([]);
  const [activities, setActivities] = useState<AcademicActivity[]>([]);
  const [topics, setTopics] = useState<AcademicActivityTopic[]>([]);
  const [schedules, setSchedules] = useState<AcademicClassSchedule[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFaculty = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [
        subjectsResult,
        activitiesResult,
        topicsResult,
        schedulesResult,
      ] = await Promise.all([
        supabase
          .from("academic_subjects")
          .select("*")
          .order("created_at", { ascending: true }),

        supabase
          .from("academic_activities")
          .select("*")
          .order("due_at", { ascending: true }),

        supabase
          .from("academic_activity_topics")
          .select("*")
          .order("sort_order", { ascending: true }),

        supabase
          .from("academic_class_schedules")
          .select("*")
          .order("weekday", { ascending: true }),
      ]);

      if (subjectsResult.error) throw subjectsResult.error;
      if (activitiesResult.error) throw activitiesResult.error;
      if (topicsResult.error) throw topicsResult.error;
      if (schedulesResult.error) throw schedulesResult.error;

      setSubjects((subjectsResult.data ?? []) as AcademicSubject[]);
      setActivities((activitiesResult.data ?? []) as AcademicActivity[]);
      setTopics((topicsResult.data ?? []) as AcademicActivityTopic[]);
      setSchedules((schedulesResult.data ?? []) as AcademicClassSchedule[]);
    } catch (err) {
      console.error("Erro ao carregar Faculdade:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar os dados acadêmicos."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFaculty();
  }, [loadFaculty]);

  // =====================================================
  // INTEGRAÇÃO COM A AGENDA
  // =====================================================

  const syncActivityWithAgenda = async (
    activity: AcademicActivity
  ): Promise<void> => {
    // Sem data definida, não deve existir compromisso na Agenda.
    if (!activity.due_at) {
      const { error } = await supabase
        .from("agenda_events")
        .delete()
        .eq("academic_activity_id", activity.id);

      if (error) throw error;

      return;
    }

    const subject = subjects.find(
      (item) => item.id === activity.subject_id
    );

    const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(activity.due_at);

    // Datas sem horário são posicionadas ao meio-dia local
    // para evitar deslocamento de dia por causa do fuso horário.
    const startDate = isDateOnly
      ? new Date(`${activity.due_at}T12:00:00`)
      : new Date(activity.due_at);

    if (Number.isNaN(startDate.getTime())) {
      throw new Error("A data da atividade acadêmica é inválida.");
    }

    const endDate = new Date(
      startDate.getTime() + 60 * 60 * 1000
    );

    const description = [
      `Tipo: ${activityTypeLabels[activity.activity_type] ?? "Atividade acadêmica"}`,
      subject ? `Disciplina: ${subject.name}` : null,
      `Status: ${activityStatusLabels[activity.status] ?? activity.status}`,
      activity.description,
      activity.notes ? `Observações: ${activity.notes}` : null,
    ]
      .filter(Boolean)
      .join("\n\n");

    const payload = {
      title: activity.title,
      description,
      category: "faculdade",
      location: null,
      start_at: startDate.toISOString(),
      end_at: endDate.toISOString(),
      all_day: isDateOnly,
      academic_activity_id: activity.id,
    };

    // Verifica se já existe um compromisso vinculado.
    const { data: existingEvent, error: searchError } = await supabase
      .from("agenda_events")
      .select("id")
      .eq("academic_activity_id", activity.id)
      .maybeSingle();

    if (searchError) throw searchError;

    if (existingEvent) {
      const { error } = await supabase
        .from("agenda_events")
        .update({
          ...payload,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingEvent.id);

      if (error) throw error;
    } else {
      const { error } = await supabase
        .from("agenda_events")
        .insert(payload);

      if (error) throw error;
    }
  };

  const removeActivityFromAgenda = async (
    activityId: string
  ): Promise<void> => {
    const { error } = await supabase
      .from("agenda_events")
      .delete()
      .eq("academic_activity_id", activityId);

    if (error) throw error;
  };

  // =====================================================
  // DISCIPLINAS
  // =====================================================

  const createSubject = async (input: SubjectInput) => {
    const { error } = await supabase
      .from("academic_subjects")
      .insert(input);

    if (error) throw error;

    await loadFaculty();
  };

  const updateSubject = async (
    id: string,
    input: Partial<SubjectInput>
  ) => {
    const { error } = await supabase
      .from("academic_subjects")
      .update(input)
      .eq("id", id);

    if (error) throw error;

    await loadFaculty();
  };

  const deleteSubject = async (id: string) => {
    const { error } = await supabase
      .from("academic_subjects")
      .delete()
      .eq("id", id);

    if (error) throw error;

    await loadFaculty();
  };

  // =====================================================
  // ATIVIDADES E AVALIAÇÕES
  // =====================================================

  const createActivity = async (input: ActivityInput) => {
    const { data, error } = await supabase
      .from("academic_activities")
      .insert(input)
      .select("*")
      .single();

    if (error) throw error;

    await syncActivityWithAgenda(data as AcademicActivity);
    await loadFaculty();
  };

  const updateActivity = async (
    id: string,
    input: Partial<ActivityInput>
  ) => {
    const { data, error } = await supabase
      .from("academic_activities")
      .update(input)
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw error;

    await syncActivityWithAgenda(data as AcademicActivity);
    await loadFaculty();
  };

  const deleteActivity = async (id: string) => {
    // Primeiro remove o compromisso vinculado.
    await removeActivityFromAgenda(id);

    const { error } = await supabase
      .from("academic_activities")
      .delete()
      .eq("id", id);

    if (error) throw error;

    await loadFaculty();
  };

  // =====================================================
  // CHECKLIST DE CONTEÚDOS
  // =====================================================

  const createTopic = async (input: TopicInput) => {
    const { error } = await supabase
      .from("academic_activity_topics")
      .insert(input);

    if (error) throw error;

    await loadFaculty();
  };

  const updateTopic = async (
    id: string,
    input: Partial<TopicInput>
  ) => {
    const updateData = {
      ...input,
      ...(input.is_completed !== undefined
        ? {
            completed_at: input.is_completed
              ? new Date().toISOString()
              : null,
          }
        : {}),
    };

    const { error } = await supabase
      .from("academic_activity_topics")
      .update(updateData)
      .eq("id", id);

    if (error) throw error;

    await loadFaculty();
  };

  const deleteTopic = async (id: string) => {
    const { error } = await supabase
      .from("academic_activity_topics")
      .delete()
      .eq("id", id);

    if (error) throw error;

    await loadFaculty();
  };

  // =====================================================
  // HORÁRIOS RECORRENTES
  // =====================================================

  const createSchedule = async (input: ClassScheduleInput) => {
    const { error } = await supabase
      .from("academic_class_schedules")
      .insert(input);

    if (error) throw error;

    await loadFaculty();
  };

  const updateSchedule = async (
    id: string,
    input: Partial<ClassScheduleInput>
  ) => {
    const { error } = await supabase
      .from("academic_class_schedules")
      .update(input)
      .eq("id", id);

    if (error) throw error;

    await loadFaculty();
  };

  const deleteSchedule = async (id: string) => {
    const { error } = await supabase
      .from("academic_class_schedules")
      .delete()
      .eq("id", id);

    if (error) throw error;

    await loadFaculty();
  };

  // =====================================================
  // DADOS ORGANIZADOS
  // =====================================================

  const getSubjectActivities = (subjectId: string) =>
    activities.filter((activity) => activity.subject_id === subjectId);

  const getActivityTopics = (activityId: string) =>
    topics
      .filter((topic) => topic.activity_id === activityId)
      .sort((a, b) => a.sort_order - b.sort_order);

  const getSubjectSchedules = (subjectId: string) =>
    schedules.filter((schedule) => schedule.subject_id === subjectId);

  const data: FacultyData = {
    subjects,
    activities,
    topics,
    schedules,
  };

  return {
    ...data,
    loading,
    error,
    loadFaculty,

    createSubject,
    updateSubject,
    deleteSubject,

    createActivity,
    updateActivity,
    deleteActivity,

    createTopic,
    updateTopic,
    deleteTopic,

    createSchedule,
    updateSchedule,
    deleteSchedule,

    getSubjectActivities,
    getActivityTopics,
    getSubjectSchedules,
  };
}
