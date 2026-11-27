
import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Plus,
  MapPin,
  Clock3,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  CalendarRange,
  Calendar,
  Filter,
  Check,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

type EventCategory =
  | "faculdade"
  | "pessoal"
  | "saude"
  | "atividade"
  | "viagem"
  | "outro";

type CalendarView = "month" | "week";

interface AgendaEvent {
  id: string;
  title: string;
  description: string | null;
  category: EventCategory;
  location: string | null;
  start_at: string;
  end_at: string;
  all_day: boolean;
  academic_activity_id: string | null;
}

interface EventForm {
  title: string;
  description: string;
  category: EventCategory;
  location: string;
  start_at: string;
  end_at: string;
}

const categories: {
  value: EventCategory;
  label: string;
  color: string;
  dot: string;
}[] = [
  {
    value: "faculdade",
    label: "Faculdade",
    color: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    dot: "bg-blue-400",
  },
  {
    value: "pessoal",
    label: "Pessoal",
    color: "bg-purple-500/10 text-purple-400 border-purple-500/20",
    dot: "bg-purple-400",
  },
  {
    value: "saude",
    label: "Saúde",
    color: "bg-pink-500/10 text-pink-400 border-pink-500/20",
    dot: "bg-pink-400",
  },
  {
    value: "atividade",
    label: "Atividade",
    color: "bg-green-500/10 text-green-400 border-green-500/20",
    dot: "bg-green-400",
  },
  {
    value: "viagem",
    label: "Viagem",
    color: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
    dot: "bg-yellow-400",
  },
  {
    value: "outro",
    label: "Outro",
    color: "bg-gray-500/10 text-gray-400 border-gray-500/20",
    dot: "bg-gray-400",
  },
];

const categoryStyles: Record<EventCategory, string> = {
  faculdade: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  pessoal: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  saude: "bg-pink-500/10 text-pink-400 border-pink-500/20",
  atividade: "bg-green-500/10 text-green-400 border-green-500/20",
  viagem: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  outro: "bg-gray-500/10 text-gray-400 border-gray-500/20",
};

const weekDays = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

function dateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function startOfWeek(date: Date) {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);

  const day = result.getDay();
  const difference = day === 0 ? -6 : 1 - day;

  result.setDate(result.getDate() + difference);
  return result;
}

function getMonthCalendarDays(date: Date) {
  const firstDay = new Date(
    date.getFullYear(),
    date.getMonth(),
    1
  );

  const calendarStart = startOfWeek(firstDay);

  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(calendarStart);
    day.setDate(calendarStart.getDate() + index);
    return day;
  });
}

function getWeekDays(date: Date) {
  const monday = startOfWeek(date);

  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + index);
    return day;
  });
}

function toLocalInputValue(value: string) {
  const date = new Date(value);
  const localDate = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  );

  return localDate.toISOString().slice(0, 16);
}

function createEmptyForm(referenceDate = new Date()): EventForm {
  const now = new Date();
  now.setSeconds(0, 0);

  const start = new Date(referenceDate);

  const isToday = dateKey(referenceDate) === dateKey(now);

  if (isToday) {
    start.setHours(now.getHours());
    start.setMinutes(Math.ceil(now.getMinutes() / 30) * 30);

    if (start.getMinutes() === 60) {
      start.setHours(start.getHours() + 1);
      start.setMinutes(0);
    }
  } else {
    start.setHours(9, 0, 0, 0);
  }

  const end = new Date(start);
  end.setHours(end.getHours() + 1);

  return {
    title: "",
    description: "",
    category: "pessoal",
    location: "",
    start_at: toLocalInputValue(start.toISOString()),
    end_at: toLocalInputValue(end.toISOString()),
  };
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(value));
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatMonth(date: Date) {
  return new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatShortDate(date: Date) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
  }).format(date);
}

function getCategoryLabel(category: EventCategory) {
  return (
    categories.find((item) => item.value === category)?.label ?? "Outro"
  );
}

