
import { useMemo, useState } from "react";
import {
  Activity,
  CalendarDays,
  Clock3,
  Eye,
  PlayCircle,
  Trophy,
  Tv,
} from "lucide-react";

import type {
  LibraryItem,
  LibrarySeriesEpisode,
  LibrarySeriesSeason,
  LibrarySeriesWatchLog,
  LibrarySeriesMonthlyStats,
} from "../types";

interface SeriesDashboardProps {
  items: LibraryItem[];
  seasons: LibrarySeriesSeason[];
  episodes: LibrarySeriesEpisode[];
  watchLogs: LibrarySeriesWatchLog[];
  getMonthlyStats: (
    year: number,
    month: number
  ) => LibrarySeriesMonthlyStats;
}

const monthNames = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return `${hours}h ${remainingMinutes}min`;
}

function MetricCard({
  label,
  value,
  description,
  icon: Icon,
}: {
  label: string;
  value: string;
  description: string;
  icon: React.ElementType;
}) {
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-[#151923] p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-slate-400">{label}</span>
        <Icon size={18} className="text-violet-300" />
      </div>

      <p className="mt-3 text-2xl font-bold text-white">{value}</p>

      <p className="mt-1 text-[11px] text-slate-500">{description}</p>
    </div>
  );
}

export default function SeriesDashboard({
  items,
  seasons,
  episodes,
  watchLogs,
  getMonthlyStats,
}: SeriesDashboardProps) {
    const [selectedYear, setSelectedYear] = useState(
    new Date().getFullYear()
  );

  const [selectedMonth, setSelectedMonth] = useState(
    new Date().getMonth() + 1
  ); 

  const dashboardData = useMemo(() => {
    const trackedItems = items.filter(
      (item) =>
        item.media_type === "serie" ||
        item.media_type === "anime"
    );

    const trackedItemIds = new Set(
      trackedItems.map((item) => item.id)
    );

    const trackedSeasons = seasons.filter((season) =>
      trackedItemIds.has(season.item_id)
    );

    const trackedSeasonIds = new Set(
      trackedSeasons.map((season) => season.id)
    );

    const trackedEpisodes = episodes.filter((episode) =>
      trackedSeasonIds.has(episode.season_id)
    );

    const episodeToItem = new Map<string, string>();

    trackedEpisodes.forEach((episode) => {
      const season = trackedSeasons.find(
        (entry) => entry.id === episode.season_id
      );

      if (season) {
        episodeToItem.set(episode.id, season.item_id);
      }
    });

    const relevantLogs = watchLogs.filter((log) =>
      episodeToItem.has(log.episode_id)
    );

    const watchedEpisodeIds = new Set(
      relevantLogs.map((log) => log.episode_id)
    );

    const watchingDays = new Set(
      relevantLogs.map((log) => log.watched_date)
    );

    const totalMinutes = relevantLogs.reduce(
      (total, log) => total + (log.duration_minutes ?? 0),
      0
    );

    const titleStats = trackedItems.map((item) => {
      const itemEpisodeIds = new Set(
        trackedEpisodes
          .filter((episode) => {
            const season = trackedSeasons.find(
              (entry) => entry.id === episode.season_id
            );

            return season?.item_id === item.id;
          })
          .map((episode) => episode.id)
      );

      const itemLogs = relevantLogs.filter((log) =>
        itemEpisodeIds.has(log.episode_id)
      );

      const uniqueEpisodes = new Set(
        itemLogs.map((log) => log.episode_id)
      );

      return {
        id: item.id,
        title: item.title,
        mediaType: item.media_type,
        status: item.status,
        totalViews: itemLogs.length,
        uniqueEpisodes: uniqueEpisodes.size,
        totalMinutes: itemLogs.reduce(
          (total, log) => total + (log.duration_minutes ?? 0),
          0
        ),
        totalEpisodes: itemEpisodeIds.size,
      };
    });

    const topTitles = titleStats
      .filter((item) => item.totalViews > 0)
      .sort((a, b) => b.totalViews - a.totalViews)
      .slice(0, 5);

    return {
      trackedItems,
      trackedEpisodes,
      relevantLogs,
      totalViews: relevantLogs.length,
      watchedEpisodes: watchedEpisodeIds.size,
      totalMinutes,
      watchingDays: watchingDays.size,
      completedItems: trackedItems.filter(
        (item) => item.status === "concluido"
      ).length,
      inProgressItems: trackedItems.filter(
        (item) => item.status === "em_andamento"
      ).length,
      topTitles,
    };
  }, [items, seasons, episodes, watchLogs]);

  const monthlyStats = useMemo(
    () =>
      Array.from({ length: 12 }, (_, index) =>
        getMonthlyStats(selectedYear, index + 1)
      ),
    [selectedYear, getMonthlyStats]
  );

  const maxMonthlyViews = Math.max(
    ...monthlyStats.map((month) => month.totalViews),
    1
  );

  const currentMonthStats = monthlyStats[selectedMonth - 1];

  return (
    <section className="space-y-5 rounded-2xl border border-violet-500/20 bg-violet-500/[0.035] p-4 sm:p-5">
      {/* CABEÇALHO */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-violet-300">
            <Tv size={19} />
            <h2 className="font-semibold text-white">
              Dashboard de Séries e Animes
            </h2>
          </div>

          <p className="mt-1 text-xs text-slate-400">
            Acompanhe seu histórico e suas estatísticas de visualização.
          </p>
        </div>

                <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedMonth}
            onChange={(event) =>
              setSelectedMonth(Number(event.target.value))
            }
            className="rounded-lg border border-white/10 bg-[#10141d] px-2 py-2 text-xs text-slate-300 outline-none focus:border-violet-500/50"
          >
            {monthNames.map((month, index) => (
              <option key={month} value={index + 1}>
                {month}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() =>
              setSelectedYear((year) => year - 1)
            }
            className="rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-300 hover:bg-white/5"
          >
            ←
          </button>

          <span className="min-w-14 text-center text-sm font-semibold text-white">
            {selectedYear}
          </span>

          <button
            type="button"
            disabled={selectedYear >= new Date().getFullYear()}
            onClick={() =>
              setSelectedYear((year) => year + 1)
            }
            className="rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-300 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-30"
          >
            →
          </button>
        </div>
      </div>

      {/* INDICADORES PRINCIPAIS */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <MetricCard
          label="Títulos cadastrados"
          value={String(dashboardData.trackedItems.length)}
          description="Séries e animes na biblioteca"
          icon={Tv}
        />

        <MetricCard
          label="Episódios assistidos"
          value={String(dashboardData.watchedEpisodes)}
          description="Episódios únicos registrados"
          icon={PlayCircle}
        />

        <MetricCard
          label="Visualizações"
          value={String(dashboardData.totalViews)}
          description="Inclui episódios reassistidos"
          icon={Eye}
        />

        <MetricCard
          label="Tempo assistido"
          value={formatDuration(dashboardData.totalMinutes)}
          description="Somatório dos registros de visualização"
          icon={Clock3}
        />
      </div>

      {/* RESUMO DA COLEÇÃO */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-white/[0.07] bg-[#10141d] p-3">
          <p className="text-xs text-slate-500">Em andamento</p>
          <p className="mt-1 text-xl font-bold text-violet-300">
            {dashboardData.inProgressItems}
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.07] bg-[#10141d] p-3">
          <p className="text-xs text-slate-500">Concluídos</p>
          <p className="mt-1 text-xl font-bold text-emerald-300">
            {dashboardData.completedItems}
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.07] bg-[#10141d] p-3">
          <p className="text-xs text-slate-500">Dias assistindo</p>
          <p className="mt-1 text-xl font-bold text-sky-300">
            {dashboardData.watchingDays}
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.07] bg-[#10141d] p-3">
          <p className="text-xs text-slate-500">Episódios cadastrados</p>
          <p className="mt-1 text-xl font-bold text-white">
            {dashboardData.trackedEpisodes.length}
          </p>
        </div>
      </div>

      {/* GRÁFICO MENSAL */}
      <div className="rounded-xl border border-white/[0.07] bg-[#10141d] p-4">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Activity size={16} className="text-violet-300" />
              <h3 className="text-sm font-semibold text-white">
                Histórico de visualizações
              </h3>
            </div>

            <p className="mt-1 text-xs text-slate-500">
              Quantidade de registros por mês em {selectedYear}
            </p>
          </div>

          <CalendarDays size={18} className="text-slate-500" />
        </div>

        <div className="flex h-36 items-end gap-2">
          {monthlyStats.map((month, index) => {
            const height =
              month.totalViews > 0
                ? Math.max(
                    (month.totalViews / maxMonthlyViews) * 100,
                    5
                  )
                : 0;

            return (
              <div
                key={month.month}
                className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                title={`${monthNames[index]}: ${month.totalViews} visualizações`}
              >
                <span className="text-[10px] text-slate-400">
                  {month.totalViews > 0 ? month.totalViews : ""}
                </span>

                <div className="flex h-full w-full items-end overflow-hidden rounded-t-md bg-white/[0.03]">
                  <div
                    className="w-full rounded-t-md bg-violet-500 transition-all"
                    style={{ height: `${height}%` }}
                  />
                </div>

                <span className="text-[9px] text-slate-500 sm:text-[10px]">
                  {monthNames[index]}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/[0.07] pt-4 sm:grid-cols-4">
          <div>
            <p className="text-[10px] text-slate-500">
              Visualizações no mês
            </p>
            <p className="mt-1 text-sm font-semibold text-white">
              {currentMonthStats.totalViews}
            </p>
          </div>

          <div>
            <p className="text-[10px] text-slate-500">
              Episódios únicos
            </p>
            <p className="mt-1 text-sm font-semibold text-white">
              {currentMonthStats.uniqueEpisodesWatched}
            </p>
          </div>

          <div>
            <p className="text-[10px] text-slate-500">
              Tempo no mês
            </p>
            <p className="mt-1 text-sm font-semibold text-white">
              {formatDuration(currentMonthStats.totalMinutesWatched)}
            </p>
          </div>

          <div>
            <p className="text-[10px] text-slate-500">
              Dias assistindo
            </p>
            <p className="mt-1 text-sm font-semibold text-white">
              {currentMonthStats.watchingDays}
            </p>
          </div>
        </div>
      </div>

      {/* TÍTULOS MAIS ASSISTIDOS */}
      <div className="rounded-xl border border-white/[0.07] bg-[#10141d] p-4">
        <div className="mb-4 flex items-center gap-2">
          <Trophy size={17} className="text-amber-300" />
          <h3 className="text-sm font-semibold text-white">
            Mais assistidos
          </h3>
        </div>

        {dashboardData.topTitles.length === 0 ? (
          <p className="py-5 text-center text-xs text-slate-500">
            Seus títulos mais assistidos aparecerão aqui quando você
            registrar visualizações.
          </p>
        ) : (
          <div className="space-y-3">
            {dashboardData.topTitles.map((item, index) => (
              <div
                key={item.id}
                className="flex items-center gap-3"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-xs font-bold text-violet-300">
                  {index + 1}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-white">
                    {item.title}
                  </p>

                  <p className="mt-0.5 text-[10px] text-slate-500">
                    {item.mediaType === "anime" ? "Anime" : "Série"}
                    {" · "}
                    {item.uniqueEpisodes} episódios únicos
                    {" · "}
                    {formatDuration(item.totalMinutes)}
                  </p>
                </div>

                <div className="shrink-0 text-right">
                  <p className="text-sm font-semibold text-violet-300">
                    {item.totalViews}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    visualizações
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="text-[10px] leading-relaxed text-slate-500">
        As estatísticas de tempo consideram a duração salva em cada
        registro de visualização. Alterar a duração de um episódio não
        modifica registros anteriores.
      </p>
    </section>
  );
}
