
import { useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  History,
  Plus,
  Trash2,
  Pencil,
  Save,
} from "lucide-react";

import type {
  LibrarySeriesSeason,
  LibrarySeriesEpisode,
  LibrarySeriesWatchLog,
  LibrarySeriesSeasonInput,
  LibrarySeriesEpisodeInput,
  LibrarySeriesWatchLogInput,
  LibrarySeriesProgress,
} from "../types";

interface SeriesTrackerProps {
  itemId: string;
  seasons: LibrarySeriesSeason[];
  episodes: LibrarySeriesEpisode[];
  watchLogs: LibrarySeriesWatchLog[];
  progress: LibrarySeriesProgress;

  onCreateSeason: (
    input: LibrarySeriesSeasonInput
  ) => Promise<LibrarySeriesSeason>;

  onUpdateSeason: (
    id: string,
    input: Partial<LibrarySeriesSeasonInput>
  ) => Promise<LibrarySeriesSeason>;

  onDeleteSeason: (id: string) => Promise<void>;

  onCreateEpisode: (
    input: LibrarySeriesEpisodeInput
  ) => Promise<LibrarySeriesEpisode>;

  onUpdateEpisode: (
    id: string,
    input: Partial<LibrarySeriesEpisodeInput>
  ) => Promise<LibrarySeriesEpisode>;

  onDeleteEpisode: (id: string) => Promise<void>;

  onSaveWatchLog: (
    input: LibrarySeriesWatchLogInput,
    logId?: string
  ) => Promise<LibrarySeriesWatchLog>;

  onDeleteWatchLog: (id: string) => Promise<void>;

  getWatchLogs: (itemId: string) => LibrarySeriesWatchLog[];
}

function formatDate(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("pt-BR");
}