export default function Agenda() {
  const [events, setEvents] = useState<AgendaEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState<EventForm>(createEmptyForm);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [currentDate, setCurrentDate] = useState(new Date());
  const [calendarView, setCalendarView] =
    useState<CalendarView>("month");

  const [filters, setFilters] = useState<
    Record<EventCategory, boolean>
  >({
    faculdade: true,
    pessoal: true,
    saude: true,
    atividade: true,
    viagem: true,
    outro: true,
  });

  async function loadEvents() {
    setLoading(true);
    setErrorMessage("");

    const { data, error } = await supabase
      .from("agenda_events")
      .select(
        "id, title, description, category, location, start_at, end_at, all_day, academic_activity_id"
      )
      .order("start_at", { ascending: true });

    if (error) {
      console.error("Erro ao carregar agenda:", error);
      setErrorMessage("Não foi possível carregar seus compromissos.");
      setLoading(false);
      return;
    }

    setEvents((data ?? []) as AgendaEvent[]);
    setLoading(false);
  }

  useEffect(() => {
    loadEvents();
  }, []);

  const visibleEvents = useMemo(
    () => events.filter((event) => filters[event.category]),
    [events, filters]
  );

  const monthDays = useMemo(
    () => getMonthCalendarDays(currentDate),
    [currentDate]
  );

  const weekDaysDates = useMemo(
    () => getWeekDays(currentDate),
    [currentDate]
  );

  function getEventsForDay(date: Date) {
    const key = dateKey(date);

    return visibleEvents.filter(
      (event) => dateKey(new Date(event.start_at)) === key
    );
  }

  function openNewForm(referenceDate = new Date()) {
    setEditingId(null);
    setForm(createEmptyForm(referenceDate));
    setErrorMessage("");
    setSuccessMessage("");
    setShowForm(true);
  }

function openEditForm(event: AgendaEvent) {
  if (event.academic_activity_id) {
    setErrorMessage(
      "Esta atividade é gerenciada pelo módulo Faculdade. Edite-a por lá."
    );
    return;
  }

  setEditingId(event.id);

  setForm({
    title: event.title,
    description: event.description ?? "",
    category: event.category,
    location: event.location ?? "",
    start_at: toLocalInputValue(event.start_at),
    end_at: toLocalInputValue(event.end_at),
  });

  setErrorMessage("");
  setSuccessMessage("");
  setShowForm(true);
}

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(createEmptyForm());
    setErrorMessage("");
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    if (new Date(form.end_at) <= new Date(form.start_at)) {
      setErrorMessage(
        "O horário de término precisa ser posterior ao início."
      );
      return;
    }

    setSaving(true);

    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      category: form.category,
      location: form.location.trim() || null,
      start_at: new Date(form.start_at).toISOString(),
      end_at: new Date(form.end_at).toISOString(),
    };

    const result = editingId
      ? await supabase
          .from("agenda_events")
          .update(payload)
          .eq("id", editingId)
      : await supabase
          .from("agenda_events")
          .insert(payload);

    if (result.error) {
      console.error("Erro ao salvar compromisso:", result.error);
      setErrorMessage("Não foi possível salvar o compromisso.");
      setSaving(false);
      return;
    }

    setSuccessMessage(
      editingId
        ? "Compromisso atualizado!"
        : "Compromisso cadastrado!"
    );

    setSaving(false);
    setShowForm(false);
    setEditingId(null);
    setForm(createEmptyForm());

    await loadEvents();
  }

