
import { useMemo, useState } from "react";
import {
  Plane,
  Plus,
  Search,
  MapPin,
  CalendarDays,
  Wallet,
  Clock,
  CheckCircle2,
  CircleDollarSign,
  Pencil,
  Trash2,
  X,
  ArrowUpRight,
  Luggage,
  Globe2,
  ChevronDown,
  Loader2,
} from "lucide-react";

import { useTrips } from "./hooks/useTrips";
import type { Trip, TripInput, TripStatus } from "./types";

const statusLabels: Record<TripStatus, string> = {
  planejada: "Planejada",
  confirmada: "Confirmada",
  em_andamento: "Em andamento",
  concluida: "Concluída",
  cancelada: "Cancelada",
};

const statusStyles: Record<TripStatus, string> = {
  planejada: "bg-blue-500/10 text-blue-300 border-blue-400/20",
  confirmada: "bg-violet-500/10 text-violet-300 border-violet-400/20",
  em_andamento: "bg-emerald-500/10 text-emerald-300 border-emerald-400/20",
  concluida: "bg-slate-500/10 text-slate-300 border-slate-400/20",
  cancelada: "bg-red-500/10 text-red-300 border-red-400/20",
};

const inputClass =
  "form-input w-full rounded-xl border border-white/10 bg-[#10141d] px-3.5 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-violet-400/50";

function formatDate(date: string | null) {
  if (!date) return "Data não definida";

  const [year, month, day] = date.split("-");
  return `${day}/${month}/${year}`;
}

function formatCurrency(value: number | null, currency = "BRL") {
  if (value === null || value === undefined) return "Não definido";

  try {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

function getTripPeriod(trip: Trip) {
  if (!trip.departure_date && !trip.return_date) {
    return "Período não definido";
  }

  if (!trip.departure_date) {
    return `Até ${formatDate(trip.return_date)}`;
  }

  if (!trip.return_date) {
    return `A partir de ${formatDate(trip.departure_date)}`;
  }

  return `${formatDate(trip.departure_date)} — ${formatDate(trip.return_date)}`;
}

function getDaysUntil(date: string | null) {
  if (!date) return null;

  const [year, month, day] = date.split("-").map(Number);
  const target = new Date(year, month - 1, day);
  const today = new Date();

  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);

  return Math.ceil((target.getTime() - today.getTime()) / 86400000);
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  accent = "violet",
}: {
  title: string;
  value: string | number;
  description: string;
  icon: typeof Plane;
  accent?: "violet" | "blue" | "emerald" | "amber";
}) {
  const accents = {
    violet: "bg-violet-500/10 text-violet-300",
    blue: "bg-blue-500/10 text-blue-300",
    emerald: "bg-emerald-500/10 text-emerald-300",
    amber: "bg-amber-500/10 text-amber-300",
  };

  return (
    <div className="rounded-2xl border border-white/[0.07] bg-[#151923] p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-slate-400">{title}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-white">
            {value}
          </p>
        </div>

        <div className={`rounded-xl p-3 ${accents[accent]}`}>
          <Icon size={20} />
        </div>
      </div>

      <p className="mt-3 text-xs text-slate-500">{description}</p>
    </div>
  );
}

