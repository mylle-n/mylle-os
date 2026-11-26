
import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  CalendarDays,
  Clock3,
  CheckCircle2,
  Circle,
  Play,
  Square,
  RefreshCw,
  ListTodo,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

type BlockType = "fixo" | "flexivel";

type BlockStatus =
  | "planejado"
  | "concluido"
  | "parcial"
  | "ignorado";

interface RoutineBlock {
  id: string;
  title: string;
  description: string | null;
  block_date: string;
  planned_start: string;
  planned_end: string;
  actual_start: string | null;
  actual_end: string | null;
  block_type: BlockType;
  status: BlockStatus;
  created_at: string;
}

interface RoutineForm {
  title: string;
  description: string;
  block_date: string;
  planned_start: string;
  planned_end: string;
  block_type: BlockType;
}

const blockTypeOptions: {
  value: BlockType;
  label: string;
}[] = [
  { value: "fixo", label: "Fixo" },
  { value: "flexivel", label: "Flexível" },
];

const statusLabels: Record<BlockStatus, string> = {
  planejado: "Planejado",
  concluido: "Concluído",
  parcial: "Parcial",
  ignorado: "Ignorado",
};

const statusStyles: Record<BlockStatus, string> = {
  planejado: "border-yellow-500/20 bg-yellow-500/10 text-yellow-400",
  concluido: "border-green-500/20 bg-green-500/10 text-green-400",
  parcial: "border-blue-500/20 bg-blue-500/10 text-blue-400",
  ignorado: "border-gray-500/20 bg-gray-500/10 text-gray-400",
};