async function handleDelete(id: string) {
  const selectedEvent = events.find((event) => event.id === id);

  if (selectedEvent?.academic_activity_id) {
    setErrorMessage(
      "Esta atividade é gerenciada pelo módulo Faculdade. Exclua-a por lá."
    );
    return;
  }

  const confirmed = window.confirm(
    "Tem certeza de que deseja excluir este compromisso?"
  );

  if (!confirmed) return;

  setErrorMessage("");
  setSuccessMessage("");

  const { error } = await supabase
    .from("agenda_events")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Erro ao excluir compromisso:", error);
    setErrorMessage("Não foi possível excluir o compromisso.");
    return;
  }

  setSuccessMessage("Compromisso excluído.");
  await loadEvents();
}

  function toggleFilter(category: EventCategory) {
    setFilters((previous) => ({
      ...previous,
      [category]: !previous[category],
    }));
  }

  function navigateCalendar(direction: number) {
    setCurrentDate((previous) => {
      const next = new Date(previous);

      if (calendarView === "month") {
        next.setMonth(next.getMonth() + direction);
      } else {
        next.setDate(next.getDate() + direction * 7);
      }

      return next;
    });
  }

  function goToToday() {
    setCurrentDate(new Date());
  }

  const calendarTitle =
    calendarView === "month"
      ? formatMonth(currentDate)
      : (() => {
          const first = weekDaysDates[0];
          const last = weekDaysDates[6];

          if (
            first.getMonth() === last.getMonth() &&
            first.getFullYear() === last.getFullYear()
          ) {
            return `${formatShortDate(first)} – ${formatShortDate(last)} de ${formatMonth(first)}`;
          }

          return `${formatShortDate(first)} – ${formatShortDate(last)}`;
        })();

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-primary">
            ORGANIZAÇÃO PESSOAL
          </p>

          <h2 className="mt-1 text-2xl font-bold text-foreground">
            Minha agenda
          </h2>

          <p className="mt-2 text-sm text-muted">
            Visualize sua rotina e organize seus compromissos.
          </p>
        </div>

        <button
          onClick={() => openNewForm()}
          className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
        >
          <Plus size={18} />
          Novo compromisso
        </button>
      </section>

      {errorMessage && !showForm && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div className="rounded-xl border border-green-500/20 bg-green-500/10 p-3 text-sm text-green-400">
          {successMessage}
        </div>
      )}

      {/* Formulário */}
      {showForm && (
        <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-foreground">
                {editingId ? "Editar compromisso" : "Novo compromisso"}
              </h3>

              <p className="mt-1 text-xs text-muted">
                Preencha as informações do evento.
              </p>
            </div>

            <button
              onClick={closeForm}
              className="rounded-lg p-2 text-muted hover:bg-background hover:text-foreground"
              aria-label="Fechar formulário"
            >
              <X size={19} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">
                Título *
              </label>

              <input
                required
                maxLength={150}
                value={form.title}
                onChange={(event) =>
                  setForm({ ...form, title: event.target.value })
                }
                placeholder="Ex.: Aula de Semiologia"
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">
                  Categoria
                </label>

                <select
                  value={form.category}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      category: event.target.value as EventCategory,
                    })
                  }
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                >
                  {categories.map((category) => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">
                  Local
                </label>

                <input
                  value={form.location}
                  onChange={(event) =>
                    setForm({ ...form, location: event.target.value })
                  }
                  placeholder="Ex.: UPE"
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">
                  Início *
                </label>

                <input
                  type="datetime-local"
                  required
                  value={form.start_at}
                  onChange={(event) =>
                    setForm({ ...form, start_at: event.target.value })
                  }
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">
                  Término *
                </label>

                <input
                  type="datetime-local"
                  required
                  value={form.end_at}
                  onChange={(event) =>
                    setForm({ ...form, end_at: event.target.value })
                  }
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">
                Descrição
              </label>

              <textarea
                rows={3}
                value={form.description}
                onChange={(event) =>
                  setForm({
                    ...form,
                    description: event.target.value,
                  })
                }
                placeholder="Informações adicionais..."
                className="w-full resize-y rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
              />
            </div>

            {errorMessage && (
              <p className="text-sm text-red-400">{errorMessage}</p>
            )}

            <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeForm}
                className="rounded-xl border border-border px-4 py-3 text-sm font-medium text-muted hover:bg-background"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                {saving
                  ? "Salvando..."
                  : editingId
                    ? "Salvar alterações"
                    : "Cadastrar compromisso"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Calendário */}
      <section className="rounded-2xl border border-border bg-surface p-4 sm:p-6">
        {/* Controles do calendário */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
                <CalendarDays size={20} />
              </div>

              <div>
                <h3 className="font-semibold capitalize text-foreground">
                  {calendarTitle}
                </h3>

                <p className="text-xs text-muted">
                  {visibleEvents.length}{" "}
                  {visibleEvents.length === 1
                    ? "compromisso visível"
                    : "compromissos visíveis"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={goToToday}
                className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-background"
              >
                Hoje
              </button>

              <div className="flex items-center rounded-lg border border-border">
                <button
                  onClick={() => navigateCalendar(-1)}
                  title="Período anterior"
                  className="rounded-l-lg p-2 text-muted hover:bg-background hover:text-foreground"
                >
                  <ChevronLeft size={18} />
                </button>

                <button
                  onClick={() => navigateCalendar(1)}
                  title="Próximo período"
                  className="rounded-r-lg border-l border-border p-2 text-muted hover:bg-background hover:text-foreground"
                >
                  <ChevronRight size={18} />
                </button>
              </div>

              <div className="flex rounded-lg border border-border p-1">
                <button
                  onClick={() => setCalendarView("month")}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                    calendarView === "month"
                      ? "bg-primary text-white"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  <Calendar size={14} />
                  Mês
                </button>

                <button
                  onClick={() => setCalendarView("week")}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                    calendarView === "week"
                      ? "bg-primary text-white"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  <CalendarRange size={14} />
                  Semana
                </button>
              </div>
            </div>
          </div>

          {/* Filtros */}
          <div className="rounded-xl border border-border bg-background/50 p-3">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <Filter size={15} className="text-muted" />
                Filtros do calendário
              </div>

              <span className="text-[11px] text-muted">
                {activeFilterCount} de {categories.length} categorias ativas
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {categories.map((category) => {
                const active = filters[category.value];

                return (
                  <button
                    key={category.value}
                    onClick={() => toggleFilter(category.value)}
                    aria-pressed={active}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-all ${
                      active
                        ? category.color
                        : "border-border bg-surface text-muted opacity-50"
                    }`}
                  >
                    {active ? (
                      <span className={`h-2 w-2 rounded-full ${category.dot}`} />
                    ) : (
                      <span className="h-2 w-2 rounded-full border border-current" />
                    )}

                    {category.label}

                    {active && <Check size={13} />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-muted">
            Carregando calendário...
          </div>
        ) : (
          <>
            {/* Visualização mensal */}
            {calendarView === "month" && (
              <div className="mt-6 overflow-x-auto">
                <div className="min-w-[650px]">
                  <div className="grid grid-cols-7 border-b border-border pb-3">
                    {weekDays.map((day) => (
                      <div
                        key={day}
                        className="text-center text-xs font-semibold text-muted"
                      >
                        {day}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7">
                    {monthDays.map((day) => {
                      const dayEvents = getEventsForDay(day);
                      const isCurrentMonth =
                        day.getMonth() === currentDate.getMonth();
                      const isToday = dateKey(day) === dateKey(new Date());

                      return (
                        <div
                          key={dateKey(day)}
                          className={`min-h-[112px] border-b border-r border-border p-1.5 transition-colors sm:min-h-[130px] sm:p-2 ${
                            !isCurrentMonth ? "opacity-35" : ""
                          }`}
                        >
                          <button
                            onClick={() => openNewForm(day)}
                            title={`Adicionar compromisso em ${formatShortDate(day)}`}
                            className={`mb-2 flex h-7 w-7 items-center justify-center rounded-full text-xs font-medium transition-colors hover:bg-primary/20 ${
                              isToday
                                ? "bg-primary font-bold text-white"
                                : "text-foreground"
                            }`}
                          >
                            {day.getDate()}
                          </button>

                          <div className="space-y-1">
                            {dayEvents.slice(0, 3).map((event) => (
                            <button
                              key={event.id}
                              onClick={() => openEditForm(event)}
                              title={
                                event.academic_activity_id
                                  ? `${event.title} — Gerenciada pela Faculdade`
                                  : `${event.title} — ${
                                      event.all_day
                                        ? "Dia inteiro"
                                        : formatTime(event.start_at)
                                    }`
                              }
                              className={`block w-full truncate rounded-md border px-1.5 py-1 text-left text-[10px] font-medium transition-opacity hover:opacity-70 sm:text-[11px] ${
                                categoryStyles[event.category]
                              } ${
                                event.academic_activity_id ? "cursor-default" : ""
                              }`}
                            >
                              <span className="hidden sm:inline">
                                {event.all_day
                                  ? "Dia inteiro · "
                                  : `${formatTime(event.start_at)} `}
                              </span>
                              {event.title}
                            </button>
                          ))}

                            {dayEvents.length > 3 && (
                              <p className="px-1 text-[10px] font-medium text-muted">
                                +{dayEvents.length - 3} mais
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Visualização semanal */}
            {calendarView === "week" && (
              <div className="mt-6 overflow-x-auto">
                <div className="grid min-w-[850px] grid-cols-7">
                  {weekDaysDates.map((day, index) => {
                    const dayEvents = getEventsForDay(day);
                    const isToday = dateKey(day) === dateKey(new Date());

                    return (
                      <div
                        key={dateKey(day)}
                        className={`min-h-[350px] border-b border-r border-border ${
                          index === 0 ? "border-l" : ""
                        }`}
                      >
                        <button
                          onClick={() => openNewForm(day)}
                          className={`flex w-full flex-col items-center gap-1 border-b border-border px-2 py-3 transition-colors hover:bg-background ${
                            isToday ? "bg-primary/5" : ""
                          }`}
                        >
                          <span className="text-[11px] font-medium text-muted">
                            {weekDays[index]}
                          </span>

                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold ${
                              isToday
                                ? "bg-primary text-white"
                                : "text-foreground"
                            }`}
                          >
                            {day.getDate()}
                          </span>
                        </button>

                        <div className="space-y-2 p-2">
                          {dayEvents.length === 0 ? (
                            <p className="py-5 text-center text-[10px] text-muted">
                              Sem compromissos
                            </p>
                          ) : (
                            dayEvents.map((event) => (
                              <button
                                key={event.id}
                                onClick={() => openEditForm(event)}
                                className={`block w-full rounded-lg border p-2 text-left transition-opacity hover:opacity-70 ${
                                  categoryStyles[event.category]
                                }`}
                              >
                                <p className="mb-1 text-[10px] font-semibold">
                                  {event.all_day
                                    ? "Dia inteiro"
                                    : formatTime(event.start_at)}
                                </p>

                                <p className="break-words text-xs font-medium">
                                  {event.title}
                                </p>

                                {event.location && (
                                  <p className="mt-1 truncate text-[10px] opacity-75">
                                    {event.location}
                                  </p>
                                )}
                              </button>
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {/* Lista de compromissos */}
      <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-foreground">
              Compromissos cadastrados
            </h3>

            <p className="mt-1 text-xs text-muted">
              {visibleEvents.length}{" "}
              {visibleEvents.length === 1
                ? "compromisso exibido"
                : "compromissos exibidos"}{" "}
              pelos filtros atuais
            </p>
          </div>

          <button
            onClick={loadEvents}
            disabled={loading}
            title="Atualizar agenda"
            className="rounded-lg p-2 text-muted hover:bg-background hover:text-foreground disabled:opacity-50"
          >
            <RefreshCw
              size={18}
              className={loading ? "animate-spin" : ""}
            />
          </button>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-muted">
            Carregando compromissos...
          </div>
        ) : visibleEvents.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-center">
            <div className="mb-4 rounded-2xl bg-background p-4 text-primary">
              <CalendarDays size={28} />
            </div>

            <h4 className="font-medium text-foreground">
              Nenhum compromisso encontrado
            </h4>

            <p className="mt-2 max-w-sm text-sm text-muted">
              Não há compromissos nas categorias selecionadas. Você pode
              alterar os filtros ou cadastrar um novo evento.
            </p>

            <button
              onClick={() => openNewForm()}
              className="mt-5 text-sm font-semibold text-primary hover:underline"
            >
              + Adicionar compromisso
            </button>
          </div>
        ) : (
          <div className="space-y-7">
            {Object.entries(
              visibleEvents.reduce<Record<string, AgendaEvent[]>>(
                (groups, event) => {
                  const key = dateKey(new Date(event.start_at));

                  if (!groups[key]) groups[key] = [];
                  groups[key].push(event);

                  return groups;
                },
                {}
              )
            ).map(([key, dayEvents]) => (
              <div key={key}>
                <h4 className="mb-4 border-b border-border pb-2 text-sm font-semibold capitalize text-foreground">
                  {formatDate(dayEvents[0].start_at)}
                </h4>

                <div className="space-y-3">
                  {dayEvents.map((event) => (
                    <article
                      key={event.id}
                      className="flex flex-col gap-4 rounded-xl bg-background/70 p-4 sm:flex-row"
                    >
                      <div className="flex shrink-0 items-start gap-2 sm:w-28 sm:flex-col sm:gap-1">
                        <Clock3 size={15} className="mt-0.5 text-primary" />

                        <div>
                          <p className="text-sm font-semibold text-foreground">
                            {event.all_day
                              ? "Dia inteiro"
                              : formatTime(event.start_at)}
                          </p>

                          {!event.all_day && (
                            <p className="text-xs text-muted">
                              até {formatTime(event.end_at)}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="min-w-0 flex-1">
                        <h5 className="font-medium text-foreground">
                          {event.title}
                        </h5>

                        {event.location && (
                          <p className="mt-2 flex items-center gap-1 text-xs text-muted">
                            <MapPin size={13} />
                            {event.location}
                          </p>
                        )}

                        {event.description && (
                          <p className="mt-2 whitespace-pre-wrap text-sm text-muted">
                            {event.description}
                          </p>
                        )}

                        <span
                          className={`mt-3 inline-flex rounded-md border px-2 py-1 text-[10px] font-semibold ${
                            categoryStyles[event.category]
                          }`}
                        >
                          {getCategoryLabel(event.category)}
                        </span>
                      </div>

                      {event.academic_activity_id ? (
                            <div className="self-start rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-2 text-xs font-medium text-blue-400">
                              Gerenciar na Faculdade
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 self-end sm:self-start">
                              <button
                                onClick={() => openEditForm(event)}
                                title="Editar compromisso"
                                className="rounded-lg border border-border p-2 text-muted hover:border-primary/30 hover:text-primary"
                              >
                                <Pencil size={16} />
                              </button>

                              <button
                                onClick={() => handleDelete(event.id)}
                                title="Excluir compromisso"
                                className="rounded-lg border border-border p-2 text-muted hover:border-red-500/30 hover:text-red-400"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          )}
                    </article>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
