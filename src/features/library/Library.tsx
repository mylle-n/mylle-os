import { useState } from "react";
import { useLibrary } from "./hooks/useLibrary";
import LibraryInsights from "./components/LibraryInsights";
import MediaRoulette from "./components/MediaRoulette";
import MovieCollection from "./components/MovieCollection";
import SeriesDashboard from "./components/SeriesDashboard";

import type {
  LibraryItem,
  LibraryItemInput,
  LibraryMarathon,
  MediaType,
  LibraryStatus,
  MarathonStatus,
} from "./types";

import {
  statusLabels,
  emptyItemForm,
} from "./utils/libraryConfig";

import LibraryHeader from "./components/LibraryHeader";
import MarathonModal from "./components/MarathonModal";
import MarathonDetailsModal from "./components/MarathonDetailsModal";
import LibraryFilters from "./components/LibraryFilters";
import LibraryItemModal from "./components/LibraryItemModal";
import LibraryItemDetailsModal from "./components/LibraryItemDetailsModal";
import LibraryNavigation from "./components/LibraryNavigation";
import MarathonCollection from "./components/MarathonCollection";
import LibraryItemCollection from "./components/LibraryItemCollection";
import { useLibraryFilters } from "./hooks/useLibraryFilters";



// =====================================================
// COMPONENTE PRINCIPAL
// =====================================================

