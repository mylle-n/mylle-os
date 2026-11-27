
import { useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock3,
  ClipboardList,
  GraduationCap,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";

import { useFaculty } from "./hooks/useFaculty";
import type {
  AcademicActivity,
  AcademicSubject,
  ActivityInput,
  ActivityPriority,
  ActivityStatus,
  ActivityType,
} from "./types";

const activityLabels: Record<ActivityType, string> = {
  prova: "Prova",
  trabalho: "Trabalho",
  pratica: "Prática",
  seminario: "Seminário",
  extensao: "Extensão",
  liga: "Liga",
  estudo: "Estudo",
  outro: "Outro",
};

const statusLabels: Record<ActivityStatus, string> = {
  pendente: "Pendente",
  em_andamento: "Em andamento",
  concluida: "Concluída",
};

const priorityLabels: Record<ActivityPriority, string> = {
  baixa: "Baixa",
  media: "Média",
  alta: "Alta",
  urgente: "Urgente",
};

const priorityStyles: Record<ActivityPriority, string> = {
  baixa: "text-slate-400 bg-slate-400/10 border-slate-400/20",
  media: "text-blue-400 bg-blue-400/10 border-blue-400/20",
  alta: "text-amber-400 bg-amber-400/10 border-amber-400/20",
  urgente: "text-red-400 bg-red-400/10 border-red-400/20",
};

const statusStyles: Record<ActivityStatus, string> = {
  pendente: "text-slate-400 bg-slate-400/10",
  em_andamento: "text-blue-400 bg-blue-400/10",
  concluida: "text-emerald-400 bg-emerald-400/10",
};

function formatDate(date: string | null) {
  if (!date) return "Sem prazo definido";

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

function getDateInputValue(date: string | null) {
  if (!date) return "";

  const parsed = new Date(date);
  const local = new Date(
    parsed.getTime() - parsed.getTimezoneOffset() * 60000
  );

  return local.toISOString().slice(0, 16);
}

function getDaysUntil(date: string | null) {
  if (!date) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const target = new Date(date);
  target.setHours(0, 0, 0, 0);

  return Math.ceil(
    (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );
}

function getDeadlineLabel(date: string | null) {
  const days = getDaysUntil(date);

  if (days === null) return "Sem prazo";
  if (days < 0) return `Atrasada há ${Math.abs(days)} dia(s)`;
  if (days === 0) return "Hoje";
  if (days === 1) return "Amanhã";

  return `Em ${days} dias`;
}

function sortActivities(a: AcademicActivity, b: AcademicActivity) {
  const priorityOrder: Record<ActivityPriority, number> = {
    urgente: 0,
    alta: 1,
    media: 2,
    baixa: 3,
  };

  const aDate = a.due_at
    ? new Date(a.due_at).getTime()
    : Number.MAX_SAFE_INTEGER;

  const bDate = b.due_at
    ? new Date(b.due_at).getTime()
    : Number.MAX_SAFE_INTEGER;

  if (aDate !== bDate) return aDate - bDate;

  return (
    priorityOrder[a.priority ?? "media"] -
    priorityOrder[b.priority ?? "media"]
  );
}

interface FacultyProps {
  onOpenAgenda?: () => void;
}

export default function Faculty({ onOpenAgenda }: FacultyProps) {
  const {
    subjects,
    activities,
    loading,
    error,
    createSubject,
    deleteSubject,
    createActivity,
    updateActivity,
    deleteActivity,
    createTopic,
    updateTopic,
    deleteTopic,
    getActivityTopics,
  } = useFaculty();

  const [selectedSubject, setSelectedSubject] =
    useState<string>("todos");

  const [search, setSearch] = useState("");

  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [showActivityModal, setShowActivityModal] = useState(false);

  const [selectedActivity, setSelectedActivity] =
    useState<AcademicActivity | null>(null);

  const [editingActivity, setEditingActivity] =
    useState<AcademicActivity | null>(null);

  const [subjectName, setSubjectName] = useState("");
  const [subjectDescription, setSubjectDescription] = useState("");
  const [subjectColor, setSubjectColor] = useState("#8B5CF6");

  const [activityTitle, setActivityTitle] = useState("");
  const [activityDescription, setActivityDescription] = useState("");
  const [activityType, setActivityType] =
    useState<ActivityType>("prova");
  const [activityPriority, setActivityPriority] =
    useState<ActivityPriority>("media");
  const [activityStatus, setActivityStatus] =
    useState<ActivityStatus>("pendente");
  const [activitySubject, setActivitySubject] = useState("");
  const [activityDueAt, setActivityDueAt] = useState("");
  const [activityEstimate, setActivityEstimate] = useState("");
  const [activityNotes, setActivityNotes] = useState("");

  const [newTopic, setNewTopic] = useState("");
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const activeSubjects = subjects.filter((subject) => subject.is_active);

  const visibleActivities = useMemo(() => {
    return activities
      .filter((activity) => {
        const matchesSubject =
          selectedSubject === "todos" ||
          activity.subject_id === selectedSubject;

        const matchesSearch =
          activity.title.toLowerCase().includes(search.toLowerCase());

        return matchesSubject && matchesSearch;
      })
      .sort(sortActivities);
  }, [activities, selectedSubject, search]);

  const pendingActivities = activities.filter(
    (activity) => activity.status !== "concluida"
  );

  const completedActivities = activities.filter(
    (activity) => activity.status === "concluida"
  );

  const upcomingActivities = pendingActivities
    .filter((activity) => activity.due_at)
    .sort(sortActivities)
    .slice(0, 5);

  const progress =
    activities.length > 0
      ? Math.round(
          (completedActivities.length / activities.length) * 100
        )
      : 0;

  function resetActivityForm() {
    setActivityTitle("");
    setActivityDescription("");
    setActivityType("prova");
    setActivityPriority("media");
    setActivityStatus("pendente");
    setActivitySubject(
      selectedSubject !== "todos" ? selectedSubject : ""
    );
    setActivityDueAt("");
    setActivityEstimate("");
    setActivityNotes("");
    setEditingActivity(null);
    setActionError(null);
  }

  function openNewActivity() {
    resetActivityForm();
    setShowActivityModal(true);
  }

  function openEditActivity(activity: AcademicActivity) {
    setEditingActivity(activity);
    setActivityTitle(activity.title);
    setActivityDescription(activity.description ?? "");
    setActivityType(activity.activity_type);
    setActivityPriority(activity.priority ?? "media");
    setActivityStatus(activity.status);
    setActivitySubject(activity.subject_id ?? "");
    setActivityDueAt(getDateInputValue(activity.due_at));
    setActivityEstimate(
      activity.estimated_minutes?.toString() ?? ""
    );
    setActivityNotes(activity.notes ?? "");
    setActionError(null);
    setSelectedActivity(null);
    setShowActivityModal(true);
  }

  async function handleCreateSubject(e: React.FormEvent) {
    e.preventDefault();
    if (!subjectName.trim()) return;

    setSaving(true);
    setActionError(null);

    try {
      await createSubject({
        name: subjectName.trim(),
        description: subjectDescription.trim() || null,
        color: subjectColor,
        semester: "4º período",
        is_active: true,
      });

      setSubjectName("");
      setSubjectDescription("");
      setSubjectColor("#8B5CF6");
      setShowSubjectModal(false);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Erro ao criar módulo."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveActivity(e: React.FormEvent) {
    e.preventDefault();

    if (!activityTitle.trim()) return;

    setSaving(true);
    setActionError(null);

    const payload: ActivityInput = {
      title: activityTitle.trim(),
      description: activityDescription.trim() || null,
      activity_type: activityType,
      priority: activityPriority,
      status: activityStatus,
      subject_id: activitySubject || null,
      due_at: activityDueAt
        ? new Date(activityDueAt).toISOString()
        : null,
      estimated_minutes: activityEstimate
        ? Number(activityEstimate)
        : null,
      notes: activityNotes.trim() || null,
    };

    try {
      if (editingActivity) {
        await updateActivity(editingActivity.id, payload);
      } else {
        await createActivity(payload);
      }

      setShowActivityModal(false);
      resetActivityForm();
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Não foi possível salvar a atividade."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteActivity(activity: AcademicActivity) {
    const confirmed = window.confirm(
      `Excluir "${activity.title}"? Essa ação não poderá ser desfeita.`
    );

    if (!confirmed) return;

    try {
      await deleteActivity(activity.id);
      setSelectedActivity(null);
    } catch (err) {
      window.alert(
        err instanceof Error ? err.message : "Erro ao excluir atividade."
      );
    }
  }

  async function handleDeleteSubject(subject: AcademicSubject) {
    const subjectActivities = activities.filter(
      (activity) => activity.subject_id === subject.id
    );

    if (subjectActivities.length > 0) {
      window.alert(
        "Este módulo possui atividades vinculadas. Remova ou transfira essas atividades antes de excluir o módulo."
      );
      return;
    }

    const confirmed = window.confirm(
      `Excluir o módulo "${subject.name}"?`
    );

    if (!confirmed) return;

    try {
      await deleteSubject(subject.id);
      if (selectedSubject === subject.id) setSelectedSubject("todos");
    } catch (err) {
      window.alert(
        err instanceof Error ? err.message : "Erro ao excluir módulo."
      );
    }
  }

  async function handleAddTopic() {
    if (!selectedActivity || !newTopic.trim()) return;

    try {
      const currentTopics = getActivityTopics(selectedActivity.id);

      await createTopic({
        activity_id: selectedActivity.id,
        title: newTopic.trim(),
        sort_order: currentTopics.length,
      });

      setNewTopic("");
    } catch (err) {
      window.alert(
        err instanceof Error ? err.message : "Erro ao adicionar conteúdo."
      );
    }
  }

  async function handleToggleTopic(
    topicId: string,
    isCompleted: boolean
  ) {
    try {
      await updateTopic(topicId, { is_completed: isCompleted });
    } catch (err) {
      window.alert(
        err instanceof Error ? err.message : "Erro ao atualizar conteúdo."
      );
    }
  }

  async function handleDeleteTopic(topicId: string) {
    try {
      await deleteTopic(topicId);
    } catch (err) {
      window.alert(
        err instanceof Error ? err.message : "Erro ao excluir conteúdo."
      );
    }
  }

  function getSubjectName(subjectId: string | null) {
    return (
      subjects.find((subject) => subject.id === subjectId)?.name ??
      "Sem módulo"
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-slate-400">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />
          Carregando sua vida acadêmica...
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      {/* CABEÇALHO */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-violet-400">
            <GraduationCap size={17} />
            <span>Gestão acadêmica</span>
          </div>

          <h1 className="text-2xl font-semibold text-white sm:text-3xl">
            Faculdade
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Organize seus módulos, avaliações e estudos.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {onOpenAgenda && (
            <button
              onClick={onOpenAgenda}
              className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-white/10"
            >
              <CalendarDays size={17} />
              Agenda
            </button>
          )}

          <button
            onClick={() => setShowSubjectModal(true)}
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-slate-200 transition hover:bg-white/10"
          >
            <Plus size={17} />
            Novo módulo
          </button>

          <button
            onClick={openNewActivity}
            className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-violet-500"
          >
            <Plus size={17} />
            Nova atividade
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-medium">Erro ao carregar dados acadêmicos</p>
            <p className="mt-1 text-red-300/80">{error}</p>
          </div>
        </div>
      )}

      {/* INDICADORES */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          icon={<BookOpen size={19} />}
          label="Módulos ativos"
          value={activeSubjects.length}
          color="violet"
        />

        <MetricCard
          icon={<ClipboardList size={19} />}
          label="Atividades pendentes"
          value={pendingActivities.length}
          color="blue"
        />

        <MetricCard
          icon={<CheckCircle2 size={19} />}
          label="Atividades concluídas"
          value={completedActivities.length}
          color="emerald"
        />

        <MetricCard
          icon={<Clock3 size={19} />}
          label="Progresso geral"
          value={`${progress}%`}
          color="amber"
        />
      </div>

      {/* MÓDULOS */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">Meus módulos</h2>
            <p className="text-xs text-slate-500">
              Acompanhe cada etapa do período
            </p>
          </div>
          <span className="text-xs text-slate-500">
            {activeSubjects.length} ativos
          </span>
        </div>

        {activeSubjects.length === 0 ? (
          <EmptyState
            title="Nenhum módulo cadastrado"
            description="Cadastre Doenças II, Serviços II e os demais módulos do período."
            action="Cadastrar primeiro módulo"
            onClick={() => setShowSubjectModal(true)}
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {activeSubjects.map((subject) => {
              const subjectActivities = activities.filter(
                (activity) => activity.subject_id === subject.id
              );

              const completed = subjectActivities.filter(
                (activity) => activity.status === "concluida"
              ).length;

              const percentage =
                subjectActivities.length > 0
                  ? Math.round(
                      (completed / subjectActivities.length) * 100
                    )
                  : 0;

              return (
                <div
                  key={subject.id}
                  className={`rounded-2xl border p-4 transition ${
                    selectedSubject === subject.id
                      ? "border-violet-500/40 bg-violet-500/[0.07]"
                      : "border-white/[0.07] bg-[#151923] hover:border-white/15"
                  }`}
                >
                  <button
                    onClick={() =>
                      setSelectedSubject(
                        selectedSubject === subject.id
                          ? "todos"
                          : subject.id
                      )
                    }
                    className="w-full text-left"
                  >
                    <div className="mb-4 flex items-start justify-between">
                      <div
                        className="flex h-10 w-10 items-center justify-center rounded-xl"
                        style={{
                          backgroundColor: `${subject.color ?? "#8B5CF6"}20`,
                          color: subject.color ?? "#8B5CF6",
                        }}
                      >
                        <BookOpen size={20} />
                      </div>

                      <ChevronRight
                        size={18}
                        className={`text-slate-500 transition ${
                          selectedSubject === subject.id ? "rotate-90" : ""
                        }`}
                      />
                    </div>

                    <h3 className="font-semibold text-white">
                      {subject.name}
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      {subject.semester ?? "Medicina"} 
                      {subject.professor ? ` • ${subject.professor}` : ""}
                    </p>

                    <div className="mt-4 flex items-center justify-between text-xs">
                      <span className="text-slate-400">
                        {completed}/{subjectActivities.length} atividades
                      </span>
                      <span className="text-slate-300">{percentage}%</span>
                    </div>

                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${percentage}%`,
                          backgroundColor: subject.color ?? "#8B5CF6",
                        }}
                      />
                    </div>
                  </button>

                  <div className="mt-3 flex justify-end border-t border-white/[0.06] pt-3">
                    <button
                      onClick={() => handleDeleteSubject(subject)}
                      className="flex items-center gap-1.5 text-xs text-slate-500 transition hover:text-red-400"
                    >
                      <Trash2 size={13} />
                      Excluir módulo
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* PRÓXIMAS AVALIAÇÕES */}
      <section className="rounded-2xl border border-white/[0.07] bg-[#151923] p-4 sm:p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-white">
              Próximas avaliações e atividades
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Seus próximos prazos
            </p>
          </div>
          <CalendarDays size={19} className="text-violet-400" />
        </div>

        {upcomingActivities.length === 0 ? (
          <p className="rounded-xl bg-white/[0.03] p-4 text-sm text-slate-500">
            Nenhuma atividade com prazo cadastrado.
          </p>
        ) : (
          <div className="space-y-2">
            {upcomingActivities.map((activity) => (
              <button
                key={activity.id}
                onClick={() => setSelectedActivity(activity)}
                className="flex w-full flex-col gap-3 rounded-xl border border-white/[0.05] bg-white/[0.025] p-3 text-left transition hover:border-violet-500/30 hover:bg-white/[0.045] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-violet-400">
                      {activityLabels[activity.activity_type]}
                    </span>
                    <span className="text-xs text-slate-600">•</span>
                    <span className="text-xs text-slate-500">
                      {getSubjectName(activity.subject_id)}
                    </span>
                  </div>

                  <p className="truncate text-sm font-medium text-slate-200">
                    {activity.title}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`rounded-lg border px-2 py-1 text-[11px] ${
                      priorityStyles[activity.priority ?? "media"]
                    }`}
                  >
                    {priorityLabels[activity.priority ?? "media"]}
                  </span>

                  <span className="text-xs text-slate-400">
                    {getDeadlineLabel(activity.due_at)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* LISTA DE ATIVIDADES */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Todas as atividades
            </h2>
            <p className="text-xs text-slate-500">
              Provas, trabalhos, práticas e outras tarefas
            </p>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar atividade..."
              className="w-full rounded-xl border border-white/10 bg-[#151923] py-2.5 pl-9 pr-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-violet-500/50"
            />
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          <FilterButton
            active={selectedSubject === "todos"}
            onClick={() => setSelectedSubject("todos")}
          >
            Todos
          </FilterButton>

          {activeSubjects.map((subject) => (
            <FilterButton
              key={subject.id}
              active={selectedSubject === subject.id}
              onClick={() => setSelectedSubject(subject.id)}
            >
              {subject.name}
            </FilterButton>
          ))}
        </div>

        {visibleActivities.length === 0 ? (
          <EmptyState
            title="Nenhuma atividade encontrada"
            description="Cadastre uma prova, trabalho, prática ou outra atividade acadêmica."
            action="Criar atividade"
            onClick={openNewActivity}
          />
        ) : (
          <div className="space-y-2">
            {visibleActivities.map((activity) => (
              <button
                key={activity.id}
                onClick={() => setSelectedActivity(activity)}
                className="flex w-full items-center gap-3 rounded-xl border border-white/[0.06] bg-[#151923] p-4 text-left transition hover:border-violet-500/30"
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    activity.status === "concluida"
                      ? "bg-emerald-500/10 text-emerald-400"
                      : "bg-violet-500/10 text-violet-400"
                  }`}
                >
                  {activity.status === "concluida" ? (
                    <CheckCircle2 size={19} />
                  ) : (
                    <ClipboardList size={19} />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-200">
                    {activity.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {getSubjectName(activity.subject_id)} •{" "}
                    {activityLabels[activity.activity_type]} •{" "}
                    {formatDate(activity.due_at)}
                  </p>
                </div>

                <div className="hidden shrink-0 flex-col items-end gap-1 sm:flex">
                  <span
                    className={`rounded-md px-2 py-1 text-[10px] ${
                      statusStyles[activity.status]
                    }`}
                  >
                    {statusLabels[activity.status]}
                  </span>
                  <span
                    className={`text-[10px] ${
                      activity.priority === "urgente"
                        ? "text-red-400"
                        : "text-slate-500"
                    }`}
                  >
                    {priorityLabels[activity.priority ?? "media"]}
                  </span>
                </div>

                <ChevronRight
                  size={17}
                  className="shrink-0 text-slate-600"
                />
              </button>
            ))}
          </div>
        )}
      </section>

      {/* MODAL: NOVO MÓDULO */}
      {showSubjectModal && (
        <Modal
          title="Novo módulo"
          onClose={() => setShowSubjectModal(false)}
        >
          <form onSubmit={handleCreateSubject} className="space-y-4">
            <FormField label="Nome do módulo">
              <input
                required
                autoFocus
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                placeholder="Ex.: Doenças II"
                className="form-input"
              />
            </FormField>

            <FormField label="Descrição (opcional)">
              <textarea
                value={subjectDescription}
                onChange={(e) => setSubjectDescription(e.target.value)}
                placeholder="Informações sobre o módulo..."
                rows={3}
                className="form-input resize-none"
              />
            </FormField>

            <FormField label="Cor do módulo">
              <input
                type="color"
                value={subjectColor}
                onChange={(e) => setSubjectColor(e.target.value)}
                className="h-11 w-full cursor-pointer rounded-lg border border-white/10 bg-[#151923] p-1"
              />
            </FormField>

            {actionError && <ErrorMessage>{actionError}</ErrorMessage>}

            <ModalActions
              onCancel={() => setShowSubjectModal(false)}
              saving={saving}
              submitLabel="Criar módulo"
            />
          </form>
        </Modal>
      )}

      {/* MODAL: NOVA / EDITAR ATIVIDADE */}
      {showActivityModal && (
        <Modal
          title={editingActivity ? "Editar atividade" : "Nova atividade"}
          onClose={() => {
            setShowActivityModal(false);
            resetActivityForm();
          }}
        >
          <form onSubmit={handleSaveActivity} className="space-y-4">
            <FormField label="Título">
              <input
                required
                autoFocus
                value={activityTitle}
                onChange={(e) => setActivityTitle(e.target.value)}
                placeholder="Ex.: Prova integrada"
                className="form-input"
              />
            </FormField>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormField label="Módulo">
                <select
                  value={activitySubject}
                  onChange={(e) => setActivitySubject(e.target.value)}
                  className="form-input"
                >
                  <option value="">Sem módulo</option>
                  {activeSubjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Tipo">
                <select
                  value={activityType}
                  onChange={(e) =>
                    setActivityType(e.target.value as ActivityType)
                  }
                  className="form-input"
                >
                  {Object.entries(activityLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <FormField label="Descrição">
              <textarea
                value={activityDescription}
                onChange={(e) => setActivityDescription(e.target.value)}
                placeholder="Detalhes da atividade..."
                rows={3}
                className="form-input resize-none"
              />
            </FormField>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormField label="Prazo">
                <input
                  type="datetime-local"
                  value={activityDueAt}
                  onChange={(e) => setActivityDueAt(e.target.value)}
                  className="form-input"
                />
              </FormField>

              <FormField label="Prioridade">
                <select
                  value={activityPriority}
                  onChange={(e) =>
                    setActivityPriority(
                      e.target.value as ActivityPriority
                    )
                  }
                  className="form-input"
                >
                  {Object.entries(priorityLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormField label="Status">
                <select
                  value={activityStatus}
                  onChange={(e) =>
                    setActivityStatus(e.target.value as ActivityStatus)
                  }
                  className="form-input"
                >
                  {Object.entries(statusLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Tempo estimado (minutos)">
                <input
                  type="number"
                  min="1"
                  value={activityEstimate}
                  onChange={(e) => setActivityEstimate(e.target.value)}
                  placeholder="Ex.: 120"
                  className="form-input"
                />
              </FormField>
            </div>

            <FormField label="Anotações">
              <textarea
                value={activityNotes}
                onChange={(e) => setActivityNotes(e.target.value)}
                placeholder="Anotações pessoais..."
                rows={2}
                className="form-input resize-none"
              />
            </FormField>

            {actionError && <ErrorMessage>{actionError}</ErrorMessage>}

            <ModalActions
              onCancel={() => {
                setShowActivityModal(false);
                resetActivityForm();
              }}
              saving={saving}
              submitLabel={editingActivity ? "Salvar alterações" : "Criar atividade"}
            />
          </form>
        </Modal>
      )}

      {/* MODAL: DETALHES E CHECKLIST */}
      {selectedActivity && (
        <Modal
          title="Detalhes da atividade"
          onClose={() => setSelectedActivity(null)}
        >
          {(() => {
            const currentActivity = activities.find(
              (activity) => activity.id === selectedActivity.id
            );

            if (!currentActivity) return null;

            const activityTopics = getActivityTopics(currentActivity.id);
            const completedTopics = activityTopics.filter(
              (topic) => topic.is_completed
            ).length;

            const topicProgress =
              activityTopics.length > 0
                ? Math.round(
                    (completedTopics / activityTopics.length) * 100
                  )
                : 0;

            return (
              <div className="space-y-5">
                <div>
                  <div className="mb-2 flex flex-wrap gap-2">
                    <span className="rounded-lg bg-violet-500/10 px-2 py-1 text-xs text-violet-300">
                      {activityLabels[currentActivity.activity_type]}
                    </span>
                    <span
                      className={`rounded-lg px-2 py-1 text-xs ${
                        statusStyles[currentActivity.status]
                      }`}
                    >
                      {statusLabels[currentActivity.status]}
                    </span>
                    <span
                      className={`rounded-lg border px-2 py-1 text-xs ${
                        priorityStyles[currentActivity.priority ?? "media"]
                      }`}
                    >
                      {priorityLabels[currentActivity.priority ?? "media"]}
                    </span>
                  </div>

                  <h3 className="text-xl font-semibold text-white">
                    {currentActivity.title}
                  </h3>

                  <p className="mt-1 text-sm text-slate-500">
                    {getSubjectName(currentActivity.subject_id)}
                  </p>
                </div>

                {currentActivity.description && (
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-300">
                    {currentActivity.description}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-white/[0.04] p-3">
                    <p className="text-xs text-slate-500">Prazo</p>
                    <p className="mt-1 text-sm text-slate-200">
                      {formatDate(currentActivity.due_at)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/[0.04] p-3">
                    <p className="text-xs text-slate-500">Tempo estimado</p>
                    <p className="mt-1 text-sm text-slate-200">
                      {currentActivity.estimated_minutes
                        ? `${currentActivity.estimated_minutes} min`
                        : "Não definido"}
                    </p>
                  </div>
                </div>

                {currentActivity.notes && (
                  <div className="rounded-xl border border-white/[0.06] p-3">
                    <p className="mb-1 text-xs font-medium text-slate-400">
                      Anotações
                    </p>
                    <p className="whitespace-pre-wrap text-sm text-slate-300">
                      {currentActivity.notes}
                    </p>
                  </div>
                )}

                <div className="border-t border-white/[0.08] pt-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-white">
                        Conteúdos para estudar
                      </h4>
                      <p className="mt-1 text-xs text-slate-500">
                        {completedTopics} de {activityTopics.length} concluídos
                      </p>
                    </div>
                    <span className="text-sm font-medium text-violet-300">
                      {topicProgress}%
                    </span>
                  </div>

                  <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-violet-500 transition-all"
                      style={{ width: `${topicProgress}%` }}
                    />
                  </div>

                  <div className="space-y-2">
                    {activityTopics.map((topic) => (
                      <div
                        key={topic.id}
                        className="flex items-center gap-2 rounded-lg bg-white/[0.035] p-3"
                      >
                        <button
                          onClick={() =>
                            handleToggleTopic(
                              topic.id,
                              !topic.is_completed
                            )
                          }
                          className="shrink-0 text-violet-400"
                          title="Alterar conclusão"
                        >
                          {topic.is_completed ? (
                            <CheckCircle2 size={19} />
                          ) : (
                            <Circle size={19} />
                          )}
                        </button>

                        <span
                          className={`flex-1 text-sm ${
                            topic.is_completed
                              ? "text-slate-500 line-through"
                              : "text-slate-200"
                          }`}
                        >
                          {topic.title}
                        </span>

                        <button
                          onClick={() => handleDeleteTopic(topic.id)}
                          className="text-slate-600 transition hover:text-red-400"
                          title="Excluir conteúdo"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))}

                    {activityTopics.length === 0 && (
                      <p className="rounded-lg bg-white/[0.03] p-3 text-sm text-slate-500">
                        Nenhum conteúdo adicionado ainda.
                      </p>
                    )}
                  </div>

                  <div className="mt-3 flex gap-2">
                    <input
                      value={newTopic}
                      onChange={(e) => setNewTopic(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void handleAddTopic();
                        }
                      }}
                      placeholder="Adicionar conteúdo..."
                      className="form-input min-w-0 flex-1"
                    />
                    <button
                      onClick={handleAddTopic}
                      disabled={!newTopic.trim()}
                      className="rounded-xl bg-violet-600 px-3 text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap justify-between gap-2 border-t border-white/[0.08] pt-4">
                  <button
                    onClick={() => handleDeleteActivity(currentActivity)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-red-400 transition hover:bg-red-500/10"
                  >
                    <Trash2 size={16} />
                    Excluir
                  </button>

                  <button
                    onClick={() => openEditActivity(currentActivity)}
                    className="flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-violet-500"
                  >
                    Editar atividade
                  </button>
                </div>
              </div>
            );
          })()}
        </Modal>
      )}
    </div>
  );
}

function MetricCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color: "violet" | "blue" | "emerald" | "amber";
}) {
  const colors = {
    violet: "bg-violet-500/10 text-violet-400",
    blue: "bg-blue-500/10 text-blue-400",
    emerald: "bg-emerald-500/10 text-emerald-400",
    amber: "bg-amber-500/10 text-amber-400",
  };

  return (
    <div className="rounded-2xl border border-white/[0.07] bg-[#151923] p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-500">{label}</span>
        <div className={`rounded-lg p-2 ${colors[color]}`}>{icon}</div>
      </div>
      <p className="mt-3 text-2xl font-semibold text-white">{value}</p>
    </div>
  );
}

function FilterButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 rounded-lg px-3 py-2 text-xs transition ${
        active
          ? "bg-violet-600 text-white"
          : "border border-white/[0.07] bg-white/[0.03] text-slate-400 hover:bg-white/[0.07]"
      }`}
    >
      {children}
    </button>
  );
}

function EmptyState({
  title,
  description,
  action,
  onClick,
}: {
  title: string;
  description: string;
  action: string;
  onClick: () => void;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-5 py-8 text-center">
      <BookOpen size={25} className="mx-auto text-slate-600" />
      <h3 className="mt-3 text-sm font-medium text-slate-300">{title}</h3>
      <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
        {description}
      </p>
      <button
        onClick={onClick}
        className="mt-4 rounded-lg bg-violet-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-violet-500"
      >
        {action}
      </button>
    </div>
  );
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/10 bg-[#11151f] p-5 shadow-2xl sm:p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">{title}</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 transition hover:bg-white/10 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function FormField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-xs font-medium text-slate-400">{label}</span>
      {children}
    </label>
  );
}

function ModalActions({
  onCancel,
  saving,
  submitLabel,
}: {
  onCancel: () => void;
  saving: boolean;
  submitLabel: string;
}) {
  return (
    <div className="flex justify-end gap-2 border-t border-white/[0.08] pt-4">
      <button
        type="button"
        onClick={onCancel}
        className="rounded-xl border border-white/10 px-4 py-2.5 text-sm text-slate-300 transition hover:bg-white/5"
      >
        Cancelar
      </button>
      <button
        type="submit"
        disabled={saving}
        className="rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-violet-500 disabled:opacity-50"
      >
        {saving ? "Salvando..." : submitLabel}
      </button>
    </div>
  );
}

function ErrorMessage({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300">
      {children}
    </p>
  );
}
