

import { useMemo, useState } from "react";
import {
  BookOpen,
  Film,
  Tv,
  Clapperboard,
  Book,
  Flag,
  Plus,
  Search,
  X,
  Pencil,
  Trash2,
  Star,
  Clock,
  CheckCircle,
  Play,
  Layers,
  Eye,
  Library as LibraryIcon,
} from "lucide-react";

import { useLibrary } from "./hooks/useLibrary";

import type {
  LibraryItem,
  LibraryItemInput,
  LibraryMarathon,
  MediaType,
  LibraryStatus,
  MarathonStatus,
} from "./types";


// =====================================================
// CONFIGURAÇÕES VISUAIS
// =====================================================

const mediaSections: {
  id: MediaType | "maratonas";
  label: string;
  icon: typeof BookOpen;
}[] = [
  { id: "livro", label: "Livros", icon: BookOpen },
  { id: "filme", label: "Filmes", icon: Film },
  { id: "serie", label: "Séries", icon: Tv },
  { id: "anime", label: "Animes", icon: Clapperboard },
  { id: "manga_hq", label: "Mangás / HQ", icon: Book },
  { id: "maratonas", label: "Maratonas", icon: Flag },
];

const statusLabels: Record<LibraryStatus, string> = {
  planejado: "Planejado",
  em_andamento: "Em andamento",
  concluido: "Concluído",
  pausado: "Pausado",
  abandonado: "Abandonado",
};

const statusColors: Record<LibraryStatus, string> = {
  planejado: "border-slate-500/30 bg-slate-500/10 text-slate-300",
  em_andamento: "border-violet-500/30 bg-violet-500/10 text-violet-300",
  concluido: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  pausado: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  abandonado: "border-rose-500/30 bg-rose-500/10 text-rose-300",
};

const marathonStatusLabels: Record<MarathonStatus, string> = {
  planejada: "Planejada",
  em_andamento: "Em andamento",
  concluida: "Concluída",
  pausada: "Pausada",
};

const emptyItemForm: LibraryItemInput = {
  title: "",
  media_type: "livro",
  creator: "",
  description: "",
  cover_url: "",
  status: "planejado",
  added_at: new Date().toISOString().slice(0, 10),
  started_at: null,
  completed_at: null,
  progress_current: 0,
  progress_total: null,
  progress_label: "",
  rating: null,
  notes: "",
};

function formatDate(date: string | null) {
  if (!date) return "—";

  return new Date(`${date}T00:00:00`).toLocaleDateString("pt-BR");
}

function getProgressPercentage(item: LibraryItem) {
  if (!item.progress_total || item.progress_total <= 0) return 0;

  return Math.min(
    100,
    Math.round((item.progress_current / item.progress_total) * 100)
  );
}

// =====================================================
// COMPONENTE PRINCIPAL
// =====================================================