export default function Library() {
    const {
    items,
    marathons,
    readingLogs,

    // Dados das séries
    seriesSeasons,
    seriesEpisodes,
    seriesWatchLogs,

    loading,
    error,
    statistics,

    createItem,
    updateItem,
    deleteItem,
    changeItemStatus,

    saveReadingLog,
    deleteReadingLog,
    getBookPagesRead,
    getBookReadingLogs,

    // Funções das séries
    createSeriesSeason,
    updateSeriesSeason,
    deleteSeriesSeason,

    createSeriesEpisode,
    updateSeriesEpisode,
    deleteSeriesEpisode,

    saveSeriesWatchLog,
    deleteSeriesWatchLog,

    getSeriesProgress,
    getSeriesWatchLogs,
    getMonthlySeriesStats,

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


const {
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  selectedGenres,
  setSelectedGenres,
  sizeFilter,
  setSizeFilter,
  ratingFilter,
  setRatingFilter,
  availableGenres,
  filteredItems,
  resetFilters,
} = useLibraryFilters({
  items,
  activeSection,
});


  const [itemModalOpen, setItemModalOpen] = useState(false);

  const [selectedMediaTypeForForm, setSelectedMediaTypeForForm] =
    useState<MediaType | null>(null);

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

  const [readingDate, setReadingDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [readingPages, setReadingPages] = useState("");
  const [readingNotes, setReadingNotes] = useState("");
  const [readingSaving, setReadingSaving] = useState(false);
  const [readingError, setReadingError] = useState<string | null>(null);
  const [editingReadingLogId, setEditingReadingLogId] = useState<string | null>(
    null
  );


const openNewItem = () => {
  setEditingItem(null);
  setSelectedMediaTypeForForm(null);

  setItemForm({
    ...emptyItemForm,
    media_type: activeSection === "maratonas" ? "livro" : activeSection,
  });

  setActionError(null);
  setItemModalOpen(true);
};

  const openEditItem = (item: LibraryItem) => {
    setEditingItem(item);
    

setSelectedMediaTypeForForm(item.media_type);

setItemForm({
  title: item.title,
  media_type: item.media_type,
  creator: item.creator ?? "",
  description: item.description ?? "",
  cover_url: item.cover_url ?? "",
  genre: item.genre ?? "",
  genres: item.genres?.length
    ? item.genres
    : item.genre
      ? [item.genre]
      : [],
  status: item.status,
  added_at: item.added_at,
  started_at: item.started_at,
  completed_at: item.completed_at,
  progress_current: item.progress_current,
  progress_total: item.progress_total,
  progress_label: item.progress_label ?? "",
  rating: item.rating,
  notes: item.notes ?? "",

  release_year: item.release_year,
  duration_minutes: item.duration_minutes,
  franchise_name: item.franchise_name ?? "",
  franchise_position: item.franchise_position,
  franchise_total: item.franchise_total,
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
      
const normalizedGenres = [
  ...new Map(
    (itemForm.genres ?? [])
      .map((genre) => genre.trim())
      .filter(Boolean)
      .map((genre) => [genre.toLowerCase(), genre])
  ).values(),
];


const payload: LibraryItemInput = {
  ...itemForm,

  title: itemForm.title.trim(),
  creator: itemForm.creator?.trim() || null,
  description: itemForm.description?.trim() || null,
  cover_url: itemForm.cover_url?.trim() || null,

  genres:
  itemForm.media_type === "livro" ||
  itemForm.media_type === "filme" ||
  itemForm.media_type === "serie" ||
  itemForm.media_type === "anime"
    ? normalizedGenres
    : [],

genre:
  itemForm.media_type === "livro" ||
  itemForm.media_type === "filme" ||
  itemForm.media_type === "serie" ||
  itemForm.media_type === "anime"
    ? normalizedGenres[0] ?? null
    : null,

  progress_label:
    itemForm.media_type === "livro"
      ? "páginas"
      : itemForm.progress_label?.trim() || null,

  progress_current:
    itemForm.media_type === "livro"
      ? Number(itemForm.progress_current) || 0
      : 0,

  progress_total:
    itemForm.media_type === "livro" &&
    itemForm.progress_total !== null &&
    itemForm.progress_total !== undefined &&
    Number(itemForm.progress_total) > 0
      ? Number(itemForm.progress_total)
      : null,

  rating:
    itemForm.rating === null || itemForm.rating === undefined
      ? null
      : Number(itemForm.rating),

  notes: itemForm.notes?.trim() || null,

  release_year:
    itemForm.media_type === "filme" &&
    itemForm.release_year
      ? Number(itemForm.release_year)
      : null,

  duration_minutes:
    itemForm.media_type === "filme" &&
    itemForm.duration_minutes
      ? Number(itemForm.duration_minutes)
      : null,

  franchise_name:
    itemForm.media_type === "filme"
      ? itemForm.franchise_name?.trim() || null
      : null,

  franchise_position:
    itemForm.media_type === "filme" &&
    itemForm.franchise_position
      ? Number(itemForm.franchise_position)
      : null,

  franchise_total:
    itemForm.media_type === "filme" &&
    itemForm.franchise_total
      ? Number(itemForm.franchise_total)
      : null,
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

  const handleSaveReading = async (
  event: React.FormEvent<HTMLFormElement>
) => {
  event.preventDefault();

  if (!selectedItem) return;

  setReadingSaving(true);
  setReadingError(null);

  try {
await saveReadingLog(
  {
    item_id: selectedItem.id,
    reading_date: readingDate,
    pages_read: Number(readingPages),
    notes: readingNotes.trim() || null,
  },
  editingReadingLogId ?? undefined
);

    setReadingPages("");
    setReadingNotes("");
    setEditingReadingLogId(null);
  } catch (err) {
    setReadingError(
      err instanceof Error
        ? err.message
        : "Não foi possível salvar o registro."
    );
  } finally {
    setReadingSaving(false);
  }
};

const handleEditReadingLog = (log: {
  id: string;
  reading_date: string;
  pages_read: number;
  notes: string | null;
}) => {
  setEditingReadingLogId(log.id);
  setReadingDate(log.reading_date);
  setReadingPages(String(log.pages_read));
  setReadingNotes(log.notes ?? "");
  setReadingError(null);
};

const handleDeleteReadingLog = async (id: string) => {
  const confirmed = window.confirm(
    "Deseja realmente excluir este registro de leitura?"
  );

  if (!confirmed) return;

  try {
    await deleteReadingLog(id);

    if (editingReadingLogId === id) {
      setEditingReadingLogId(null);
      setReadingPages("");
      setReadingNotes("");
    }
  } catch (err) {
    window.alert(
      err instanceof Error
        ? err.message
        : "Não foi possível excluir o registro."
    );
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

    const handleRemoveMarathonItem = async (itemId: string) => {
    if (!selectedMarathon) return;

    try {
      await removeItemFromMarathon(selectedMarathon.id, itemId);
    } catch (err) {
      window.alert(
        err instanceof Error
          ? err.message
          : "Não foi possível remover o título."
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
      
            <LibraryHeader
        activeSection={activeSection}
        statistics={statistics}
        onAddItem={openNewItem}
        onAddMarathon={openNewMarathon}
      />

      <LibraryNavigation
  activeSection={activeSection}
  items={items}
  marathons={marathons}
  onSectionChange={(section) => {
    setActiveSection(section);
    resetFilters();
    setSelectedItem(null);
    setSelectedMarathon(null);
  }}
/>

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
  <MarathonCollection
    marathons={marathons}
    getMarathonItems={getMarathonItems}
    onSelect={setSelectedMarathon}
    onCreate={openNewMarathon}
  />
) : (
        <div className="space-y-4">
          {/* ESTATÍSTICAS DE LEITURA */}
          {activeSection === "livro" && (
            <LibraryInsights
              items={items}
              readingLogs={readingLogs}
            />
          )}

        {/* ROLETA DE LIVROS */}
        {activeSection === "livro" && (
          <MediaRoulette
            items={items}
            mediaType="livro"
            mediaLabel="Livros"
            onSelect={(item) => setSelectedItem(item)}
          />
        )}

        {/* ROLETA DE FILMES */}
        {activeSection === "filme" && (
          <MediaRoulette
            items={items}
            mediaType="filme"
            mediaLabel="Filmes"
            onSelect={(item) => setSelectedItem(item)}
          />
        )}

        {/* DASHBOARD DE SÉRIES E ANIMES */}
        {(activeSection === "serie" || activeSection === "anime") && (
          <SeriesDashboard
            items={items}
            seasons={seriesSeasons}
            episodes={seriesEpisodes}
            watchLogs={seriesWatchLogs}
            getMonthlyStats={getMonthlySeriesStats}
          />
        )}

<LibraryFilters
  activeSection={activeSection}
  search={search}
  setSearch={setSearch}
  statusFilter={statusFilter}
  setStatusFilter={setStatusFilter}
  availableGenres={availableGenres}
  selectedGenres={selectedGenres}
  setSelectedGenres={setSelectedGenres}
  sizeFilter={sizeFilter}
  setSizeFilter={setSizeFilter}
  ratingFilter={ratingFilter}
  setRatingFilter={setRatingFilter}
/>
          
{/* COLEÇÃO DE FILMES */}
{activeSection === "filme" ? (
  <MovieCollection
    items={items}
    search={search}
    statusFilter={statusFilter}
    onSelect={(item) => setSelectedItem(item)}
  />
) : (
  <>
    {/* LISTA DOS DEMAIS TÍTULOS */}
<LibraryItemCollection
  items={filteredItems}
  hasActiveFilters={
    Boolean(search.trim()) ||
    statusFilter !== "todos" ||
    selectedGenres.length > 0 ||
    sizeFilter !== "todos" ||
    ratingFilter !== "todos"
  }
  getElapsedDays={getElapsedDays}
  onSelect={setSelectedItem}
  onAdd={openNewItem}
/>
  </>
)}

        </div>
      )}

<LibraryItemModal
  open={itemModalOpen}
  editingItem={editingItem}
  selectedMediaTypeForForm={selectedMediaTypeForForm}
  setSelectedMediaTypeForForm={setSelectedMediaTypeForForm}
  itemForm={itemForm}
  setItemForm={setItemForm}
  saving={saving}
  actionError={actionError}
  onClose={() => setItemModalOpen(false)}
  onSubmit={handleSaveItem}
/>

<MarathonModal
  open={marathonModalOpen}
  editingMarathon={editingMarathon}
  title={marathonTitle}
  setTitle={setMarathonTitle}
  description={marathonDescription}
  setDescription={setMarathonDescription}
  selectedItems={marathonSelectedItems}
  toggleItem={toggleMarathonItem}
  items={items}
  saving={saving}
  actionError={actionError}
  onClose={() => setMarathonModalOpen(false)}
  onSubmit={handleSaveMarathon}
/>


      {selectedItem && (
  <LibraryItemDetailsModal
    item={selectedItem}
    elapsedDays={getElapsedDays(
      selectedItem.started_at,
      selectedItem.completed_at
    )}
    onClose={() => setSelectedItem(null)}
    onDelete={handleDeleteItem}
    onEdit={openEditItem}
    onStatusChange={handleItemStatusChange}
    seriesTrackerProps={{
      itemId: selectedItem.id,
      seasons: seriesSeasons.filter(
        (season) => season.item_id === selectedItem.id
      ),
      episodes: seriesEpisodes,
      watchLogs: seriesWatchLogs,
      progress: getSeriesProgress(selectedItem.id),
      onCreateSeason: createSeriesSeason,
      onUpdateSeason: updateSeriesSeason,
      onDeleteSeason: deleteSeriesSeason,
      onCreateEpisode: createSeriesEpisode,
      onUpdateEpisode: updateSeriesEpisode,
      onDeleteEpisode: deleteSeriesEpisode,
      onSaveWatchLog: saveSeriesWatchLog,
      onDeleteWatchLog: deleteSeriesWatchLog,
      getWatchLogs: getSeriesWatchLogs,
    }}
    readingDiaryProps={{
      pagesRead: getBookPagesRead(selectedItem.id),
      logs: getBookReadingLogs(selectedItem.id),
      readingDate,
      setReadingDate,
      readingPages,
      setReadingPages,
      readingNotes,
      setReadingNotes,
      readingSaving,
      readingError,
      editingReadingLogId,
      onSubmit: handleSaveReading,
      onCancelEdit: () => {
        setEditingReadingLogId(null);
        setReadingPages("");
        setReadingNotes("");
        setReadingDate(new Date().toISOString().slice(0, 10));
        setReadingError(null);
      },
      onEditLog: handleEditReadingLog,
      onDeleteLog: handleDeleteReadingLog,
    }}
  />
)}

      {selectedMarathon && (
        <MarathonDetailsModal
          marathon={selectedMarathon}
          items={getMarathonItems(selectedMarathon.id)}
          statusLabels={statusLabels}
          onClose={() => setSelectedMarathon(null)}
          onStatusChange={handleMarathonStatus}
          onRemoveItem={handleRemoveMarathonItem}
          onDelete={handleDeleteMarathon}
          onEdit={openEditMarathon}
        />
      )}
    </div>
  );
}