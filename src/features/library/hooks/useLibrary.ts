import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

import type {
  LibraryItem,
  LibraryItemInput,
  LibraryMarathon,
  LibraryMarathonInput,
  LibraryMarathonItem,
  LibraryReadingLog,
  LibraryReadingLogInput,
  LibraryMonthlyStats,
  LibraryGenreStats,
  MarathonItemInput,
  MediaType,
  LibrarySeriesSeason,
  LibrarySeriesEpisode,
  LibrarySeriesWatchLog,
  LibrarySeriesSeasonInput,
  LibrarySeriesEpisodeInput,
  LibrarySeriesWatchLogInput,
  LibrarySeriesProgress,
  LibrarySeriesMonthlyStats,
} from "../types";

export function useLibrary() {
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [marathons, setMarathons] = useState<LibraryMarathon[]>([]);
  const [marathonItems, setMarathonItems] = useState<
    LibraryMarathonItem[]
  >([]);
  const [readingLogs, setReadingLogs] = useState<
    LibraryReadingLog[]
  >([]);

  // Estados das séries
  const [seriesSeasons, setSeriesSeasons] = useState<
    LibrarySeriesSeason[]
  >([]);

  const [seriesEpisodes, setSeriesEpisodes] = useState<
    LibrarySeriesEpisode[]
  >([]);

  const [seriesWatchLogs, setSeriesWatchLogs] = useState<
    LibrarySeriesWatchLog[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // =====================================================
  // CARREGAMENTO DA BIBLIOTECA
  // =====================================================

    const loadLibrary = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [
        itemsResult,
        marathonsResult,
        marathonItemsResult,
        readingLogsResult,
        seriesSeasonsResult,
        seriesEpisodesResult,
        seriesWatchLogsResult,
      ] = await Promise.all([
        supabase
          .from("library_items")
          .select("*")
          .order("created_at", { ascending: false }),

        supabase
          .from("library_marathons")
          .select("*")
          .order("created_at", { ascending: false }),

        supabase
          .from("library_marathon_items")
          .select("*")
          .order("sort_order", { ascending: true }),

        supabase
          .from("library_reading_logs")
          .select("*")
          .order("reading_date", { ascending: false }),

        supabase
          .from("library_series_seasons")
          .select("*")
          .order("season_number", { ascending: true }),

        supabase
          .from("library_series_episodes")
          .select("*")
          .order("episode_number", { ascending: true }),

        supabase
          .from("library_series_watch_logs")
          .select("*")
          .order("watched_date", { ascending: false }),
      ]);

      if (itemsResult.error) throw itemsResult.error;
      if (marathonsResult.error) throw marathonsResult.error;
      if (marathonItemsResult.error) throw marathonItemsResult.error;
      if (readingLogsResult.error) throw readingLogsResult.error;
      if (seriesSeasonsResult.error) throw seriesSeasonsResult.error;
      if (seriesEpisodesResult.error) throw seriesEpisodesResult.error;
      if (seriesWatchLogsResult.error) throw seriesWatchLogsResult.error;

      setItems((itemsResult.data ?? []) as LibraryItem[]);
      setMarathons((marathonsResult.data ?? []) as LibraryMarathon[]);
      setMarathonItems((marathonItemsResult.data ?? []) as LibraryMarathonItem[]);
      setReadingLogs((readingLogsResult.data ?? []) as LibraryReadingLog[]);
      setSeriesSeasons((seriesSeasonsResult.data ?? []) as LibrarySeriesSeason[]);
      setSeriesEpisodes((seriesEpisodesResult.data ?? []) as LibrarySeriesEpisode[]);
      setSeriesWatchLogs((seriesWatchLogsResult.data ?? []) as LibrarySeriesWatchLog[]);
    } catch (err) {
      console.error("Erro ao carregar Biblioteca:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar a Biblioteca."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLibrary();
  }, [loadLibrary]);

  // =====================================================
  // CONTEÚDOS
  // =====================================================

  const createItem = async (input: LibraryItemInput) => {
    const { data, error } = await supabase
      .from("library_items")
      .insert(input)
      .select()
      .single();

    if (error) throw error;

    await loadLibrary();

    return data as LibraryItem;
  };

  const updateItem = async (
    id: string,
    input: Partial<LibraryItemInput>
  ) => {
    const { data, error } = await supabase
      .from("library_items")
      .update({
        ...input,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    await loadLibrary();

    return data as LibraryItem;
  };

  const deleteItem = async (id: string) => {
    const { error } = await supabase
      .from("library_items")
      .delete()
      .eq("id", id);

    if (error) throw error;

    await loadLibrary();
  };

  const changeItemStatus = async (
    item: LibraryItem,
    status: LibraryItem["status"]
  ) => {
    const today = new Date().toISOString().slice(0, 10);

    const updates: Partial<LibraryItemInput> = { status };

    if (status === "em_andamento" && !item.started_at) {
      updates.started_at = today;
    }

    if (status === "concluido") {
      if (!item.started_at) {
        updates.started_at = today;
      }

      updates.completed_at = today;
    }

    if (
      status === "planejado" ||
      status === "pausado" ||
      status === "abandonado"
    ) {
      updates.completed_at = null;
    }

    await updateItem(item.id, updates);
  };

  // =====================================================
  // REGISTROS DIÁRIOS DE LEITURA
  // =====================================================



const saveReadingLog = async (
  input: LibraryReadingLogInput,
  logId?: string
) => {
  if (!Number.isInteger(input.pages_read) || input.pages_read <= 0) {
    throw new Error(
      "A quantidade de páginas deve ser um número inteiro maior que zero."
    );
  }

  const book = items.find((item) => item.id === input.item_id);

  if (!book || book.media_type !== "livro") {
    throw new Error(
      "Não foi possível encontrar esse livro na Biblioteca."
    );
  }

  const logPayload = {
    item_id: input.item_id,
    reading_date: input.reading_date,
    pages_read: input.pages_read,
    notes: input.notes ?? null,
    updated_at: new Date().toISOString(),
  };

  let data;
  let error;

  if (logId) {
    const result = await supabase
      .from("library_reading_logs")
      .update(logPayload)
      .eq("id", logId)
      .select()
      .single();

    data = result.data;
    error = result.error;
  } else {
    const result = await supabase
      .from("library_reading_logs")
      .upsert(logPayload, {
        onConflict: "item_id,reading_date",
      })
      .select()
      .single();

    data = result.data;
    error = result.error;
  }

  if (error) throw error;

  const { data: logs, error: logsError } = await supabase
    .from("library_reading_logs")
    .select("pages_read")
    .eq("item_id", input.item_id);

  if (logsError) throw logsError;

  const totalPages = (logs ?? []).reduce(
    (total, log) => total + log.pages_read,
    0
  );

  const { error: progressError } = await supabase
    .from("library_items")
    .update({
      progress_current: totalPages,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.item_id);

  if (progressError) throw progressError;

  await loadLibrary();

  return data as LibraryReadingLog;
};



const deleteReadingLog = async (id: string) => {
  const logToDelete = readingLogs.find((log) => log.id === id);

  if (!logToDelete) {
    throw new Error("Registro de leitura não encontrado.");
  }

  const { error } = await supabase
    .from("library_reading_logs")
    .delete()
    .eq("id", id);

  if (error) throw error;

  const { data: logs, error: logsError } = await supabase
    .from("library_reading_logs")
    .select("pages_read")
    .eq("item_id", logToDelete.item_id);

  if (logsError) throw logsError;

  const totalPages = (logs ?? []).reduce(
    (total, log) => total + log.pages_read,
    0
  );

  const { error: progressError } = await supabase
    .from("library_items")
    .update({
      progress_current: totalPages,
      updated_at: new Date().toISOString(),
    })
    .eq("id", logToDelete.item_id);

  if (progressError) throw progressError;

  await loadLibrary();
};

  const getBookPagesRead = (itemId: string) => {
    return readingLogs
      .filter((log) => log.item_id === itemId)
      .reduce((total, log) => total + log.pages_read, 0);
  };

  const getBookReadingLogs = (itemId: string) => {
    return readingLogs
      .filter((log) => log.item_id === itemId)
      .sort((a, b) =>
        b.reading_date.localeCompare(a.reading_date)
      );
  };

  // =====================================================
  // ESTATÍSTICAS MENSAIS DE LEITURA
  // =====================================================

  const getMonthlyReadingStats = (
    year: number,
    month: number
  ): LibraryMonthlyStats => {
    if (!Number.isInteger(month) || month < 1 || month > 12) {
      throw new Error("O mês precisa estar entre 1 e 12.");
    }

    const monthString = String(month).padStart(2, "0");
    const monthPrefix = `${year}-${monthString}`;

    const logsOfMonth = readingLogs.filter((log) =>
      log.reading_date.startsWith(monthPrefix)
    );

    const totalPages = logsOfMonth.reduce(
      (total, log) => total + log.pages_read,
      0
    );

    const readingDays = new Set(
      logsOfMonth.map((log) => log.reading_date)
    ).size;

    const daysInMonth = new Date(year, month, 0).getDate();

    const completedBooks = items.filter(
      (item) =>
        item.media_type === "livro" &&
        item.status === "concluido" &&
        item.completed_at?.startsWith(monthPrefix)
    ).length;


const pagesByGenre = new Map<string, number>();

logsOfMonth.forEach((log) => {
  const book = items.find((item) => item.id === log.item_id);

  const genres =
    book?.genres?.length
      ? book.genres
      : book?.genre?.trim()
        ? [book.genre.trim()]
        : ["Sem gênero"];

  // Para evitar contar as mesmas páginas várias vezes,
  // usamos a primeira etiqueta como gênero principal nas estatísticas.
  const primaryGenre = genres[0];

  pagesByGenre.set(
    primaryGenre,
    (pagesByGenre.get(primaryGenre) ?? 0) + log.pages_read
  );
});

const genreBreakdown: LibraryGenreStats[] = Array.from(
  pagesByGenre.entries()
)
  .map(([genre, pages]) => ({
    genre,
    pages,
  }))
  .sort((a, b) => b.pages - a.pages);


    return {
      year,
      month,
      daysInMonth,
      totalPages,
      readingDays,
      averagePagesPerDay: totalPages / daysInMonth,
      averagePagesPerReadingDay:
        readingDays > 0 ? totalPages / readingDays : 0,
      completedBooks,
      genreBreakdown,
    };
  };

  // =====================================================
  // SÉRIES — TEMPORADAS E EPISÓDIOS
  // =====================================================

  const createSeriesSeason = async (
    input: LibrarySeriesSeasonInput
  ) => {
    const series = items.find(
      (item) => item.id === input.item_id
    );

    if (!series || !["serie", "anime"].includes(series.media_type)) {
      throw new Error("Série não encontrada na Biblioteca.");
    }

    if (
      !Number.isInteger(input.episode_count) ||
      input.episode_count < 0
    ) {
      throw new Error("A quantidade de episódios é inválida.");
    }

    const { data: season, error } = await supabase
      .from("library_series_seasons")
      .insert({
        ...input,
        user_id: series.user_id,
      })
      .select()
      .single();

    if (error) throw error;

    if (input.episode_count > 0) {
      const episodes = Array.from(
        { length: input.episode_count },
        (_, index) => ({
          user_id: series.user_id,
          season_id: season.id,
          episode_number: index + 1,
        })
      );

      const { error: episodesError } = await supabase
        .from("library_series_episodes")
        .insert(episodes);

      if (episodesError) {
        await supabase
          .from("library_series_seasons")
          .delete()
          .eq("id", season.id);

        throw episodesError;
      }
    }

    await loadLibrary();
    return season as LibrarySeriesSeason;
  };

  const updateSeriesSeason = async (
    id: string,
    input: Partial<LibrarySeriesSeasonInput>
  ) => {
    const { data, error } = await supabase
      .from("library_series_seasons")
      .update({
        ...input,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    await loadLibrary();
    return data as LibrarySeriesSeason;
  };

  const deleteSeriesSeason = async (id: string) => {
    const { error } = await supabase
      .from("library_series_seasons")
      .delete()
      .eq("id", id);

    if (error) throw error;

    await loadLibrary();
  };

  // =====================================================
  // SÉRIES — EPISÓDIOS
  // =====================================================

  const createSeriesEpisode = async (
    input: LibrarySeriesEpisodeInput
  ) => {
    const season = seriesSeasons.find(
      (item) => item.id === input.season_id
    );

    if (!season) {
      throw new Error("Temporada não encontrada.");
    }

    const { data, error } = await supabase
      .from("library_series_episodes")
      .insert({
        ...input,
        user_id: season.user_id,
      })
      .select()
      .single();

    if (error) throw error;

    const { error: countError } = await supabase
      .from("library_series_seasons")
      .update({
        episode_count: seriesEpisodes.filter(
          (episode) => episode.season_id === input.season_id
        ).length + 1,
        updated_at: new Date().toISOString(),
      })
      .eq("id", input.season_id);

    if (countError) throw countError;

    await loadLibrary();
    return data as LibrarySeriesEpisode;
  };

  const updateSeriesEpisode = async (
    id: string,
    input: Partial<LibrarySeriesEpisodeInput>
  ) => {
    const { data, error } = await supabase
      .from("library_series_episodes")
      .update({
        ...input,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    await loadLibrary();
    return data as LibrarySeriesEpisode;
  };

  const deleteSeriesEpisode = async (id: string) => {
    const episode = seriesEpisodes.find(
      (item) => item.id === id
    );

    if (!episode) {
      throw new Error("Episódio não encontrado.");
    }

    const { error } = await supabase
      .from("library_series_episodes")
      .delete()
      .eq("id", id);

    if (error) throw error;

    const remainingCount = seriesEpisodes.filter(
      (item) =>
        item.season_id === episode.season_id &&
        item.id !== id
    ).length;

    const { error: countError } = await supabase
      .from("library_series_seasons")
      .update({
        episode_count: remainingCount,
        updated_at: new Date().toISOString(),
      })
      .eq("id", episode.season_id);

    if (countError) throw countError;

    await loadLibrary();
  };

  // =====================================================
  // SÉRIES — HISTÓRICO DE VISUALIZAÇÃO
  // =====================================================

  const saveSeriesWatchLog = async (
    input: LibrarySeriesWatchLogInput,
    logId?: string
  ) => {
    const episode = seriesEpisodes.find(
      (item) => item.id === input.episode_id
    );

    if (!episode) {
      throw new Error("Episódio não encontrado.");
    }

    const season = seriesSeasons.find(
      (item) => item.id === episode.season_id
    );

    if (!season) {
      throw new Error("Temporada não encontrada.");
    }

    const duration =
      input.duration_minutes ?? episode.duration_minutes;

    if (
      duration !== null &&
      duration !== undefined &&
      (!Number.isInteger(duration) || duration <= 0)
    ) {
      throw new Error("A duração precisa ser maior que zero.");
    }

    const payload = {
      episode_id: input.episode_id,
      watched_date: input.watched_date,
      duration_minutes: duration ?? null,
      notes: input.notes ?? null,
    };

    let data;
    let error;

    if (logId) {
      const result = await supabase
        .from("library_series_watch_logs")
        .update(payload)
        .eq("id", logId)
        .select()
        .single();

      data = result.data;
      error = result.error;
    } else {
      const result = await supabase
        .from("library_series_watch_logs")
        .insert({
          ...payload,
          user_id: season.user_id,
        })
        .select()
        .single();

      data = result.data;
      error = result.error;
    }

    if (error) throw error;

    await loadLibrary();
    return data as LibrarySeriesWatchLog;
  };

  const deleteSeriesWatchLog = async (id: string) => {
    const { error } = await supabase
      .from("library_series_watch_logs")
      .delete()
      .eq("id", id);

    if (error) throw error;

    await loadLibrary();
  };

  // =====================================================
  // SÉRIES — PROGRESSO AUTOMÁTICO
  // =====================================================

  const getSeriesProgress = (
    itemId: string
  ): LibrarySeriesProgress => {
    const seasons = seriesSeasons.filter(
      (season) => season.item_id === itemId
    );

    const seasonProgress = seasons.map((season) => {
      const episodes = seriesEpisodes.filter(
        (episode) => episode.season_id === season.id
      );

      const watchedIds = new Set(
        seriesWatchLogs
          .filter((log) =>
            episodes.some(
              (episode) => episode.id === log.episode_id
            )
          )
          .map((log) => log.episode_id)
      );

      const watchedEpisodes = watchedIds.size;

      return {
        season,
        totalEpisodes: episodes.length,
        watchedEpisodes,
        progressPercentage:
          episodes.length > 0
            ? (watchedEpisodes / episodes.length) * 100
            : 0,
      };
    });

    const totalEpisodes = seasonProgress.reduce(
      (total, season) => total + season.totalEpisodes,
      0
    );

    const watchedEpisodes = seasonProgress.reduce(
      (total, season) => total + season.watchedEpisodes,
      0
    );

    const episodeIds = new Set(
      seriesEpisodes
        .filter((episode) =>
          seasons.some((season) => season.id === episode.season_id)
        )
        .map((episode) => episode.id)
    );

    const logs = seriesWatchLogs.filter((log) =>
      episodeIds.has(log.episode_id)
    );

    return {
      itemId,
      totalSeasons: seasons.length,
      totalEpisodes,
      watchedEpisodes,
      totalViews: logs.length,
      progressPercentage:
        totalEpisodes > 0
          ? (watchedEpisodes / totalEpisodes) * 100
          : 0,
      totalMinutesWatched: logs.reduce(
        (total, log) => total + (log.duration_minutes ?? 0),
        0
      ),
      seasons: seasonProgress,
    };
  };

  const getSeriesWatchLogs = (itemId: string) => {
    const seasonIds = seriesSeasons
      .filter((season) => season.item_id === itemId)
      .map((season) => season.id);

    const episodeIds = seriesEpisodes
      .filter((episode) => seasonIds.includes(episode.season_id))
      .map((episode) => episode.id);

    return seriesWatchLogs
      .filter((log) => episodeIds.includes(log.episode_id))
      .sort((a, b) =>
        b.watched_date.localeCompare(a.watched_date)
      );
  };

  // =====================================================
  // SÉRIES — ESTATÍSTICAS MENSAIS
  // =====================================================

  const getMonthlySeriesStats = (
    year: number,
    month: number
  ): LibrarySeriesMonthlyStats => {
    if (!Number.isInteger(month) || month < 1 || month > 12) {
      throw new Error("O mês precisa estar entre 1 e 12.");
    }

    const monthPrefix =
      `${year}-${String(month).padStart(2, "0")}`;

    const logs = seriesWatchLogs.filter((log) =>
      log.watched_date.startsWith(monthPrefix)
    );

    const uniqueEpisodes = new Set(
      logs.map((log) => log.episode_id)
    );

    const days = new Set(
      logs.map((log) => log.watched_date)
    );

    const completedSeries = items.filter((item) => {
      if (
        !["serie", "anime"].includes(item.media_type) ||
        item.status !== "concluido"
      ) {
        return false;
      }

      return item.completed_at?.startsWith(monthPrefix);
    }).length;

    return {
      year,
      month,
      daysInMonth: new Date(year, month, 0).getDate(),
      totalViews: logs.length,
      uniqueEpisodesWatched: uniqueEpisodes.size,
      totalMinutesWatched: logs.reduce(
        (total, log) => total + (log.duration_minutes ?? 0),
        0
      ),
      watchingDays: days.size,
      completedSeries,
    };
  };

  // =====================================================
  // MARATONAS
  // =====================================================

  const createMarathon = async (
    input: LibraryMarathonInput
  ) => {
    const { data, error } = await supabase
      .from("library_marathons")
      .insert(input)
      .select()
      .single();

    if (error) throw error;

    await loadLibrary();

    return data as LibraryMarathon;
  };

  const updateMarathon = async (
    id: string,
    input: Partial<LibraryMarathonInput>
  ) => {
    const { data, error } = await supabase
      .from("library_marathons")
      .update({
        ...input,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    await loadLibrary();

    return data as LibraryMarathon;
  };

  const deleteMarathon = async (id: string) => {
    const { error } = await supabase
      .from("library_marathons")
      .delete()
      .eq("id", id);

    if (error) throw error;

    await loadLibrary();
  };

  const changeMarathonStatus = async (
    marathon: LibraryMarathon,
    status: LibraryMarathon["status"]
  ) => {
    const today = new Date().toISOString().slice(0, 10);

    const updates: Partial<LibraryMarathonInput> = { status };

    if (status === "em_andamento" && !marathon.started_at) {
      updates.started_at = today;
    }

    if (status === "concluida") {
      if (!marathon.started_at) {
        updates.started_at = today;
      }

      updates.completed_at = today;
    }

    if (
      status === "planejada" ||
      status === "pausada"
    ) {
      updates.completed_at = null;
    }

    await updateMarathon(marathon.id, updates);
  };

  // =====================================================
  // RELAÇÃO ENTRE CONTEÚDOS E MARATONAS
  // =====================================================

  const addItemToMarathon = async (
    input: MarathonItemInput
  ) => {
    const { data, error } = await supabase
      .from("library_marathon_items")
      .insert(input)
      .select()
      .single();

    if (error) throw error;

    await loadLibrary();

    return data as LibraryMarathonItem;
  };

  const removeItemFromMarathon = async (
    marathonId: string,
    itemId: string
  ) => {
    const { error } = await supabase
      .from("library_marathon_items")
      .delete()
      .eq("marathon_id", marathonId)
      .eq("item_id", itemId);

    if (error) throw error;

    await loadLibrary();
  };

  const reorderMarathonItems = async (
    marathonId: string,
    orderedItemIds: string[]
  ) => {
    const updates = orderedItemIds.map((itemId, index) =>
      supabase
        .from("library_marathon_items")
        .update({ sort_order: index })
        .eq("marathon_id", marathonId)
        .eq("item_id", itemId)
    );

    const results = await Promise.all(updates);
    const failed = results.find((result) => result.error);

    if (failed?.error) throw failed.error;

    await loadLibrary();
  };

  // =====================================================
  // ESTATÍSTICAS GERAIS E UTILITÁRIOS
  // =====================================================

  const getItemsByType = (type: MediaType) =>
    items.filter((item) => item.media_type === type);

  const getMarathonItems = (marathonId: string) => {
    const relations = marathonItems
      .filter((relation) => relation.marathon_id === marathonId)
      .sort((a, b) => a.sort_order - b.sort_order);

    return relations
      .map((relation) =>
        items.find((item) => item.id === relation.item_id)
      )
      .filter((item): item is LibraryItem => Boolean(item));
  };

  const getElapsedDays = (
    startedAt: string | null,
    completedAt: string | null
  ): number | null => {
    if (!startedAt) return null;

    const endDate = completedAt
      ? new Date(`${completedAt}T00:00:00Z`)
      : new Date(
          new Date().toISOString().slice(0, 10) + "T00:00:00Z"
        );

    const startDate = new Date(`${startedAt}T00:00:00Z`);

    return Math.max(
      0,
      Math.floor(
        (endDate.getTime() - startDate.getTime()) /
          (1000 * 60 * 60 * 24)
      )
    );
  };

  const statistics = {
    total: items.length,

    planned: items.filter(
      (item) => item.status === "planejado"
    ).length,

    inProgress: items.filter(
      (item) => item.status === "em_andamento"
    ).length,

    completed: items.filter(
      (item) => item.status === "concluido"
    ).length,

    paused: items.filter(
      (item) => item.status === "pausado"
    ).length,

    abandoned: items.filter(
      (item) => item.status === "abandonado"
    ).length,

    marathons: marathons.length,
  };

  // =====================================================
  // RETORNO
  // =====================================================

    return {
    items,
    marathons,
    marathonItems,
    readingLogs,

    // Dados das séries
    seriesSeasons,
    seriesEpisodes,
    seriesWatchLogs,

    loading,
    error,
    statistics,

    loadLibrary,

    createItem,
    updateItem,
    deleteItem,
    changeItemStatus,

    saveReadingLog,
    deleteReadingLog,
    getBookPagesRead,
    getBookReadingLogs,
    getMonthlyReadingStats,

    // Temporadas
    createSeriesSeason,
    updateSeriesSeason,
    deleteSeriesSeason,

    // Episódios
    createSeriesEpisode,
    updateSeriesEpisode,
    deleteSeriesEpisode,

    // Histórico de visualização
    saveSeriesWatchLog,
    deleteSeriesWatchLog,

    // Progresso e estatísticas
    getSeriesProgress,
    getSeriesWatchLogs,
    getMonthlySeriesStats,

    createMarathon,
    updateMarathon,
    deleteMarathon,
    changeMarathonStatus,

    addItemToMarathon,
    removeItemFromMarathon,
    reorderMarathonItems,

    getItemsByType,
    getMarathonItems,
    getElapsedDays,
  };
}