function getLocalDateString(date: Date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(dateString: string) {
  const [year, month, day] = dateString.split("-").map(Number);

  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

function formatTime(time: string | null) {
  if (!time) return "--:--";

  return time.slice(0, 5);
}

function formatActualTime(value: string | null) {
  if (!value) return null;

  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function createEmptyForm(date: string): RoutineForm {
  return {
    title: "",
    description: "",
    block_date: date,
    planned_start: "08:00",
    planned_end: "09:00",
    block_type: "flexivel",
  };
}

export default function Routine() {
  const [blocks, setBlocks] = useState<RoutineBlock[]>([]);
  const [selectedDate, setSelectedDate] = useState(
    getLocalDateString()
  );

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState<RoutineForm>(
    createEmptyForm(getLocalDateString())
  );

  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const loadBlocks = useCallback(async () => {
    setLoading(true);
    setErrorMessage("");

    const { data, error } = await supabase
      .from("routine_blocks")
      .select(
        "id, title, description, block_date, planned_start, planned_end, actual_start, actual_end, block_type, status, created_at"
      )
      .eq("block_date", selectedDate)
      .order("planned_start", { ascending: true });

    if (error) {
      console.error("Erro ao carregar rotina:", error);
      setErrorMessage("Não foi possível carregar os blocos da rotina.");
      setLoading(false);
      return;
    }

    setBlocks((data ?? []) as RoutineBlock[]);
    setLoading(false);
  }, [selectedDate]);

  useEffect(() => {
    void loadBlocks();
  }, [loadBlocks]);

  const completedCount = blocks.filter(
    (block) => block.status === "concluido"
  ).length;

  const partialCount = blocks.filter(
    (block) => block.status === "parcial"
  ).length;

  const ignoredCount = blocks.filter(
    (block) => block.status === "ignorado"
  ).length;

  const plannedCount = blocks.filter(
    (block) => block.status === "planejado"
  ).length;

  const progress = blocks.length
    ? Math.round((completedCount / blocks.length) * 100)
    : 0;

  const totalPlannedMinutes = useMemo(() => {
    return blocks.reduce((total, block) => {
      const [startHour, startMinute] = block.planned_start
        .split(":")
        .map(Number);

      const [endHour, endMinute] = block.planned_end
        .split(":")
        .map(Number);

      return (
        total +
        (endHour * 60 + endMinute - (startHour * 60 + startMinute))
      );
    }, 0);
  }, [blocks]);

  function changeDate(days: number) {
    const date = new Date(`${selectedDate}T12:00:00`);
    date.setDate(date.getDate() + days);

    setSelectedDate(getLocalDateString(date));
    setSuccessMessage("");
    setErrorMessage("");
  }

  function openNewForm() {
    setEditingId(null);
    setForm(createEmptyForm(selectedDate));
    setErrorMessage("");
    setSuccessMessage("");
    setShowForm(true);
  }

  function openEditForm(block: RoutineBlock) {
    setEditingId(block.id);

    setForm({
      title: block.title,
      description: block.description ?? "",
      block_date: block.block_date,
      planned_start: formatTime(block.planned_start),
      planned_end: formatTime(block.planned_end),
      block_type: block.block_type,
    });

    setErrorMessage("");
    setSuccessMessage("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(createEmptyForm(selectedDate));
    setErrorMessage("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setErrorMessage("");
    setSuccessMessage("");

    if (!form.title.trim()) {
      setErrorMessage("Informe um título para o bloco.");
      return;
    }

    if (!form.block_date || !form.planned_start || !form.planned_end) {
      setErrorMessage("Preencha a data e os horários planejados.");
      return;
    }

    if (form.planned_end <= form.planned_start) {
      setErrorMessage("O horário de término deve ser posterior ao início.");
      return;
    }

    setSaving(true);

    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      block_date: form.block_date,
      planned_start: form.planned_start,
      planned_end: form.planned_end,
      block_type: form.block_type,
    };

    const result = editingId
      ? await supabase
          .from("routine_blocks")
          .update(payload)
          .eq("id", editingId)
      : await supabase.from("routine_blocks").insert(payload);

    if (result.error) {
      console.error("Erro ao salvar bloco:", result.error);
      setErrorMessage("Não foi possível salvar o bloco da rotina.");
      setSaving(false);
      return;
    }

    setSuccessMessage(
      editingId ? "Bloco atualizado!" : "Bloco cadastrado!"
    );

    setSaving(false);
    setShowForm(false);
    setEditingId(null);
    setForm(createEmptyForm(selectedDate));

    await loadBlocks();
  }

  async function startBlock(block: RoutineBlock) {
    if (block.actual_start) {
      setErrorMessage("Este bloco já possui um horário de início registrado.");
      return;
    }

    setErrorMessage("");
    setSuccessMessage("");

    const { error } = await supabase
      .from("routine_blocks")
      .update({
        actual_start: new Date().toISOString(),
      })
      .eq("id", block.id);

    if (error) {
      console.error("Erro ao iniciar bloco:", error);
      setErrorMessage("Não foi possível registrar o início do bloco.");
      return;
    }

    setSuccessMessage("Início registrado!");
    await loadBlocks();
  }

  async function finishBlock(
    block: RoutineBlock,
    finalStatus: "concluido" | "parcial"
  ) {
    const now = new Date().toISOString();

    const { error } = await supabase
      .from("routine_blocks")
      .update({
        actual_start: block.actual_start ?? now,
        actual_end: now,
        status: finalStatus,
      })
      .eq("id", block.id);

    if (error) {
      console.error("Erro ao finalizar bloco:", error);
      setErrorMessage("Não foi possível finalizar o bloco.");
      return;
    }

    setErrorMessage("");
    setSuccessMessage(
      finalStatus === "concluido"
        ? "Bloco concluído!"
        : "Bloco marcado como parcial."
    );

    await loadBlocks();
  }

  async function updateBlockStatus(
    block: RoutineBlock,
    newStatus: BlockStatus
  ) {
    const { error } = await supabase
      .from("routine_blocks")
      .update({ status: newStatus })
      .eq("id", block.id);

    if (error) {
      console.error("Erro ao atualizar bloco:", error);
      setErrorMessage("Não foi possível atualizar o status.");
      return;
    }

    setErrorMessage("");
    setSuccessMessage(`Bloco marcado como ${statusLabels[newStatus].toLowerCase()}.`);
    await loadBlocks();
  }

  async function handleDelete(id: string) {
    const confirmed = window.confirm(
      "Tem certeza de que deseja excluir este bloco da rotina?"
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("routine_blocks")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Erro ao excluir bloco:", error);
      setErrorMessage("Não foi possível excluir o bloco.");
      return;
    }

    setErrorMessage("");
    setSuccessMessage("Bloco excluído.");
    await loadBlocks();
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-primary">
            PLANEJAMENTO E GESTÃO DO TEMPO
          </p>

          <h2 className="mt-1 text-2xl font-bold text-foreground">
            Minha rotina
          </h2>

          <p className="mt-2 text-sm text-muted">
            Planeje seu dia e acompanhe o que realmente conseguiu executar.
          </p>
        </div>

        <button
          onClick={openNewForm}
          className="flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
        >
          <Plus size={18} />
          Novo bloco
        </button>
      </section>

      {errorMessage && !showForm && (
        <div className="flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
          <AlertCircle size={17} />
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div className="rounded-xl border border-green-500/20 bg-green-500/10 p-3 text-sm text-green-400">
          {successMessage}
        </div>
      )}

      <section className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-primary/10 p-3 text-primary">
              <CalendarDays size={22} />
            </div>

            <div>
              <p className="text-xs text-muted">Dia selecionado</p>
              <h3 className="mt-1 font-semibold capitalize text-foreground">
                {formatDate(selectedDate)}
              </h3>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => changeDate(-1)}
              title="Dia anterior"
              className="rounded-lg border border-border p-2 text-muted hover:text-foreground"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              onClick={() => setSelectedDate(getLocalDateString())}
              className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-muted hover:text-foreground"
            >
              Hoje
            </button>

            <button
              onClick={() => changeDate(1)}
              title="Próximo dia"
              className="rounded-lg border border-border p-2 text-muted hover:text-foreground"
            >
              <ChevronRight size={18} />
            </button>

            <input
              type="date"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
              className="min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
            />
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <article className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted">Planejados</p>
            <ListTodo size={18} className="text-primary" />
          </div>
          <p className="mt-3 text-2xl font-bold text-foreground">
            {blocks.length}
          </p>
          <p className="mt-1 text-xs text-muted">
            {Math.floor(totalPlannedMinutes / 60)}h{" "}
            {totalPlannedMinutes % 60}min programados
          </p>
        </article>

        <article className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted">Concluídos</p>
            <CheckCircle2 size={18} className="text-success" />
          </div>
          <p className="mt-3 text-2xl font-bold text-foreground">
            {completedCount}
          </p>
          <p className="mt-1 text-xs text-muted">
            {progress}% do planejamento
          </p>
        </article>

        <article className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted">Parciais</p>
            <Clock3 size={18} className="text-blue-400" />
          </div>
          <p className="mt-3 text-2xl font-bold text-foreground">
            {partialCount}
          </p>
          <p className="mt-1 text-xs text-muted">
            Executados parcialmente
          </p>
        </article>

        <article className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted">Pendentes</p>
            <Circle size={18} className="text-yellow-400" />
          </div>
          <p className="mt-3 text-2xl font-bold text-foreground">
            {plannedCount}
          </p>
          <p className="mt-1 text-xs text-muted">
            {ignoredCount} ignorados
          </p>
        </article>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Progresso do dia
            </h3>
            <p className="mt-1 text-xs text-muted">
              Percentual de blocos concluídos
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
                {editingId ? "Editar bloco" : "Novo bloco"}
              </h3>
              <p className="mt-1 text-xs text-muted">
                Defina a atividade e o horário planejado.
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
                Nome da atividade *
              </label>
              <input
                required
                maxLength={150}
                value={form.title}
                onChange={(event) =>
                  setForm({ ...form, title: event.target.value })
                }
                placeholder="Ex.: Estudar Semiologia"
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">
                  Data
                </label>
                <input
                  type="date"
                  required
                  value={form.block_date}
                  onChange={(event) =>
                    setForm({ ...form, block_date: event.target.value })
                  }
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">
                  Tipo de bloco
                </label>
                <select
                  value={form.block_type}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      block_type: event.target.value as BlockType,
                    })
                  }
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                >
                  {blockTypeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">
                  Início planejado
                </label>
                <input
                  type="time"
                  required
                  value={form.planned_start}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      planned_start: event.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">
                  Término planejado
                </label>
                <input
                  type="time"
                  required
                  value={form.planned_end}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      planned_end: event.target.value,
                    })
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
                    : "Cadastrar bloco"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-semibold text-foreground">
              Planejamento do dia
            </h3>
            <p className="mt-1 text-xs text-muted">
              {blocks.length} blocos nesta data
            </p>
          </div>

          <button
            onClick={() => void loadBlocks()}
            disabled={loading}
            title="Atualizar rotina"
            className="flex items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-xs text-muted hover:text-foreground disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={loading ? "animate-spin" : ""}
            />
            Atualizar
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-muted">
            Carregando rotina...
          </div>
        ) : blocks.length === 0 ? (
          <div className="flex flex-col items-center py-12 text-center">
            <div className="mb-4 rounded-2xl bg-background p-4 text-primary">
              <CalendarDays size={30} />
            </div>

            <h4 className="font-medium text-foreground">
              Nenhum bloco planejado
            </h4>

            <p className="mt-2 max-w-sm text-sm text-muted">
              Seu dia está livre por enquanto. Adicione um bloco para começar
              a organizar sua rotina.
            </p>

            <button
              onClick={openNewForm}
              className="mt-5 text-sm font-semibold text-primary hover:underline"
            >
              + Adicionar bloco
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {blocks.map((block) => {
              const hasStarted = Boolean(block.actual_start);
              const hasFinished = Boolean(block.actual_end);
              const isPlanned = block.status === "planejado";

              return (
                <article
                  key={block.id}
                  className="rounded-xl bg-background/70 p-4"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    <div className="flex shrink-0 items-center gap-2 sm:w-32 sm:flex-col sm:items-start sm:gap-1">
                      <span className="text-sm font-semibold tabular-nums text-foreground">
                        {formatTime(block.planned_start)}
                      </span>
                      <span className="text-xs text-muted">
                        até {formatTime(block.planned_end)}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4
                          className={`break-words text-sm font-semibold ${
                            block.status === "concluido"
                              ? "text-muted line-through"
                              : "text-foreground"
                          }`}
                        >
                          {block.title}
                        </h4>

                        <span
                          className={`rounded-md border px-2 py-1 text-[10px] font-semibold ${
                            block.block_type === "fixo"
                              ? "border-blue-500/20 bg-blue-500/10 text-blue-400"
                              : "border-purple-500/20 bg-purple-500/10 text-purple-400"
                          }`}
                        >
                          {block.block_type === "fixo" ? "Fixo" : "Flexível"}
                        </span>

                        <span
                          className={`rounded-md border px-2 py-1 text-[10px] font-semibold ${statusStyles[block.status]}`}
                        >
                          {statusLabels[block.status]}
                        </span>
                      </div>

                      {block.description && (
                        <p className="mt-2 whitespace-pre-wrap text-xs text-muted">
                          {block.description}
                        </p>
                      )}

                      {(hasStarted || hasFinished) && (
                        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">
                          {hasStarted && (
                            <span>
                              Início real: {formatActualTime(block.actual_start)}
                            </span>
                          )}

                          {hasFinished && (
                            <span>
                              Término real: {formatActualTime(block.actual_end)}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      {isPlanned && !hasStarted && (
                        <button
                          onClick={() => void startBlock(block)}
                          title="Registrar início"
                          className="flex items-center gap-1.5 rounded-lg border border-primary/30 px-3 py-2 text-xs font-medium text-primary hover:bg-primary/10"
                        >
                          <Play size={14} />
                          Iniciar
                        </button>
                      )}

                      {isPlanned && hasStarted && (
                        <>
                          <button
                            onClick={() => void finishBlock(block, "concluido")}
                            title="Concluir bloco"
                            className="flex items-center gap-1.5 rounded-lg border border-green-500/30 px-3 py-2 text-xs font-medium text-green-400 hover:bg-green-500/10"
                          >
                            <CheckCircle2 size={14} />
                            Concluir
                          </button>

                          <button
                            onClick={() => void finishBlock(block, "parcial")}
                            title="Marcar como parcial"
                            className="flex items-center gap-1.5 rounded-lg border border-blue-500/30 px-3 py-2 text-xs font-medium text-blue-400 hover:bg-blue-500/10"
                          >
                            <Square size={13} />
                            Parcial
                          </button>
                        </>
                      )}

                      {isPlanned && !hasStarted && (
                        <button
                          onClick={() => void updateBlockStatus(block, "ignorado")}
                          title="Ignorar bloco"
                          className="rounded-lg border border-border p-2 text-muted hover:text-foreground"
                        >
                          <X size={15} />
                        </button>
                      )}

                      {!isPlanned && (
                        <button
                          onClick={() => {
                            void updateBlockStatus(block, "planejado");
                          }}
                          title="Reabrir bloco"
                          className="rounded-lg border border-border p-2 text-muted hover:text-primary"
                        >
                          <RotateCcw size={15} />
                        </button>
                      )}

                      <button
                        onClick={() => openEditForm(block)}
                        title="Editar bloco"
                        className="rounded-lg border border-border p-2 text-muted hover:border-primary/30 hover:text-primary"
                      >
                        <Pencil size={15} />
                      </button>

                      <button
                        onClick={() => void handleDelete(block.id)}
                        title="Excluir bloco"
                        className="rounded-lg border border-border p-2 text-muted hover:border-red-500/30 hover:text-red-400"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