function TripModal({
  trip,
  onClose,
  onSave,
}: {
  trip: Trip | null;
  onClose: () => void;
  onSave: (data: TripInput) => Promise<void>;
}) {
  const [title, setTitle] = useState(trip?.title ?? "");
  const [destination, setDestination] = useState(trip?.destination ?? "");
  const [country, setCountry] = useState(trip?.country ?? "");
  const [description, setDescription] = useState(trip?.description ?? "");
  const [status, setStatus] = useState<TripStatus>(
    trip?.status ?? "planejada"
  );
  const [departureDate, setDepartureDate] = useState(
    trip?.departure_date ?? ""
  );
  const [returnDate, setReturnDate] = useState(trip?.return_date ?? "");
  const [budget, setBudget] = useState(
    trip?.estimated_budget !== null && trip?.estimated_budget !== undefined
      ? String(trip.estimated_budget)
      : ""
  );
  const [currency, setCurrency] = useState(trip?.currency ?? "BRL");
  const [notes, setNotes] = useState(trip?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    if (!title.trim() || !destination.trim()) {
      setFormError("Preencha o nome da viagem e o destino.");
      return;
    }

    if (
      departureDate &&
      returnDate &&
      returnDate < departureDate
    ) {
      setFormError("A data de retorno não pode ser anterior à partida.");
      return;
    }

    if (budget.trim() && (!Number.isFinite(Number(budget)) || Number(budget) < 0)) {
      setFormError("Informe um orçamento válido.");
      return;
    }

    const data: TripInput = {
      title: title.trim(),
      destination: destination.trim(),
      country: country.trim() || null,
      description: description.trim() || null,
      status,
      departure_date: departureDate || null,
      return_date: returnDate || null,
      estimated_budget: budget.trim() ? Number(budget) : null,
      currency,
      notes: notes.trim() || null,
    };

    try {
      setSaving(true);
      await onSave(data);
      onClose();
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar a viagem."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#151923] shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/[0.07] bg-[#151923] px-6 py-5">
          <div>
            <h2 className="text-lg font-semibold text-white">
              {trip ? "Editar viagem" : "Nova viagem"}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {trip
                ? "Atualize as informações da sua viagem."
                : "Comece a planejar seu próximo destino."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm text-slate-300">
                Nome da viagem *
              </label>
              <input
                className={inputClass}
                placeholder="Ex.: Férias em Nova York"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Destino *
              </label>
              <input
                className={inputClass}
                placeholder="Ex.: Nova York"
                value={destination}
                onChange={(event) => setDestination(event.target.value)}
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                País
              </label>
              <input
                className={inputClass}
                placeholder="Ex.: Estados Unidos"
                value={country}
                onChange={(event) => setCountry(event.target.value)}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Data de partida
              </label>
              <input
                type="date"
                className={inputClass}
                value={departureDate}
                onChange={(event) => setDepartureDate(event.target.value)}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Data de retorno
              </label>
              <input
                type="date"
                className={inputClass}
                value={returnDate}
                onChange={(event) => setReturnDate(event.target.value)}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Orçamento estimado
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                className={inputClass}
                placeholder="0,00"
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
              />
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Moeda
              </label>
              <select
                className={inputClass}
                value={currency}
                onChange={(event) => setCurrency(event.target.value)}
              >
                <option value="BRL">Real brasileiro (BRL)</option>
                <option value="USD">Dólar americano (USD)</option>
                <option value="EUR">Euro (EUR)</option>
                <option value="GBP">Libra esterlina (GBP)</option>
                <option value="JPY">Iene japonês (JPY)</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm text-slate-300">
                Status
              </label>
              <select
                className={inputClass}
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value as TripStatus)
                }
              >
                {Object.entries(statusLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm text-slate-300">
                Descrição
              </label>
              <textarea
                className={`${inputClass} min-h-20 resize-y`}
                placeholder="Qual é o objetivo dessa viagem?"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm text-slate-300">
                Observações
              </label>
              <textarea
                className={`${inputClass} min-h-24 resize-y`}
                placeholder="Anotações importantes, ideias e lembretes..."
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </div>
          </div>

          {formError && (
            <p className="rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
              {formError}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-white/[0.07] pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/5"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={saving}
              className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving && <Loader2 size={16} className="animate-spin" />}
              {saving ? "Salvando..." : trip ? "Salvar alterações" : "Criar viagem"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function TripCard({
  trip,
  expenseTotal,
  checklistProgress,
  days,
  onEdit,
  onDelete,
  onStatusChange,
  onOpen,
}: {
  trip: Trip;
  expenseTotal: number;
  checklistProgress: { total: number; completed: number; percentage: number };
  days: number | null;
  onEdit: () => void;
  onDelete: () => void;
  onStatusChange: (status: TripStatus) => void;
  onOpen: () => void;
}) {
  const daysUntil = getDaysUntil(trip.departure_date);

  return (
    <article className="group overflow-hidden rounded-2xl border border-white/[0.07] bg-[#151923] transition hover:border-violet-400/25">
      <div className="relative flex h-36 items-center justify-center overflow-hidden bg-gradient-to-br from-violet-950/70 via-[#25213b] to-[#111827]">
        {trip.cover_url ? (
          <img
            src={trip.cover_url}
            alt={trip.destination}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <>
            <div className="absolute -right-8 -top-12 h-44 w-44 rounded-full border border-white/10" />
            <div className="absolute -bottom-20 -left-5 h-48 w-48 rounded-full border border-white/10" />
            <Plane size={42} className="relative text-violet-200/70" />
          </>
        )}

        <div className="absolute left-4 top-4">
          <span
            className={`rounded-full border px-3 py-1 text-xs font-medium ${
              statusStyles[trip.status]
            }`}
          >
            {statusLabels[trip.status]}
          </span>
        </div>

        <div className="absolute right-3 top-3 flex gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
          <button
            type="button"
            onClick={onEdit}
            title="Editar viagem"
            className="rounded-lg border border-white/10 bg-black/40 p-2 text-white backdrop-blur transition hover:bg-violet-600"
          >
            <Pencil size={15} />
          </button>
          <button
            type="button"
            onClick={onDelete}
            title="Excluir viagem"
            className="rounded-lg border border-white/10 bg-black/40 p-2 text-white backdrop-blur transition hover:bg-red-600"
          >
            <Trash2 size={15} />
          </button>
        </div>

        {daysUntil !== null &&
          daysUntil >= 0 &&
          trip.status !== "concluida" &&
          trip.status !== "cancelada" && (
            <span className="absolute bottom-3 right-3 rounded-lg bg-black/45 px-3 py-1.5 text-xs font-medium text-white backdrop-blur">
              {daysUntil === 0
                ? "É hoje!"
                : daysUntil === 1
                  ? "Amanhã"
                  : `Em ${daysUntil} dias`}
            </span>
          )}
      </div>

      <div className="space-y-4 p-5">
        <div>
          <h3 className="text-lg font-semibold text-white">{trip.title}</h3>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-400">
            <MapPin size={14} className="shrink-0 text-violet-300" />
            {trip.destination}
            {trip.country ? `, ${trip.country}` : ""}
          </p>
        </div>

        <div className="flex items-center gap-2 text-sm text-slate-400">
          <CalendarDays size={15} className="shrink-0 text-slate-500" />
          <span>{getTripPeriod(trip)}</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-white/[0.035] p-3">
            <p className="text-xs text-slate-500">Orçamento</p>
            <p className="mt-1 truncate text-sm font-semibold text-white">
              {formatCurrency(trip.estimated_budget, trip.currency)}
            </p>
          </div>

          <div className="rounded-xl bg-white/[0.035] p-3">
            <p className="text-xs text-slate-500">Despesas registradas</p>
            <p className="mt-1 truncate text-sm font-semibold text-white">
              {formatCurrency(expenseTotal, trip.currency)}
            </p>
          </div>
        </div>

        {checklistProgress.total > 0 && (
          <div>
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="text-slate-400">Checklist</span>
              <span className="text-slate-300">
                {checklistProgress.completed}/{checklistProgress.total}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-violet-500 transition-all"
                style={{ width: `${checklistProgress.percentage}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Clock size={14} />
            {days !== null
              ? `${days} ${days === 1 ? "dia" : "dias"}`
              : "Duração indefinida"}
          </div>

          <button
            type="button"
            onClick={onOpen}
            className="flex items-center gap-1.5 text-sm font-medium text-violet-300 transition hover:text-violet-200"
          >
            Ver detalhes
            <ArrowUpRight size={15} />
          </button>
        </div>

        <div className="border-t border-white/[0.07] pt-3">
          <label className="mb-1.5 block text-xs text-slate-500">
            Alterar status
          </label>
          <div className="relative">
            <select
              value={trip.status}
              onChange={(event) =>
                onStatusChange(event.target.value as TripStatus)
              }
              className="w-full appearance-none rounded-lg border border-white/[0.08] bg-[#10141d] px-3 py-2 pr-9 text-xs text-slate-300 outline-none transition focus:border-violet-400/40"
            >
              {Object.entries(statusLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <ChevronDown
              size={14}
              className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
            />
          </div>
        </div>
      </div>
    </article>
  );
}

export default function Trips() {
  const {
    trips,
    loading,
    error,
    createTrip,
    updateTrip,
    deleteTrip,
    changeTripStatus,
    getTripExpensesTotal,
    getTripChecklistProgress,
    getTripDays,
  } = useTrips();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("todas");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);
  const [actionError, setActionError] = useState("");

  const filteredTrips = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return trips.filter((trip) => {
      const matchesSearch =
        !normalizedSearch ||
        trip.title.toLowerCase().includes(normalizedSearch) ||
        trip.destination.toLowerCase().includes(normalizedSearch) ||
        (trip.country ?? "").toLowerCase().includes(normalizedSearch);

      const matchesStatus =
        statusFilter === "todas" || trip.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [trips, search, statusFilter]);

  const upcomingTrips = trips.filter((trip) => {
    const days = getDaysUntil(trip.departure_date);
    return (
      days !== null &&
      days >= 0 &&
      trip.status !== "concluida" &&
      trip.status !== "cancelada"
    );
  });

  const completedTrips = trips.filter(
    (trip) => trip.status === "concluida"
  );

  const totalBudget = trips.reduce(
    (total, trip) =>
      trip.currency === "BRL"
        ? total + (trip.estimated_budget ?? 0)
        : total,
    0
  );

  async function handleSave(data: TripInput) {
    if (editingTrip) {
      await updateTrip(editingTrip.id, data);
    } else {
      await createTrip(data);
    }

    setEditingTrip(null);
  }

  function openCreateModal() {
    setEditingTrip(null);
    setModalOpen(true);
  }

  function openEditModal(trip: Trip) {
    setEditingTrip(trip);
    setModalOpen(true);
  }

  async function handleDelete(trip: Trip) {
    const confirmed = window.confirm(
      `Tem certeza que deseja excluir "${trip.title}"?\n\nOs roteiros, reservas, despesas e checklists vinculados também serão excluídos.`
    );

    if (!confirmed) return;

    try {
      setActionError("");
      await deleteTrip(trip.id);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Não foi possível excluir a viagem."
      );
    }
  }

async function handleStatusChange(trip: Trip, status: TripStatus) {
  try {
    setActionError("");
    await changeTripStatus(trip, status);
  } catch (err) {
    setActionError(
      err instanceof Error
        ? err.message
        : "Não foi possível atualizar o status."
    );
  }
}

  return (
    <div className="space-y-7 pb-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-violet-300">
            <Luggage size={16} />
            <span>Planejamento pessoal</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Minhas viagens
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Organize destinos, roteiros, reservas e despesas em um só lugar.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-950/20 transition hover:bg-violet-500"
        >
          <Plus size={18} />
          Nova viagem
        </button>
      </div>

      {actionError && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError("")}
            className="shrink-0 text-red-200 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total de viagens"
          value={trips.length}
          description="Viagens cadastradas"
          icon={Plane}
          accent="violet"
        />
        <StatCard
          title="Próximas viagens"
          value={upcomingTrips.length}
          description="Viagens que ainda vão acontecer"
          icon={CalendarDays}
          accent="blue"
        />
        <StatCard
          title="Concluídas"
          value={completedTrips.length}
          description="Viagens finalizadas"
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Orçamento total"
          value={formatCurrency(totalBudget, "BRL")}
          description="Soma dos orçamentos cadastrados em BRL"
          icon={CircleDollarSign}
          accent="amber"
        />
      </div>

      <section className="space-y-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Todas as viagens
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {filteredTrips.length} de {trips.length}{" "}
              {trips.length === 1 ? "viagem" : "viagens"}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar viagem ou destino..."
                className="w-full rounded-xl border border-white/[0.08] bg-[#151923] py-2.5 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-violet-400/40 sm:w-64"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-xl border border-white/[0.08] bg-[#151923] px-3 py-2.5 text-sm text-slate-300 outline-none transition focus:border-violet-400/40"
            >
              <option value="todas">Todos os status</option>
              {Object.entries(statusLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-2xl border border-white/[0.07] bg-[#151923]">
            <Loader2 size={28} className="animate-spin text-violet-400" />
            <p className="text-sm text-slate-400">Carregando suas viagens...</p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-400/20 bg-red-500/10 p-6 text-center">
            <p className="text-sm text-red-300">
              Não foi possível carregar suas viagens.
            </p>
            <p className="mt-2 text-xs text-red-200/70">{error}</p>
          </div>
        ) : filteredTrips.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-[#151923]/60 px-6 text-center">
            <div className="mb-4 rounded-2xl bg-violet-500/10 p-4 text-violet-300">
              {search || statusFilter !== "todas" ? (
                <Search size={28} />
              ) : (
                <Globe2 size={28} />
              )}
            </div>

            <h3 className="text-lg font-semibold text-white">
              {search || statusFilter !== "todas"
                ? "Nenhuma viagem encontrada"
                : "Sua próxima aventura começa aqui"}
            </h3>

            <p className="mt-2 max-w-md text-sm text-slate-400">
              {search || statusFilter !== "todas"
                ? "Tente alterar a pesquisa ou o filtro selecionado."
                : "Cadastre sua primeira viagem para organizar destinos, datas, orçamento e tudo o que envolve o planejamento."}
            </p>

            {!search && statusFilter === "todas" && (
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-5 flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500"
              >
                <Plus size={17} />
                Criar primeira viagem
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredTrips.map((trip) => (
              <TripCard
                key={trip.id}
                trip={trip}
                expenseTotal={getTripExpensesTotal(trip.id)}
                checklistProgress={getTripChecklistProgress(trip.id)}
                days={getTripDays(trip)}
                onEdit={() => openEditModal(trip)}
                onDelete={() => handleDelete(trip)}
                onStatusChange={(status) => handleStatusChange(trip, status)}
                onOpen={() => setActionError("A área de detalhes será implementada na próxima missão.")}
              />
            ))}
          </div>
        )}
      </section>

      <div className="rounded-2xl border border-violet-400/10 bg-gradient-to-r from-violet-500/[0.08] to-transparent p-5">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-violet-500/10 p-2.5 text-violet-300">
            <Wallet size={20} />
          </div>
          <div>
            <h3 className="font-medium text-white">Planejamento financeiro</h3>
            <p className="mt-1 text-sm leading-relaxed text-slate-400">
              O orçamento total considera apenas viagens cadastradas em reais.
              Na próxima etapa, vamos desenvolver o controle individual de
              despesas, reservas e roteiro de cada viagem.
            </p>
          </div>
        </div>
      </div>

      {modalOpen && (
        <TripModal
          trip={editingTrip}
          onClose={() => {
            setModalOpen(false);
            setEditingTrip(null);
          }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
