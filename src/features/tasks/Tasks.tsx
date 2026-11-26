
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  Circle,
  Clock3,
  ListTodo,
  RefreshCw,
  AlertCircle,
  CalendarClock,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

type TaskStatus =
  | "pendente"
  | "em_andamento"
  | "concluida"
  | "cancelada";

type TaskPriority = "alta" | "media" | "baixa";

interface Task {
  id: string;
  title: string;
  description: string | null;
  category: string;
  priority: TaskPriority;
  status: TaskStatus;
  due_at: string | null;
  completed_at: string | null;
  created_at: string;
}

interface TaskForm {
  title: string;
  description: string;
  category: string;
  priority: TaskPriority;
  status: TaskStatus;
  due_at: string;
}

const statusOptions: {
  value: TaskStatus;
  label: string;
}[] = [
  { value: "pendente", label: "Pendente" },
  { value: "em_andamento", label: "Em andamento" },
  { value: "concluida", label: "Concluída" },
  { value: "cancelada", label: "Cancelada" },
];

const priorityOptions: {
  value: TaskPriority;
  label: string;
}[] = [
  { value: "alta", label: "Alta" },
  { value: "media", label: "Média" },
  { value: "baixa", label: "Baixa" },
];

const statusStyles: Record<TaskStatus, string> = {
  pendente: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  em_andamento: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  concluida: "bg-green-500/10 text-green-400 border-green-500/20",
  cancelada: "bg-gray-500/10 text-gray-400 border-gray-500/20",
};

const priorityStyles: Record<TaskPriority, string> = {
  alta: "bg-red-500/10 text-red-400",
  media: "bg-yellow-500/10 text-yellow-400",
  baixa: "bg-blue-500/10 text-blue-400",
};

const statusLabels: Record<TaskStatus, string> = {
  pendente: "Pendente",
  em_andamento: "Em andamento",
  concluida: "Concluída",
  cancelada: "Cancelada",
};

const priorityLabels: Record<TaskPriority, string> = {
  alta: "Alta",
  media: "Média",
  baixa: "Baixa",
};

const CATEGORY_OPTIONS = [
  { value: "faculdade", label: "Faculdade" },
  { value: "pessoal", label: "Pessoal" },
  { value: "financas", label: "Finanças" },
  { value: "esportes", label: "Esportes" },
  { value: "saude", label: "Saúde" },
  { value: "trabalho", label: "Trabalho" },
  { value: "projetos", label: "Projetos" },
  { value: "outros", label: "Outros" },
];

function toLocalInputValue(value: string | null) {
  if (!value) return "";

  const date = new Date(value);
  const localDate = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  );

  return localDate.toISOString().slice(0, 16);
}

function createEmptyForm(): TaskForm {
  return {
    title: "",
    description: "",
    category: "pessoal",
    priority: "media",
    status: "pendente",
    due_at: "",
  };
}

function formatDueDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export default function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState("todas"); 
  const [form, setForm] = useState<TaskForm>(createEmptyForm);
  const [statusFilter, setStatusFilter] = useState("todas");
  const [priorityFilter, setPriorityFilter] = useState("todas");

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function loadTasks() {
    setLoading(true);
    setErrorMessage("");

    const { data, error } = await supabase
      .from("tasks")
      .select(
        "id, title, description, category, priority, status, due_at, completed_at, created_at"
      )
      .order("due_at", {
        ascending: true,
        nullsFirst: false,
      })
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Erro ao carregar tarefas:", error);
      setErrorMessage("Não foi possível carregar suas tarefas.");
      setLoading(false);
      return;
    }

    setTasks((data ?? []) as Task[]);
    setLoading(false);
  }

  useEffect(() => {
    loadTasks();
  }, []);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesStatus =
        statusFilter === "todas" || task.status === statusFilter;

      const matchesPriority =
        priorityFilter === "todas" ||
        task.priority === priorityFilter;

      const matchesCategory =
        categoryFilter === "todas" || task.category === categoryFilter;

      return matchesStatus && matchesPriority && matchesCategory;
    });
  }, [tasks, statusFilter, priorityFilter, categoryFilter]);

  const pendingCount = tasks.filter(
    (task) => task.status === "pendente"
  ).length;

  const inProgressCount = tasks.filter(
    (task) => task.status === "em_andamento"
  ).length;

  const completedCount = tasks.filter(
    (task) => task.status === "concluida"
  ).length;

  const activeCount = pendingCount + inProgressCount;

  const progress = tasks.length
    ? Math.round((completedCount / tasks.length) * 100)
    : 0;

  function openNewForm() {
    setEditingId(null);
    setForm(createEmptyForm());
    setErrorMessage("");
    setSuccessMessage("");
    setShowForm(true);
  }

  function openEditForm(task: Task) {
    setEditingId(task.id);

    setForm({
      title: task.title,
      description: task.description ?? "",
      category: task.category,
      priority: task.priority,
      status: task.status,
      due_at: toLocalInputValue(task.due_at),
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    if (!form.title.trim()) {
      setErrorMessage("Informe um título para a tarefa.");
      return;
    }

    setSaving(true);

    const isCompleted = form.status === "concluida";

    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      category: form.category.trim() || "Pessoal",
      priority: form.priority,
      status: form.status,
      due_at: form.due_at
        ? new Date(form.due_at).toISOString()
        : null,
      completed_at: isCompleted
        ? new Date().toISOString()
        : null,
    };

    const result = editingId
      ? await supabase
          .from("tasks")
          .update(payload)
          .eq("id", editingId)
      : await supabase.from("tasks").insert(payload);

    if (result.error) {
      console.error("Erro ao salvar tarefa:", result.error);
      setErrorMessage("Não foi possível salvar a tarefa.");
      setSaving(false);
      return;
    }

    setSuccessMessage(
      editingId ? "Tarefa atualizada!" : "Tarefa cadastrada!"
    );

    setSaving(false);
    setShowForm(false);
    setEditingId(null);
    setForm(createEmptyForm());

    await loadTasks();
  }

  async function updateTaskStatus(
    task: Task,
    newStatus: TaskStatus
  ) {
    setErrorMessage("");
    setSuccessMessage("");

    const { error } = await supabase
      .from("tasks")
      .update({
        status: newStatus,
        completed_at:
          newStatus === "concluida"
            ? new Date().toISOString()
            : null,
      })
      .eq("id", task.id);

    if (error) {
      console.error("Erro ao atualizar status:", error);
      setErrorMessage("Não foi possível atualizar a tarefa.");
      return;
    }

    setSuccessMessage("Status da tarefa atualizado!");
    await loadTasks();
  }

  async function handleDelete(id: string) {
    const confirmed = window.confirm(
      "Tem certeza de que deseja excluir esta tarefa?"
    );

    if (!confirmed) return;

    setErrorMessage("");
    setSuccessMessage("");

    const { error } = await supabase
      .from("tasks")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Erro ao excluir tarefa:", error);
      setErrorMessage("Não foi possível excluir a tarefa.");
      return;
    }

    setSuccessMessage("Tarefa excluída.");
    await loadTasks();
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-primary">
            PRODUTIVIDADE PESSOAL
          </p>

          <h2 className="mt-1 text-2xl font-bold text-foreground">
            Minhas tarefas
          </h2>

          <p className="mt-2 text-sm text-muted">
            Organize suas atividades e acompanhe seu progresso.
          </p>
        </div>

        <button
          onClick={openNewForm}
          className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
        >
          <Plus size={18} />
          Nova tarefa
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

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted">Ativas</p>
            <ListTodo size={19} className="text-primary" />
          </div>
          <p className="mt-3 text-3xl font-bold text-foreground">
            {activeCount}
          </p>
          <p className="mt-1 text-xs text-muted">
            Pendentes e em andamento
          </p>
        </article>

        <article className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted">Pendentes</p>
            <Circle size={19} className="text-yellow-400" />
          </div>
          <p className="mt-3 text-3xl font-bold text-foreground">
            {pendingCount}
          </p>
          <p className="mt-1 text-xs text-muted">
            Aguardando execução
          </p>
        </article>

        <article className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted">Em andamento</p>
            <Clock3 size={19} className="text-blue-400" />
          </div>
          <p className="mt-3 text-3xl font-bold text-foreground">
            {inProgressCount}
          </p>
          <p className="mt-1 text-xs text-muted">
            Sendo executadas
          </p>
        </article>

        <article className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted">Concluídas</p>
            <CheckCircle2 size={19} className="text-success" />
          </div>
          <p className="mt-3 text-3xl font-bold text-foreground">
            {completedCount}
          </p>
          <p className="mt-1 text-xs text-muted">
            {progress}% do total de tarefas
          </p>
        </article>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Progresso geral
            </h3>
            <p className="mt-1 text-xs text-muted">
              Tarefas concluídas em relação ao total
            </p>
          </div>
          <span className="text-lg font-bold text-primary">
            {progress}%
          </span>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-background">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </section>

      {showForm && (
        <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-foreground">
                {editingId ? "Editar tarefa" : "Nova tarefa"}
              </h3>
              <p className="mt-1 text-xs text-muted">
                Defina o que precisa ser feito.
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
                placeholder="Ex.: Revisar semiologia abdominal"
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">
                    Categoria
                </label>

                <select
                    value={form.category}
                    onChange={(event) =>
                    setForm({ ...form, category: event.target.value })
                    }
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                >
                    {CATEGORY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                    ))}
                </select>
                </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">
                  Prioridade
                </label>
                <select
                  value={form.priority}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      priority: event.target.value as TaskPriority,
                    })
                  }
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                >
                  {priorityOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">
                  Status
                </label>
                <select
                  value={form.status}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      status: event.target.value as TaskStatus,
                    })
                  }
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                >
                  {statusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">
                Prazo
              </label>
              <input
                type="datetime-local"
                value={form.due_at}
                onChange={(event) =>
                  setForm({ ...form, due_at: event.target.value })
                }
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-foreground">
                Descrição
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
                placeholder="Detalhes ou observações..."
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
                    : "Cadastrar tarefa"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-semibold text-foreground">
              Lista de tarefas
            </h3>
            <p className="mt-1 text-xs text-muted">
              {filteredTasks.length} de {tasks.length} tarefas
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {/* Filtro de categoria */}
            <select
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
                className="rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground outline-none"
            >
                <option value="todas">Todas as categorias</option>

                {CATEGORY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                    {option.label}
                </option>
                ))}
            </select>

            {/* Filtro de status */}
            <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground outline-none"
            >
                <option value="todas">Todos os status</option>

                {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                    {option.label}
                </option>
                ))}
            </select>

            {/* Filtro de prioridade */}
            <select
                value={priorityFilter}
                onChange={(event) => setPriorityFilter(event.target.value)}
                className="rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground outline-none"
            >
                <option value="todas">Todas as prioridades</option>

                {priorityOptions.map((option) => (
                <option key={option.value} value={option.value}>
                    Prioridade {option.label.toLowerCase()}
                </option>
                ))}
            </select>

            {/* Atualizar tarefas */}
            <button
                onClick={loadTasks}
                disabled={loading}
                title="Atualizar tarefas"
                className="rounded-lg border border-border p-2 text-muted hover:text-foreground disabled:opacity-50"
            >
                <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
                />
            </button>
            </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-muted">
            Carregando tarefas...
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="flex flex-col items-center py-12 text-center">
            <div className="mb-4 rounded-2xl bg-background p-4 text-primary">
              <ListTodo size={30} />
            </div>

            <h4 className="font-medium text-foreground">
              Nenhuma tarefa encontrada
            </h4>

            <p className="mt-2 max-w-sm text-sm text-muted">
              Cadastre uma tarefa ou altere os filtros para visualizar
              outras atividades.
            </p>

            <button
              onClick={openNewForm}
              className="mt-5 text-sm font-semibold text-primary hover:underline"
            >
              + Adicionar tarefa
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTasks.map((task) => (
              <article
                key={task.id}
                className="flex flex-col gap-3 rounded-xl bg-background/70 p-4 sm:flex-row sm:items-center"
              >
                <button
                  onClick={() =>
                    updateTaskStatus(
                      task,
                      task.status === "concluida"
                        ? "pendente"
                        : "concluida"
                    )
                  }
                  title={
                    task.status === "concluida"
                      ? "Reabrir tarefa"
                      : "Concluir tarefa"
                  }
                  className="shrink-0 self-start text-muted transition-colors hover:text-success"
                >
                  {task.status === "concluida" ? (
                    <CheckCircle2 size={21} className="text-success" />
                  ) : (
                    <Circle size={21} />
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <p
                    className={`break-words text-sm font-medium ${
                      task.status === "concluida"
                        ? "text-muted line-through"
                        : "text-foreground"
                    }`}
                  >
                    {task.title}
                  </p>

                  {task.description && (
                    <p className="mt-1 whitespace-pre-wrap text-xs text-muted">
                      {task.description}
                    </p>
                  )}

                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-surface px-2 py-1 text-[10px] text-muted">
                      {task.category}
                    </span>

                    <span
                      className={`rounded-md px-2 py-1 text-[10px] font-semibold ${
                        priorityStyles[task.priority]
                      }`}
                    >
                      {priorityLabels[task.priority]}
                    </span>

                    <span
                      className={`rounded-md border px-2 py-1 text-[10px] font-semibold ${
                        statusStyles[task.status]
                      }`}
                    >
                      {statusLabels[task.status]}
                    </span>

                    {task.due_at && (
                      <span className="flex items-center gap-1 text-[10px] text-muted">
                        <CalendarClock size={12} />
                        {formatDueDate(task.due_at)}
                      </span>
                    )}

                    {task.status === "pendente" &&
                      task.priority === "alta" && (
                        <span className="flex items-center gap-1 text-[10px] text-red-400">
                          <AlertCircle size={12} />
                          Atenção
                        </span>
                      )}
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <button
                    onClick={() => openEditForm(task)}
                    title="Editar tarefa"
                    className="rounded-lg border border-border p-2 text-muted hover:border-primary/30 hover:text-primary"
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    onClick={() => handleDelete(task.id)}
                    title="Excluir tarefa"
                    className="rounded-lg border border-border p-2 text-muted hover:border-red-500/30 hover:text-red-400"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
