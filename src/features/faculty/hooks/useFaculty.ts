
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
  // MÓDULOS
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
    const { error } = await supabase
      .from("academic_activities")
      .insert(input);

    if (error) throw error;

    await loadFaculty();
  };

  const updateActivity = async (
    id: string,
    input: Partial<ActivityInput>
  ) => {
    const { error } = await supabase
      .from("academic_activities")
      .update(input)
      .eq("id", id);

    if (error) throw error;

    await loadFaculty();
  };

  const deleteActivity = async (id: string) => {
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