export default function Library() {
  const {
    items,
    marathons,
    loading,
    error,
    statistics,
    createItem,
    updateItem,
    deleteItem,
    changeItemStatus,
    createMarathon,
    updateMarathon,
    deleteMarathon,
    changeMarathonStatus,
    addItemToMarathon,
    removeItemFromMarathon,
    getMarathonItems,
    getElapsedDays,
  } = useLibrary();

  const [activeSection, setActiveSection] = useState<
    MediaType | "maratonas"
  >("livro");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos");

  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<LibraryItem | null>(null);
  const [selectedItem, setSelectedItem] = useState<LibraryItem | null>(null);
  const [itemForm, setItemForm] = useState<LibraryItemInput>(emptyItemForm);

  const [marathonModalOpen, setMarathonModalOpen] = useState(false);
  const [editingMarathon, setEditingMarathon] =
    useState<LibraryMarathon | null>(null);
  const [selectedMarathon, setSelectedMarathon] =
    useState<LibraryMarathon | null>(null);

  const [marathonTitle, setMarathonTitle] = useState("");
  const [marathonDescription, setMarathonDescription] = useState("");
  const [marathonSelectedItems, setMarathonSelectedItems] = useState<string[]>(
    []
  );

  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesSection = item.media_type === activeSection;

      const searchText = search.trim().toLowerCase();
      const matchesSearch =
        !searchText ||
        item.title.toLowerCase().includes(searchText) ||
        (item.creator ?? "").toLowerCase().includes(searchText);

      const matchesStatus =
        statusFilter === "todos" || item.status === statusFilter;

      return matchesSection && matchesSearch && matchesStatus;
    });
  }, [items, activeSection, search, statusFilter]);

  const openNewItem = () => {
    setEditingItem(null);
    setItemForm({
      ...emptyItemForm,
      media_type: activeSection === "maratonas" ? "filme" : activeSection,
    });
    setActionError(null);
    setItemModalOpen(true);
  };

  const openEditItem = (item: LibraryItem) => {
    setEditingItem(item);
    setItemForm({
      title: item.title,
      media_type: item.media_type,
      creator: item.creator ?? "",
      description: item.description ?? "",
      cover_url: item.cover_url ?? "",
      status: item.status,
      added_at: item.added_at,
      started_at: item.started_at,
      completed_at: item.completed_at,
      progress_current: item.progress_current,
      progress_total: item.progress_total,
      progress_label: item.progress_label ?? "",
      rating: item.rating,
      notes: item.notes ?? "",
    });
    setSelectedItem(null);
    setActionError(null);
    setItemModalOpen(true);
  };

  const handleSaveItem = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setActionError(null);

    try {
      const payload: LibraryItemInput = {
        ...itemForm,
        title: itemForm.title.trim(),
        creator: itemForm.creator?.trim() || null,
        description: itemForm.description?.trim() || null,
        cover_url: itemForm.cover_url?.trim() || null,
        progress_label: itemForm.progress_label?.trim() || null,
        notes: itemForm.notes?.trim() || null,
        progress_current: Number(itemForm.progress_current) || 0,
        progress_total:
          itemForm.progress_total === null ||
          itemForm.progress_total === undefined ||
          Number(itemForm.progress_total) <= 0
            ? null
            : Number(itemForm.progress_total),
        rating:
          itemForm.rating === null || itemForm.rating === undefined
            ? null
            : Number(itemForm.rating),
      };

      if (editingItem) {
        await updateItem(editingItem.id, payload);
      } else {
        await createItem(payload);
      }

      setItemModalOpen(false);
      setEditingItem(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Não foi possível salvar o título."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteItem = async (item: LibraryItem) => {
    const confirmed = window.confirm(
      `Tem certeza que deseja excluir "${item.title}" da Biblioteca?`
    );

    if (!confirmed) return;

    try {
      await deleteItem(item.id);
      setSelectedItem(null);
    } catch (err) {
      window.alert(
        err instanceof Error ? err.message : "Não foi possível excluir o título."
      );
    }
  };

  const handleItemStatusChange = async (
    item: LibraryItem,
    status: LibraryStatus
  ) => {
    try {
      await changeItemStatus(item, status);
      setSelectedItem((current) =>
        current?.id === item.id ? { ...current, status } : current
      );
    } catch (err) {
      window.alert(
        err instanceof Error ? err.message : "Não foi possível atualizar o status."
      );
    }
  };

  const openNewMarathon = () => {
    setEditingMarathon(null);
    setMarathonTitle("");
    setMarathonDescription("");
    setMarathonSelectedItems([]);
    setActionError(null);
    setMarathonModalOpen(true);
  };

  const openEditMarathon = (marathon: LibraryMarathon) => {
    setEditingMarathon(marathon);
    setMarathonTitle(marathon.title);
    setMarathonDescription(marathon.description ?? "");
    setMarathonSelectedItems(
      getMarathonItems(marathon.id).map((item) => item.id)
    );
    setActionError(null);
    setMarathonModalOpen(true);
  };

  const handleSaveMarathon = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setSaving(true);
    setActionError(null);

    try {
      let marathonId: string;

      const payload = {
        title: marathonTitle.trim(),
        description: marathonDescription.trim() || null,
      };

      if (editingMarathon) {
        await updateMarathon(editingMarathon.id, payload);
        marathonId = editingMarathon.id;

        const existingItems = getMarathonItems(marathonId);
        const existingIds = existingItems.map((item) => item.id);

        const toRemove = existingIds.filter(
          (id) => !marathonSelectedItems.includes(id)
        );

        const toAdd = marathonSelectedItems.filter(
          (id) => !existingIds.includes(id)
        );

        for (const itemId of toRemove) {
          await removeItemFromMarathon(marathonId, itemId);
        }

        for (const itemId of toAdd) {
          await addItemToMarathon({
            marathon_id: marathonId,
            item_id: itemId,
          });
        }
      } else {
        const marathon = await createMarathon(payload);
        marathonId = marathon.id;

        for (const itemId of marathonSelectedItems) {
          await addItemToMarathon({
            marathon_id: marathonId,
            item_id: itemId,
          });
        }
      }

      setMarathonModalOpen(false);
      setEditingMarathon(null);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Não foi possível salvar a maratona."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMarathon = async (marathon: LibraryMarathon) => {
    const confirmed = window.confirm(
      `Tem certeza que deseja excluir a maratona "${marathon.title}"? Os títulos continuarão na Biblioteca.`
    );

    if (!confirmed) return;

    try {
      await deleteMarathon(marathon.id);
      setSelectedMarathon(null);
    } catch (err) {
      window.alert(
        err instanceof Error
          ? err.message
          : "Não foi possível excluir a maratona."
      );
    }
  };

  const handleMarathonStatus = async (
    marathon: LibraryMarathon,
    status: MarathonStatus
  ) => {
    try {
      await changeMarathonStatus(marathon, status);
      setSelectedMarathon((current) =>
        current?.id === marathon.id ? { ...current, status } : current
      );
    } catch (err) {
      window.alert(
        err instanceof Error
          ? err.message
          : "Não foi possível atualizar a maratona."
      );
    }
  };

  const toggleMarathonItem = (itemId: string) => {
    setMarathonSelectedItems((current) =>
      current.includes(itemId)
        ? current.filter((id) => id !== itemId)
        : [...current, itemId]
    );
  };

  // =====================================================
  // INTERFACE
  // =====================================================

  return (
    <div className="space-y-6 pb-10">
      {/* CABEÇALHO */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-violet-300">
            <LibraryIcon size={19} />
            <span className="text-xs font-semibold uppercase tracking-[0.2em]">
              Espaço pessoal
            </span>
          </div>

          <h1 className="text-2xl font-bold text-white sm:text-3xl">
            Minha Biblioteca
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            Organize tudo o que você quer consumir, está acompanhando ou já
            concluiu.
          </p>
        </div>

        <button
          onClick={
            activeSection === "maratonas" ? openNewMarathon : openNewItem
          }
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-500"
        >
          <Plus size={17} />
          {activeSection === "maratonas" ? "Nova maratona" : "Adicionar título"}
        </button>
      </div>

      {/* INDICADORES */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          {
            label: "Na biblioteca",
            value: statistics.total,
            icon: Layers,
            color: "text-violet-300",
          },
          {
            label: "Planejados",
            value: statistics.planned,
            icon: BookmarkIcon,
            color: "text-slate-300",
          },
          {
            label: "Em andamento",
            value: statistics.inProgress,
            icon: Play,
            color: "text-violet-300",
          },
          {
            label: "Concluídos",
            value: statistics.completed,
            icon: CheckCircle,
            color: "text-emerald-300",
          },
          {
            label: "Maratonas",
            value: statistics.marathons,
            icon: Flag,
            color: "text-amber-300",
          },
        ].map((metric) => {
          const Icon = metric.icon;

          return (
            <div
              key={metric.label}
              className="rounded-2xl border border-white/[0.07] bg-[#151923] p-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">{metric.label}</span>
                <Icon size={17} className={metric.color} />
              </div>
              <p className="mt-3 text-2xl font-bold text-white">
                {metric.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* NAVEGAÇÃO DAS SEÇÕES */}
      <div className="flex gap-2 overflow-x-auto border-b border-white/[0.08] pb-3">
        {mediaSections.map((section) => {
          const Icon = section.icon;
          const active = activeSection === section.id;

          const count =
            section.id === "maratonas"
              ? marathons.length
              : items.filter((item) => item.media_type === section.id).length;

          return (
            <button
              key={section.id}
              onClick={() => {
                setActiveSection(section.id);
                setSearch("");
                setStatusFilter("todos");
                setSelectedItem(null);
                setSelectedMarathon(null);
              }}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm transition ${
                active
                  ? "bg-violet-600/20 text-violet-200 ring-1 ring-violet-500/30"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon size={16} />
              {section.label}
              <span
                className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                  active
                    ? "bg-violet-500/20 text-violet-200"
                    : "bg-white/5 text-slate-500"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* CONTEÚDO */}
      {loading ? (
        <div className="rounded-2xl border border-white/[0.07] bg-[#151923] py-16 text-center">
          <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-2 border-violet-400/30 border-t-violet-400" />
          <p className="text-sm text-slate-400">Carregando sua Biblioteca...</p>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-6 text-sm text-rose-300">
          Não foi possível carregar sua Biblioteca: {error}
        </div>
      ) : activeSection === "maratonas" ? (
        <div className="space-y-4">
          {marathons.length === 0 ? (
            <EmptyState
              title="Nenhuma maratona criada"
              description="Crie uma lista temática para organizar uma sequência de filmes, séries ou outros conteúdos."
              action="Criar primeira maratona"
              onAction={openNewMarathon}
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {marathons.map((marathon) => {
                const marathonContents = getMarathonItems(marathon.id);

                return (
                  <button
                    key={marathon.id}
                    onClick={() => setSelectedMarathon(marathon)}
                    className="group rounded-2xl border border-white/[0.07] bg-[#151923] p-5 text-left transition hover:border-violet-500/30 hover:bg-[#191e2b]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/10 text-amber-300">
                        <Flag size={20} />
                      </div>

                      <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-slate-300">
                        {marathonStatusLabels[marathon.status]}
                      </span>
                    </div>

                    <h3 className="mt-4 font-semibold text-white">
                      {marathon.title}
                    </h3>

                    <p className="mt-1 line-clamp-2 min-h-10 text-sm text-slate-400">
                      {marathon.description || "Sem descrição."}
                    </p>

                    <div className="mt-4 flex items-center justify-between border-t border-white/[0.07] pt-4 text-xs text-slate-400">
                      <span>
                        {marathonContents.length}{" "}
                        {marathonContents.length === 1 ? "título" : "títulos"}
                      </span>
                      <span className="text-violet-300 group-hover:text-violet-200">
                        Ver maratona →
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* BUSCA E FILTROS */}
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar por título ou autor..."
                className="w-full rounded-xl border border-white/[0.08] bg-[#151923] py-3 pl-10 pr-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-violet-500/50"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-xl border border-white/[0.08] bg-[#151923] px-4 py-3 text-sm text-slate-300 outline-none focus:border-violet-500/50"
            >
              <option value="todos">Todos os status</option>
              <option value="planejado">Planejados</option>
              <option value="em_andamento">Em andamento</option>
              <option value="concluido">Concluídos</option>
              <option value="pausado">Pausados</option>
              <option value="abandonado">Abandonados</option>
            </select>
          </div>

          {/* LISTA DE TÍTULOS */}
          {filteredItems.length === 0 ? (
            <EmptyState
              title={
                search || statusFilter !== "todos"
                  ? "Nenhum resultado encontrado"
                  : "Sua coleção começa aqui"
              }
              description={
                search || statusFilter !== "todos"
                  ? "Tente mudar a busca ou o filtro selecionado."
                  : "Adicione seu primeiro título para começar a organizar sua coleção."
              }
              action={
                search || statusFilter !== "todos"
                  ? undefined
                  : "Adicionar título"
              }
              onAction={openNewItem}
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredItems.map((item) => (
                <LibraryItemCard
                  key={item.id}
                  item={item}
                  elapsedDays={getElapsedDays(
                    item.started_at,
                    item.completed_at
                  )}
                  onOpen={() => setSelectedItem(item)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL DE CADASTRO / EDIÇÃO */}
      {itemModalOpen && (
        <Modal
          title={editingItem ? "Editar título" : "Adicionar à Biblioteca"}
          onClose={() => setItemModalOpen(false)}
        >
          <form onSubmit={handleSaveItem} className="space-y-4">
            <FormField label="Título *">
              <input
                required
                autoFocus
                value={itemForm.title}
                onChange={(event) =>
                  setItemForm({ ...itemForm, title: event.target.value })
                }
                className="form-input"
                placeholder="Nome do conteúdo"
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Categoria">
                <select
                  value={itemForm.media_type}
                  onChange={(event) =>
                    setItemForm({
                      ...itemForm,
                      media_type: event.target.value as MediaType,
                    })
                  }
                  className="form-input"
                >
                  <option value="livro">Livro</option>
                  <option value="filme">Filme</option>
                  <option value="serie">Série</option>
                  <option value="anime">Anime</option>
                  <option value="manga_hq">Mangá / HQ</option>
                </select>
              </FormField>

              <FormField label="Status">
                <select
                  value={itemForm.status}
                  onChange={(event) =>
                    setItemForm({
                      ...itemForm,
                      status: event.target.value as LibraryStatus,
                    })
                  }
                  className="form-input"
                >
                  <option value="planejado">Planejado</option>
                  <option value="em_andamento">Em andamento</option>
                  <option value="concluido">Concluído</option>
                  <option value="pausado">Pausado</option>
                  <option value="abandonado">Abandonado</option>
                </select>
              </FormField>
            </div>

            <FormField label="Autor, diretor ou criador">
              <input
                value={itemForm.creator ?? ""}
                onChange={(event) =>
                  setItemForm({ ...itemForm, creator: event.target.value })
                }
                className="form-input"
                placeholder="Ex.: Christopher Nolan"
              />
            </FormField>

            <FormField label="URL da capa (opcional)">
              <input
                type="url"
                value={itemForm.cover_url ?? ""}
                onChange={(event) =>
                  setItemForm({ ...itemForm, cover_url: event.target.value })
                }
                className="form-input"
                placeholder="https://..."
              />
            </FormField>

            <FormField label="Descrição">
              <textarea
                rows={2}
                value={itemForm.description ?? ""}
                onChange={(event) =>
                  setItemForm({ ...itemForm, description: event.target.value })
                }
                className="form-input resize-none"
                placeholder="Uma breve descrição..."
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Data de início">
                <input
                  type="date"
                  value={itemForm.started_at ?? ""}
                  onChange={(event) =>
                    setItemForm({
                      ...itemForm,
                      started_at: event.target.value || null,
                    })
                  }
                  className="form-input"
                />
              </FormField>

              <FormField label="Data de conclusão">
                <input
                  type="date"
                  value={itemForm.completed_at ?? ""}
                  onChange={(event) =>
                    setItemForm({
                      ...itemForm,
                      completed_at: event.target.value || null,
                    })
                  }
                  className="form-input"
                />
              </FormField>
            </div>

            <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
              <p className="mb-3 text-sm font-medium text-white">
                Acompanhamento de progresso
              </p>

              <div className="grid gap-3 sm:grid-cols-3">
                <FormField label="Progresso atual">
                  <input
                    type="number"
                    min="0"
                    value={itemForm.progress_current ?? 0}
                    onChange={(event) =>
                      setItemForm({
                        ...itemForm,
                        progress_current: Number(event.target.value),
                      })
                    }
                    className="form-input"
                  />
                </FormField>

                <FormField label="Total">
                  <input
                    type="number"
                    min="1"
                    value={itemForm.progress_total ?? ""}
                    onChange={(event) =>
                      setItemForm({
                        ...itemForm,
                        progress_total: event.target.value
                          ? Number(event.target.value)
                          : null,
                      })
                    }
                    className="form-input"
                    placeholder="Opcional"
                  />
                </FormField>

                <FormField label="Unidade">
                  <input
                    value={itemForm.progress_label ?? ""}
                    onChange={(event) =>
                      setItemForm({
                        ...itemForm,
                        progress_label: event.target.value,
                      })
                    }
                    className="form-input"
                    placeholder="Páginas, episódios..."
                  />
                </FormField>
              </div>
            </div>

            <FormField label="Avaliação (0 a 10)">
              <input
                type="number"
                min="0"
                max="10"
                step="0.5"
                value={itemForm.rating ?? ""}
                onChange={(event) =>
                  setItemForm({
                    ...itemForm,
                    rating: event.target.value
                      ? Number(event.target.value)
                      : null,
                  })
                }
                className="form-input"
                placeholder="Deixe em branco se ainda não avaliou"
              />
            </FormField>

            <FormField label="Anotações pessoais">
              <textarea
                rows={3}
                value={itemForm.notes ?? ""}
                onChange={(event) =>
                  setItemForm({ ...itemForm, notes: event.target.value })
                }
                className="form-input resize-none"
                placeholder="Suas impressões, observações ou comentários..."
              />
            </FormField>

            {actionError && (
              <p className="rounded-lg bg-rose-500/10 p-3 text-sm text-rose-300">
                {actionError}
              </p>
            )}

            <div className="flex justify-end gap-2 border-t border-white/[0.07] pt-4">
              <button
                type="button"
                onClick={() => setItemModalOpen(false)}
                className="rounded-xl px-4 py-2.5 text-sm text-slate-300 hover:bg-white/5"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
              >
                {saving ? "Salvando..." : "Salvar título"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* MODAL DE MARATONA */}
      {marathonModalOpen && (
        <Modal
          title={editingMarathon ? "Editar maratona" : "Nova maratona"}
          onClose={() => setMarathonModalOpen(false)}
        >
          <form onSubmit={handleSaveMarathon} className="space-y-4">
            <FormField label="Nome da maratona *">
              <input
                required
                autoFocus
                value={marathonTitle}
                onChange={(event) => setMarathonTitle(event.target.value)}
                className="form-input"
                placeholder="Ex.: Maratona MCU"
              />
            </FormField>

            <FormField label="Descrição">
              <textarea
                rows={2}
                value={marathonDescription}
                onChange={(event) => setMarathonDescription(event.target.value)}
                className="form-input resize-none"
                placeholder="Descreva o tema ou objetivo da maratona..."
              />
            </FormField>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-sm font-medium text-slate-300">
                  Títulos da maratona
                </label>
                <span className="text-xs text-slate-500">
                  {marathonSelectedItems.length} selecionados
                </span>
              </div>

              {items.length === 0 ? (
                <p className="rounded-xl border border-white/[0.07] p-4 text-sm text-slate-400">
                  Você ainda não tem títulos cadastrados. Adicione filmes,
                  séries ou outros conteúdos primeiro.
                </p>
              ) : (
                <div className="max-h-64 space-y-1 overflow-y-auto rounded-xl border border-white/[0.07] p-2">
                  {items.map((item) => (
                    <label
                      key={item.id}
                      className="flex cursor-pointer items-center gap-3 rounded-lg p-2.5 transition hover:bg-white/5"
                    >
                      <input
                        type="checkbox"
                        checked={marathonSelectedItems.includes(item.id)}
                        onChange={() => toggleMarathonItem(item.id)}
                        className="h-4 w-4 accent-violet-500"
                      />

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-white">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {mediaSections.find(
                            (section) => section.id === item.media_type
                          )?.label ?? item.media_type}
                        </p>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {actionError && (
              <p className="rounded-lg bg-rose-500/10 p-3 text-sm text-rose-300">
                {actionError}
              </p>
            )}

            <div className="flex justify-end gap-2 border-t border-white/[0.07] pt-4">
              <button
                type="button"
                onClick={() => setMarathonModalOpen(false)}
                className="rounded-xl px-4 py-2.5 text-sm text-slate-300 hover:bg-white/5"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
              >
                {saving ? "Salvando..." : "Salvar maratona"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* DETALHES DO TÍTULO */}
      {selectedItem && (
        <Modal
          title="Detalhes do título"
          onClose={() => setSelectedItem(null)}
        >
          <div className="space-y-5">
            <div className="flex gap-4">
              {selectedItem.cover_url ? (
                <img
                  src={selectedItem.cover_url}
                  alt={`Capa de ${selectedItem.title}`}
                  className="h-36 w-24 shrink-0 rounded-xl bg-white/5 object-cover"
                />
              ) : (
                <div className="flex h-36 w-24 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
                  <BookOpen size={30} />
                </div>
              )}

              <div className="min-w-0">
                <h3 className="text-xl font-bold text-white">
                  {selectedItem.title}
                </h3>

                {selectedItem.creator && (
                  <p className="mt-1 text-sm text-slate-400">
                    {selectedItem.creator}
                  </p>
                )}

                <span
                  className={`mt-3 inline-flex rounded-full border px-2.5 py-1 text-xs ${
                    statusColors[selectedItem.status]
                  }`}
                >
                  {statusLabels[selectedItem.status]}
                </span>

                {selectedItem.rating !== null && (
                  <div className="mt-3 flex items-center gap-1.5 text-sm text-amber-300">
                    <Star size={15} fill="currentColor" />
                    {selectedItem.rating}/10
                  </div>
                )}
              </div>
            </div>

            {selectedItem.description && (
              <p className="text-sm leading-relaxed text-slate-300">
                {selectedItem.description}
              </p>
            )}

            <div className="grid grid-cols-2 gap-3">
              <DetailMetric
                label="Início"
                value={formatDate(selectedItem.started_at)}
              />
              <DetailMetric
                label="Conclusão"
                value={formatDate(selectedItem.completed_at)}
              />
              <DetailMetric
                label="Tempo decorrido"
                value={
                  getElapsedDays(
                    selectedItem.started_at,
                    selectedItem.completed_at
                  ) !== null
                    ? `${getElapsedDays(
                        selectedItem.started_at,
                        selectedItem.completed_at
                      )} dias`
                    : "Não iniciado"
                }
              />
              <DetailMetric
                label="Progresso"
                value={
                  selectedItem.progress_total
                    ? `${selectedItem.progress_current}/${selectedItem.progress_total} ${
                        selectedItem.progress_label ?? ""
                      }`
                    : `${selectedItem.progress_current} ${
                        selectedItem.progress_label ?? "unidades"
                      }`
                }
              />
            </div>

            {selectedItem.progress_total &&
              selectedItem.progress_total > 0 && (
                <div>
                  <div className="mb-2 flex justify-between text-xs text-slate-400">
                    <span>Progresso</span>
                    <span>{getProgressPercentage(selectedItem)}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-violet-500 transition-all"
                      style={{
                        width: `${getProgressPercentage(selectedItem)}%`,
                      }}
                    />
                  </div>
                </div>
              )}

            {selectedItem.notes && (
              <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Anotações pessoais
                </p>
                <p className="whitespace-pre-wrap text-sm text-slate-300">
                  {selectedItem.notes}
                </p>
              </div>
            )}

            <div>
              <label className="mb-2 block text-xs font-medium text-slate-400">
                Atualizar status
              </label>
              <select
                value={selectedItem.status}
                onChange={(event) =>
                  handleItemStatusChange(
                    selectedItem,
                    event.target.value as LibraryStatus
                  )
                }
                className="form-input"
              >
                {Object.entries(statusLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap justify-between gap-2 border-t border-white/[0.07] pt-4">
              <button
                onClick={() => handleDeleteItem(selectedItem)}
                className="inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-rose-300 hover:bg-rose-500/10"
              >
                <Trash2 size={15} />
                Excluir
              </button>

              <button
                onClick={() => openEditItem(selectedItem)}
                className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-500"
              >
                <Pencil size={15} />
                Editar título
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* DETALHES DA MARATONA */}
      {selectedMarathon && (
        <Modal
          title="Detalhes da maratona"
          onClose={() => setSelectedMarathon(null)}
        >
          <div className="space-y-5">
            <div>
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10 text-amber-300">
                <Flag size={22} />
              </div>
              <h3 className="text-xl font-bold text-white">
                {selectedMarathon.title}
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                {selectedMarathon.description || "Sem descrição."}
              </p>
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium text-slate-400">
                Status da maratona
              </label>
              <select
                value={selectedMarathon.status}
                onChange={(event) =>
                  handleMarathonStatus(
                    selectedMarathon,
                    event.target.value as MarathonStatus
                  )
                }
                className="form-input"
              >
                <option value="planejada">Planejada</option>
                <option value="em_andamento">Em andamento</option>
                <option value="concluida">Concluída</option>
                <option value="pausada">Pausada</option>
              </select>
            </div>

            <div>
              <div className="mb-3 flex items-center justify-between">
                <h4 className="text-sm font-semibold text-white">
                  Sequência de títulos
                </h4>
                <span className="text-xs text-slate-500">
                  {getMarathonItems(selectedMarathon.id).length} títulos
                </span>
              </div>

              <div className="space-y-2">
                {getMarathonItems(selectedMarathon.id).length === 0 ? (
                  <p className="rounded-xl border border-white/[0.07] p-4 text-sm text-slate-400">
                    Nenhum título associado ainda.
                  </p>
                ) : (
                  getMarathonItems(selectedMarathon.id).map((item, index) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-xs font-semibold text-violet-300">
                        {index + 1}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-white">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {statusLabels[item.status]}
                        </p>
                      </div>

                      <button
                        onClick={async () => {
                          try {
                            await removeItemFromMarathon(
                              selectedMarathon.id,
                              item.id
                            );
                          } catch (err) {
                            window.alert(
                              err instanceof Error
                                ? err.message
                                : "Não foi possível remover o título."
                            );
                          }
                        }}
                        title="Remover da maratona"
                        className="rounded-lg p-2 text-slate-500 hover:bg-rose-500/10 hover:text-rose-300"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-2 border-t border-white/[0.07] pt-4">
              <button
                onClick={() => handleDeleteMarathon(selectedMarathon)}
                className="inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-rose-300 hover:bg-rose-500/10"
              >
                <Trash2 size={15} />
                Excluir
              </button>

              <button
                onClick={() => openEditMarathon(selectedMarathon)}
                className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-500"
              >
                <Pencil size={15} />
                Editar maratona
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// =====================================================
// COMPONENTES AUXILIARES
// =====================================================

function BookmarkIcon({ size = 17, className = "" }: {
  size?: number;
  className?: string;
}) {
  return <BookOpen size={size} className={className} />;
}

function LibraryItemCard({
  item,
  elapsedDays,
  onOpen,
}: {
  item: LibraryItem;
  elapsedDays: number | null;
  onOpen: () => void;
}) {
  const percentage = getProgressPercentage(item);

  return (
    <button
      onClick={onOpen}
      className="group flex min-h-48 gap-4 rounded-2xl border border-white/[0.07] bg-[#151923] p-4 text-left transition hover:border-violet-500/30 hover:bg-[#191e2b]"
    >
      {item.cover_url ? (
        <img
          src={item.cover_url}
          alt={`Capa de ${item.title}`}
          className="h-36 w-24 shrink-0 rounded-xl bg-white/5 object-cover"
        />
      ) : (
        <div className="flex h-36 w-24 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
          <BookOpen size={27} />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <div>
          <span
            className={`inline-flex rounded-full border px-2 py-1 text-[10px] ${
              statusColors[item.status]
            }`}
          >
            {statusLabels[item.status]}
          </span>

          <h3 className="mt-2 line-clamp-2 font-semibold text-white group-hover:text-violet-200">
            {item.title}
          </h3>

          {item.creator && (
            <p className="mt-1 truncate text-xs text-slate-500">
              {item.creator}
            </p>
          )}
        </div>

        <div className="mt-auto pt-3">
          {item.progress_total && item.progress_total > 0 ? (
            <>
              <div className="mb-1.5 flex justify-between text-[10px] text-slate-400">
                <span>
                  {item.progress_current}/{item.progress_total}{" "}
                  {item.progress_label ?? ""}
                </span>
                <span>{percentage}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-violet-500"
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </>
          ) : (
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              {item.rating !== null ? (
                <>
                  <Star size={12} className="text-amber-300" />
                  {item.rating}/10
                </>
              ) : elapsedDays !== null ? (
                <>
                  <Clock size={12} />
                  {elapsedDays} dias
                </>
              ) : (
                <>
                  <Eye size={12} />
                  Ver detalhes
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </button>
  );
}

function EmptyState({
  title,
  description,
  action,
  onAction,
}: {
  title: string;
  description: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-white/10 bg-[#151923]/60 px-5 py-14 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-300">
        <LibraryIcon size={25} />
      </div>

      <h3 className="mt-4 font-semibold text-white">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-400">
        {description}
      </p>

      {action && onAction && (
        <button
          onClick={onAction}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-500"
        >
          <Plus size={16} />
          {action}
        </button>
      )}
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#151923] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
          <h2 className="font-semibold text-white">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto p-5">{children}</div>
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
    <div className="space-y-1.5">
      <label className="block text-xs font-medium text-slate-400">
        {label}
      </label>
      {children}
    </div>
  );
}

function DetailMetric({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
      <p className="text-[11px] text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-medium text-slate-200">{value}</p>
    </div>
  );
}