export default function SeriesTracker({
  itemId,
  seasons,
  episodes,
  watchLogs,
  progress,
  onCreateSeason,
  onUpdateSeason,
  onDeleteSeason,
  onCreateEpisode,
  onUpdateEpisode,
  onDeleteEpisode,
  onSaveWatchLog,
  onDeleteWatchLog,
  getWatchLogs,
}: SeriesTrackerProps) {
    const [expandedSeasons, setExpandedSeasons] = useState<string[]>([]);
  const [showSeasonForm, setShowSeasonForm] = useState(false);

  const [seasonNumber, setSeasonNumber] = useState("");
  const [episodeCount, setEpisodeCount] = useState("");
  const [seasonTitle, setSeasonTitle] = useState("");

  const [editingSeasonId, setEditingSeasonId] = useState<string | null>(null);
  const [seasonNumberDraft, setSeasonNumberDraft] = useState("");
  const [seasonTitleDraft, setSeasonTitleDraft] = useState("");

  const [showEpisodeForm, setShowEpisodeForm] = useState<string | null>(null);
  const [episodeNumberDraft, setEpisodeNumberDraft] = useState("");
  const [episodeTitleDraft, setEpisodeTitleDraft] = useState("");
  const [episodeDurationDraft, setEpisodeDurationDraft] = useState("");

  const [editingEpisodeId, setEditingEpisodeId] = useState<string | null>(null);
  const [editingEpisodeNumber, setEditingEpisodeNumber] = useState("");
  const [editingEpisodeTitle, setEditingEpisodeTitle] = useState("");

  const [editingDurationId, setEditingDurationId] = useState<string | null>(
    null
  );
  const [durationDraft, setDurationDraft] = useState("");

  const [editingLogId, setEditingLogId] = useState<string | null>(null);
  const [logDateDraft, setLogDateDraft] = useState("");
  const [logDurationDraft, setLogDurationDraft] = useState("");
  const [logNotesDraft, setLogNotesDraft] = useState("");

  const [watchDate, setWatchDate] = useState(
    new Date().toISOString().slice(0, 10)
  );

  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const toggleSeason = (seasonId: string) => {
    setExpandedSeasons((current) =>
      current.includes(seasonId)
        ? current.filter((id) => id !== seasonId)
        : [...current, seasonId]
    );
  };

  const handleCreateSeason = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setSaving(true);
    setActionError(null);

    try {
      await onCreateSeason({
        item_id: itemId,
        season_number: Number(seasonNumber),
        title: seasonTitle.trim() || null,
        episode_count: Number(episodeCount),
      });

      setSeasonNumber("");
      setEpisodeCount("");
      setSeasonTitle("");
      setShowSeasonForm(false);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Não foi possível criar a temporada."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleWatchEpisode = async (episodeId: string) => {
    setSaving(true);
    setActionError(null);

    try {
      await onSaveWatchLog({
        episode_id: episodeId,
        watched_date: watchDate,
      });
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Não foi possível registrar a visualização."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDuration = async (episodeId: string) => {
    const trimmedDuration = durationDraft.trim();

    const duration = trimmedDuration
      ? Number(trimmedDuration)
      : null;

    if (
      duration !== null &&
      (!Number.isInteger(duration) || duration <= 0)
    ) {
      setActionError("A duração precisa ser um número inteiro maior que zero.");
      return;
    }

    setSaving(true);
    setActionError(null);

    try {
      await onUpdateEpisode(episodeId, {
        duration_minutes: duration,
      });

      setEditingDurationId(null);
      setDurationDraft("");
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Não foi possível atualizar a duração do episódio."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSeason = async (season: LibrarySeriesSeason) => {
    const confirmed = window.confirm(
      `Excluir a temporada ${season.season_number}? Os episódios e registros relacionados também serão excluídos.`
    );

    if (!confirmed) return;

    try {
      await onDeleteSeason(season.id);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Não foi possível excluir a temporada."
      );
    }
  };

  const handleDeleteLog = async (logId: string) => {
    const confirmed = window.confirm(
      "Excluir este registro de visualização?"
    );

    if (!confirmed) return;

    try {
      await onDeleteWatchLog(logId);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Não foi possível excluir o registro."
      );
    }
  };

  const handleUpdateSeason = async (season: LibrarySeriesSeason) => {
    const number = Number(seasonNumberDraft);

    if (!Number.isInteger(number) || number <= 0) {
      setActionError("O número da temporada precisa ser maior que zero.");
      return;
    }

    setSaving(true);
    setActionError(null);

    try {
      await onUpdateSeason(season.id, {
        season_number: number,
        title: seasonTitleDraft.trim() || null,
      });

      setEditingSeasonId(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Não foi possível editar a temporada."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCreateEpisode = async (
    event: React.FormEvent<HTMLFormElement>,
    seasonId: string
  ) => {
    event.preventDefault();

    const number = Number(episodeNumberDraft);
    const duration = episodeDurationDraft.trim()
      ? Number(episodeDurationDraft)
      : null;

    if (!Number.isInteger(number) || number <= 0) {
      setActionError("O número do episódio precisa ser maior que zero.");
      return;
    }

    if (
      duration !== null &&
      (!Number.isInteger(duration) || duration <= 0)
    ) {
      setActionError("A duração precisa ser um número inteiro maior que zero.");
      return;
    }

    setSaving(true);
    setActionError(null);

    try {
      await onCreateEpisode({
        season_id: seasonId,
        episode_number: number,
        title: episodeTitleDraft.trim() || null,
        duration_minutes: duration,
      });

      setEpisodeNumberDraft("");
      setEpisodeTitleDraft("");
      setEpisodeDurationDraft("");
      setShowEpisodeForm(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Não foi possível criar o episódio."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateEpisodeDetails = async (episode: LibrarySeriesEpisode) => {
    const number = Number(editingEpisodeNumber);

    if (!Number.isInteger(number) || number <= 0) {
      setActionError("O número do episódio precisa ser maior que zero.");
      return;
    }

    setSaving(true);
    setActionError(null);

    try {
      await onUpdateEpisode(episode.id, {
        episode_number: number,
        title: editingEpisodeTitle.trim() || null,
      });

      setEditingEpisodeId(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Não foi possível editar o episódio."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEpisode = async (episode: LibrarySeriesEpisode) => {
    const confirmed = window.confirm(
      `Excluir o episódio ${episode.episode_number}? Os registros de visualização relacionados também serão excluídos.`
    );

    if (!confirmed) return;

    try {
      await onDeleteEpisode(episode.id);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Não foi possível excluir o episódio."
      );
    }
  };

  const handleUpdateLog = async (log: LibrarySeriesWatchLog) => {
    const duration = logDurationDraft.trim()
      ? Number(logDurationDraft)
      : null;

    if (
      duration !== null &&
      (!Number.isInteger(duration) || duration <= 0)
    ) {
      setActionError("A duração precisa ser um número inteiro maior que zero.");
      return;
    }

    setSaving(true);
    setActionError(null);

    try {
      await onSaveWatchLog(
        {
          episode_id: log.episode_id,
          watched_date: logDateDraft,
          duration_minutes: duration,
          notes: logNotesDraft.trim() || null,
        },
        log.id
      );

      setEditingLogId(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Não foi possível editar o registro."
      );
    } finally {
      setSaving(false);
    }
  };

  const history = getWatchLogs(itemId);

  return (
    <section className="space-y-4 rounded-2xl border border-violet-500/20 bg-violet-500/[0.035] p-4">
      {/* CABEÇALHO E PROGRESSO GERAL */}
      <div>
        <div className="flex items-center gap-2">
          <Eye size={18} className="text-violet-300" />
          <h4 className="font-semibold text-white">
            Acompanhamento da série
          </h4>
        </div>

        <p className="mt-1 text-xs text-slate-400">
          Gerencie temporadas, episódios e seu histórico de visualização.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Metric
          label="Temporadas"
          value={String(progress.totalSeasons)}
        />
        <Metric
          label="Episódios"
          value={`${progress.watchedEpisodes}/${progress.totalEpisodes}`}
        />
        <Metric
          label="Visualizações"
          value={String(progress.totalViews)}
        />
        <Metric
          label="Tempo assistido"
          value={`${Math.floor(progress.totalMinutesWatched / 60)}h ${progress.totalMinutesWatched % 60}min`}
        />
      </div>

      <div>
        <div className="mb-2 flex justify-between text-xs text-slate-400">
          <span>Progresso geral</span>
          <strong className="text-violet-300">
            {Math.round(progress.progressPercentage)}%
          </strong>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-violet-500 transition-all"
            style={{
              width: `${progress.progressPercentage}%`,
            }}
          />
        </div>
      </div>

      {/* TEMPORADAS */}
      <div className="space-y-3 border-t border-white/[0.07] pt-4">
        <div className="flex items-center justify-between gap-3">
          <h5 className="font-semibold text-white">
            Temporadas
          </h5>

          <button
            type="button"
            onClick={() => {
              setShowSeasonForm((current) => !current);
              setActionError(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-violet-500"
          >
            <Plus size={14} />
            Nova temporada
          </button>
        </div>

        {showSeasonForm && (
          <form
            onSubmit={handleCreateSeason}
            className="space-y-3 rounded-xl border border-white/[0.08] bg-[#10141d] p-3"
          >
            <p className="text-sm font-medium text-white">
              Cadastrar temporada
            </p>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Número da temporada">
                <input
                  type="number"
                  required
                  min="1"
                  value={seasonNumber}
                  onChange={(event) => setSeasonNumber(event.target.value)}
                  className="form-input"
                  placeholder="Ex.: 1"
                />
              </Field>

              <Field label="Quantidade de episódios">
                <input
                  type="number"
                  required
                  min="0"
                  value={episodeCount}
                  onChange={(event) => setEpisodeCount(event.target.value)}
                  className="form-input"
                  placeholder="Ex.: 12"
                />
              </Field>
            </div>

            <Field label="Nome da temporada (opcional)">
              <input
                value={seasonTitle}
                onChange={(event) => setSeasonTitle(event.target.value)}
                className="form-input"
                placeholder="Ex.: A batalha de..."
              />
            </Field>

            <p className="text-xs text-slate-500">
              Os episódios serão criados automaticamente e numerados de 1 até
              a quantidade informada.
            </p>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSeasonForm(false)}
                className="rounded-lg px-3 py-2 text-xs text-slate-400 hover:bg-white/5"
              >
                Cancelar
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
              >
                {saving ? "Salvando..." : "Criar temporada"}
              </button>
            </div>
          </form>
        )}

        {seasons.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/10 p-5 text-center">
            <CalendarDays
              size={23}
              className="mx-auto text-slate-500"
            />
            <p className="mt-2 text-sm text-slate-300">
              Nenhuma temporada cadastrada.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Adicione a primeira temporada para começar o acompanhamento.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {seasons
              .slice()
              .sort((a, b) => a.season_number - b.season_number)
              .map((season) => {
                const seasonData = progress.seasons.find(
                  (entry) => entry.season.id === season.id
                );

                const seasonEpisodes = episodes
                  .filter((episode) => episode.season_id === season.id)
                  .sort(
                    (a, b) => a.episode_number - b.episode_number
                  );

                const expanded = expandedSeasons.includes(season.id);

                const percentage =
                  seasonData?.progressPercentage ?? 0;

                return (
                  <div
                    key={season.id}
                    className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#10141d]"
                  >
                    <div className="flex items-center gap-2 p-3">
  <button
    type="button"
    onClick={() => toggleSeason(season.id)}
    className="flex min-w-0 flex-1 items-center gap-3 text-left"
  >
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-sm font-bold text-violet-300">
      {season.season_number}
    </div>

    <div className="min-w-0 flex-1">
      <p className="truncate text-sm font-semibold text-white">
        {season.title?.trim() ||
          `Temporada ${season.season_number}`}
      </p>

      <p className="mt-0.5 text-xs text-slate-500">
        {seasonData?.watchedEpisodes ?? 0}/
        {seasonEpisodes.length} episódios assistidos
      </p>
    </div>

    <span className="text-xs font-semibold text-violet-300">
      {Math.round(percentage)}%
    </span>

    {expanded ? (
      <ChevronUp size={17} className="shrink-0 text-slate-400" />
    ) : (
      <ChevronDown size={17} className="shrink-0 text-slate-400" />
    )}
  </button>

  <button
    type="button"
    title="Editar temporada"
    onClick={() => {
      setEditingSeasonId(season.id);
      setSeasonNumberDraft(String(season.season_number));
      setSeasonTitleDraft(season.title ?? "");
      setActionError(null);
    }}
    className="rounded-lg p-2 text-slate-400 transition hover:bg-violet-500/10 hover:text-violet-300"
  >
    <Pencil size={15} />
  </button>

  <button
    type="button"
    title="Excluir temporada"
    onClick={() => handleDeleteSeason(season)}
    className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-300"
  >
    <Trash2 size={15} />
  </button>
</div>

{editingSeasonId === season.id && (
  <div className="space-y-3 border-t border-white/[0.07] bg-white/[0.02] p-3">
    <p className="text-xs font-semibold text-white">
      Editar temporada
    </p>

    <div className="grid grid-cols-2 gap-3">
      <Field label="Número">
        <input
          type="number"
          min="1"
          value={seasonNumberDraft}
          onChange={(event) => setSeasonNumberDraft(event.target.value)}
          className="form-input"
        />
      </Field>

      <Field label="Nome">
        <input
          value={seasonTitleDraft}
          onChange={(event) => setSeasonTitleDraft(event.target.value)}
          className="form-input"
          placeholder="Nome opcional"
        />
      </Field>
    </div>

    <div className="flex justify-end gap-2">
      <button
        type="button"
        onClick={() => setEditingSeasonId(null)}
        className="rounded-lg px-3 py-2 text-xs text-slate-400 hover:bg-white/5"
      >
        Cancelar
      </button>

      <button
        type="button"
        disabled={saving}
        onClick={() => handleUpdateSeason(season)}
        className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
      >
        <Save size={13} />
        {saving ? "Salvando..." : "Salvar"}
      </button>
    </div>
  </div>
)}

                    <div className="px-3 pb-3">
                      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-violet-500 transition-all"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>

                    {expanded && (
                      <div className="space-y-2 border-t border-white/[0.07] p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
    Episódios
  </p>

  <div className="flex items-center gap-2">
    <span className="text-xs text-slate-500">
      {seasonEpisodes.length} cadastrados
    </span>

    <button
      type="button"
      onClick={() => {
        setShowEpisodeForm(
          showEpisodeForm === season.id ? null : season.id
        );
        setEpisodeNumberDraft(
          String(seasonEpisodes.length + 1)
        );
        setEpisodeTitleDraft("");
        setEpisodeDurationDraft("");
        setActionError(null);
      }}
      className="inline-flex items-center gap-1 rounded-lg bg-violet-500/10 px-2.5 py-1.5 text-xs font-medium text-violet-300 hover:bg-violet-500/20"
    >
      <Plus size={13} />
      Adicionar episódio
    </button>
  </div>
</div>

{showEpisodeForm === season.id && (
  <form
    onSubmit={(event) => handleCreateEpisode(event, season.id)}
    className="space-y-3 rounded-xl border border-violet-500/20 bg-[#10141d] p-3"
  >
    <p className="text-xs font-semibold text-white">
      Novo episódio
    </p>

    <div className="grid grid-cols-2 gap-3">
      <Field label="Número do episódio">
        <input
          type="number"
          min="1"
          required
          value={episodeNumberDraft}
          onChange={(event) => setEpisodeNumberDraft(event.target.value)}
          className="form-input"
          placeholder="Ex.: 13"
        />
      </Field>

      <Field label="Duração (minutos)">
        <input
          type="number"
          min="1"
          value={episodeDurationDraft}
          onChange={(event) => setEpisodeDurationDraft(event.target.value)}
          className="form-input"
          placeholder="Ex.: 42"
        />
      </Field>
    </div>

    <Field label="Título (opcional)">
      <input
        value={episodeTitleDraft}
        onChange={(event) => setEpisodeTitleDraft(event.target.value)}
        className="form-input"
        placeholder="Nome do episódio"
      />
    </Field>

    <div className="flex justify-end gap-2">
      <button
        type="button"
        onClick={() => setShowEpisodeForm(null)}
        className="rounded-lg px-3 py-2 text-xs text-slate-400 hover:bg-white/5"
      >
        Cancelar
      </button>

      <button
        type="submit"
        disabled={saving}
        className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
      >
        {saving ? "Salvando..." : "Criar episódio"}
      </button>
    </div>
  </form>
)}

                        {seasonEpisodes.length === 0 ? (
                          <p className="text-xs text-slate-500">
                            Esta temporada ainda não possui episódios.
                          </p>
                        ) : (
                          seasonEpisodes.map((episode) => {
                            const episodeLogs = watchLogs
                              .filter(
                                (log) => log.episode_id === episode.id
                              )
                              .sort((a, b) =>
                                b.watched_date.localeCompare(a.watched_date)
                              );

                            const watched = episodeLogs.length > 0;

                                                        return (
                              <div
                                key={episode.id}
                                className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3"
                              >
                                <div className="flex flex-wrap items-center gap-2">
  <div
    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
      watched
        ? "bg-emerald-500/10 text-emerald-300"
        : "bg-white/5 text-slate-400"
    }`}
  >
    {watched ? (
      <Check size={15} />
    ) : (
      <span className="text-xs font-semibold">
        {episode.episode_number}
      </span>
    )}
  </div>

  <div className="min-w-0 flex-1">
    <p className="text-sm font-medium text-white">
      E{String(episode.episode_number).padStart(2, "0")}
      {episode.title ? ` · ${episode.title}` : ""}
    </p>

    <p className="mt-0.5 text-xs text-slate-500">
      {episode.duration_minutes
        ? `${episode.duration_minutes} min`
        : "Duração não informada"}
      {watched
        ? ` · ${episodeLogs.length} visualização(ões)`
        : " · Não assistido"}
    </p>
  </div>

  <button
    type="button"
    disabled={saving}
    onClick={() => handleWatchEpisode(episode.id)}
    className="rounded-lg border border-violet-500/20 bg-violet-500/10 px-3 py-2 text-xs font-medium text-violet-200 transition hover:bg-violet-500/20 disabled:opacity-50"
  >
    {watched ? "Reassistir" : "Assistido"}
  </button>

  <button
    type="button"
    title="Editar episódio"
    onClick={() => {
      setEditingEpisodeId(
        editingEpisodeId === episode.id ? null : episode.id
      );
      setEditingEpisodeNumber(String(episode.episode_number));
      setEditingEpisodeTitle(episode.title ?? "");
      setActionError(null);
    }}
    className="rounded-lg p-2 text-slate-400 hover:bg-violet-500/10 hover:text-violet-300"
  >
    <Pencil size={14} />
  </button>

  <button
    type="button"
    title="Excluir episódio"
    onClick={() => handleDeleteEpisode(episode)}
    className="rounded-lg p-2 text-slate-500 hover:bg-rose-500/10 hover:text-rose-300"
  >
    <Trash2 size={14} />
  </button>
</div>

{editingEpisodeId === episode.id && (
  <div className="mt-3 space-y-3 rounded-lg border border-white/[0.08] bg-[#10141d] p-3">
    <p className="text-xs font-semibold text-white">
      Editar episódio
    </p>

    <div className="grid grid-cols-2 gap-3">
      <Field label="Número">
        <input
          type="number"
          min="1"
          value={editingEpisodeNumber}
          onChange={(event) =>
            setEditingEpisodeNumber(event.target.value)
          }
          className="form-input"
        />
      </Field>

      <Field label="Título">
        <input
          value={editingEpisodeTitle}
          onChange={(event) =>
            setEditingEpisodeTitle(event.target.value)
          }
          className="form-input"
          placeholder="Título opcional"
        />
      </Field>
    </div>

    <div className="flex justify-end gap-2">
      <button
        type="button"
        onClick={() => setEditingEpisodeId(null)}
        className="rounded-lg px-3 py-2 text-xs text-slate-400 hover:bg-white/5"
      >
        Cancelar
      </button>

      <button
        type="button"
        disabled={saving}
        onClick={() => handleUpdateEpisodeDetails(episode)}
        className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
      >
        {saving ? "Salvando..." : "Salvar"}
      </button>
    </div>
  </div>
)}

                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                  {editingDurationId === episode.id ? (
                                    <>
                                      <label className="text-xs text-slate-400">
                                        Duração (min):
                                      </label>

                                      <input
                                        type="number"
                                        min="1"
                                        value={durationDraft}
                                        onChange={(event) =>
                                          setDurationDraft(event.target.value)
                                        }
                                        placeholder="Ex.: 42"
                                        className="w-24 rounded-lg border border-white/10 bg-[#10141d] px-2.5 py-2 text-xs text-white outline-none focus:border-violet-500/50"
                                      />

                                      <button
                                        type="button"
                                        disabled={saving}
                                        onClick={() =>
                                          handleSaveDuration(episode.id)
                                        }
                                        className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
                                      >
                                        {saving ? "Salvando..." : "Salvar"}
                                      </button>

                                      <button
                                        type="button"
                                        disabled={saving}
                                        onClick={() => {
                                          setEditingDurationId(null);
                                          setDurationDraft("");
                                          setActionError(null);
                                        }}
                                        className="rounded-lg px-2 py-2 text-xs text-slate-400 hover:bg-white/5"
                                      >
                                        Cancelar
                                      </button>
                                    </>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingDurationId(episode.id);
                                        setDurationDraft(
                                          episode.duration_minutes?.toString() ?? ""
                                        );
                                        setActionError(null);
                                      }}
                                      className="text-xs text-violet-300 transition hover:text-violet-200"
                                    >
                                      {episode.duration_minutes
                                        ? "Editar duração"
                                        : "+ Informar duração"}
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        )}
      </div>

      {/* HISTÓRICO */}
      <div className="space-y-3 border-t border-white/[0.07] pt-4">
        <div className="flex items-center gap-2">
          <History size={17} className="text-violet-300" />
          <h5 className="font-semibold text-white">
            Histórico de visualização
          </h5>
        </div>

        <Field label="Data da visualização">
          <input
            type="date"
            value={watchDate}
            onChange={(event) => setWatchDate(event.target.value)}
            className="form-input"
          />
        </Field>

        {history.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/10 p-4 text-center text-xs text-slate-500">
            Nenhuma visualização registrada ainda.
          </p>
        ) : (
          <div className="max-h-72 space-y-2 overflow-y-auto">
            {history.map((log) => {
              const episode = episodes.find(
                (entry) => entry.id === log.episode_id
              );

              const season = episode
                ? seasons.find((entry) => entry.id === episode.season_id)
                : null;

              return (
                <div
  key={log.id}
  className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3"
>
  <div className="flex items-center gap-3">
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-300">
      <Check size={16} />
    </div>

    <div className="min-w-0 flex-1">
      <p className="text-sm font-medium text-white">
        {season ? `T${season.season_number} · ` : ""}
        {episode ? `E${episode.episode_number}` : "Episódio"}
        {episode?.title ? ` · ${episode.title}` : ""}
      </p>

      <p className="mt-0.5 text-xs text-slate-500">
        {formatDate(log.watched_date)}
        {log.duration_minutes
          ? ` · ${log.duration_minutes} min`
          : ""}
      </p>

      {log.notes && (
        <p className="mt-1 text-xs text-slate-400">
          {log.notes}
        </p>
      )}
    </div>

    <button
      type="button"
      title="Editar registro"
      onClick={() => {
        setEditingLogId(
          editingLogId === log.id ? null : log.id
        );
        setLogDateDraft(log.watched_date);
        setLogDurationDraft(
          log.duration_minutes?.toString() ?? ""
        );
        setLogNotesDraft(log.notes ?? "");
        setActionError(null);
      }}
      className="rounded-lg p-2 text-slate-400 hover:bg-violet-500/10 hover:text-violet-300"
    >
      <Pencil size={14} />
    </button>

    <button
      type="button"
      title="Excluir registro"
      onClick={() => handleDeleteLog(log.id)}
      className="rounded-lg p-2 text-slate-500 hover:bg-rose-500/10 hover:text-rose-300"
    >
      <Trash2 size={15} />
    </button>
  </div>

  {editingLogId === log.id && (
    <div className="mt-3 space-y-3 border-t border-white/[0.07] pt-3">
      <Field label="Data da visualização">
        <input
          type="date"
          value={logDateDraft}
          onChange={(event) => setLogDateDraft(event.target.value)}
          className="form-input"
        />
      </Field>

      <Field label="Duração assistida (minutos)">
        <input
          type="number"
          min="1"
          value={logDurationDraft}
          onChange={(event) =>
            setLogDurationDraft(event.target.value)
          }
          className="form-input"
          placeholder="Ex.: 42"
        />
      </Field>

      <Field label="Observações">
        <textarea
          value={logNotesDraft}
          onChange={(event) => setLogNotesDraft(event.target.value)}
          className="form-input min-h-20 resize-y"
          placeholder="Ex.: Assisti novamente com amigos..."
        />
      </Field>

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => setEditingLogId(null)}
          className="rounded-lg px-3 py-2 text-xs text-slate-400 hover:bg-white/5"
        >
          Cancelar
        </button>

        <button
          type="button"
          disabled={saving}
          onClick={() => handleUpdateLog(log)}
          className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
        >
          {saving ? "Salvando..." : "Salvar alterações"}
        </button>
      </div>
    </div>
  )}
</div>
              );
            })}
          </div>
        )}
      </div>

      {actionError && (
        <p className="rounded-lg bg-rose-500/10 p-3 text-xs text-rose-300">
          {actionError}
        </p>
      )}

      <p className="flex items-center gap-2 text-[11px] text-slate-500">
        <Clock size={13} />
        Reassistir um episódio cria uma nova visualização, sem duplicar o progresso.
      </p>
    </section>
  );
}

function Metric({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
      <p className="text-[10px] text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-semibold text-white">{value}</p>
    </div>
  );
}

function Field({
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
