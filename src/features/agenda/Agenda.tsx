
import { useEffect, useState } from "react";
import {
  CalendarDays,
  Plus,
  MapPin,
  Clock3,
  Pencil,
  Trash2,
  X,
  RefreshCw,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

type EventCategory =
  | "faculdade"
  | "pessoal"
  | "saude"
  | "atividade"
  | "outro";

interface AgendaEvent {
  id: string;
  title: string;
  description: string | null;
  category: EventCategory;
  location: string | null;
  start_at: string;
  end_at: string;
  all_day: boolean;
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
}[] = [
  { value: "faculdade", label: "Faculdade" },
  { value: "pessoal", label: "Pessoal" },
  { value: "saude", label: "Saúde" },
  { value: "atividade", label: "Atividade" },
  { value: "outro", label: "Outro" },
];

const categoryStyles: Record<EventCategory, string> = {
  faculdade: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  pessoal: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  saude: "bg-pink-500/10 text-pink-400 border-pink-500/20",
  atividade: "bg-green-500/10 text-green-400 border-green-500/20",
  outro: "bg-gray-500/10 text-gray-400 border-gray-500/20",
};

function toLocalInputValue(value: string) {
  const date = new Date(value);
  const localDate = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  );

  return localDate.toISOString().slice(0, 16);
}

function createEmptyForm(): EventForm {
  const now = new Date();
  now.setSeconds(0, 0);

  const start = new Date(now);
  start.setMinutes(Math.ceil(start.getMinutes() / 30) * 30);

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

export default function Agenda() {
  const [events, setEvents] = useState<AgendaEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<EventForm>(createEmptyForm);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function loadEvents() {
    setLoading(true);
    setErrorMessage("");

    const { data, error } = await supabase
      .from("agenda_events")
      .select(
        "id, title, description, category, location, start_at, end_at, all_day"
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

  function openNewForm() {
    setEditingId(null);
    setForm(createEmptyForm());
    setErrorMessage("");
    setSuccessMessage("");
    setShowForm(true);
  }

  function openEditForm(event: AgendaEvent) {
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

  const groupedEvents = events.reduce<
    Record<string, AgendaEvent[]>
  >((groups, event) => {
    const date = new Date(event.start_at);
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

    if (!groups[key]) {
      groups[key] = [];
    }

    groups[key].push(event);
    return groups;
  }, {});

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-primary">
            ORGANIZAÇÃO PESSOAL
          </p>

          <h2 className="mt-1 text-2xl font-bold text-foreground">
            Minha agenda
          </h2>

          <p className="mt-2 text-sm text-muted">
            Organize seus compromissos e acompanhe seus horários.
          </p>
        </div>

        <button
          onClick={openNewForm}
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
                    <option
                      key={category.value}
                      value={category.value}
                    >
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

      <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-foreground">
              Compromissos cadastrados
            </h3>

            <p className="mt-1 text-xs text-muted">
              {events.length}{" "}
              {events.length === 1 ? "compromisso" : "compromissos"}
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
          <div className="py-12 text-center text-sm text-muted">
            Carregando compromissos...
          </div>
        ) : events.length === 0 ? (
          <div className="flex flex-col items-center py-12 text-center">
            <div className="mb-4 rounded-2xl bg-background p-4 text-primary">
              <CalendarDays size={30} />
            </div>

            <h4 className="font-medium text-foreground">
              Sua agenda está vazia
            </h4>

            <p className="mt-2 max-w-sm text-sm text-muted">
              Cadastre seu primeiro compromisso para começar a organizar
              seus horários.
            </p>

            <button
              onClick={openNewForm}
              className="mt-5 text-sm font-semibold text-primary hover:underline"
            >
              + Adicionar compromisso
            </button>
          </div>
        ) : (
          <div className="space-y-7">
            {Object.entries(groupedEvents).map(([dateKey, dayEvents]) => (
              <div key={dateKey}>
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
                            {formatTime(event.start_at)}
                          </p>

                          <p className="text-xs text-muted">
                            até {formatTime(event.end_at)}
                          </p>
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
                          {categories.find(
                            (category) =>
                              category.value === event.category
                          )?.label ?? "Outro"}
                        </span>
                      </div>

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
