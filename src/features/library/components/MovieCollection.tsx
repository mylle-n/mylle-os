
import { useMemo, useState } from "react";
import {
  Film,
  Clock,
  Star,
  Layers,
  CheckCircle2,
  CalendarDays,
} from "lucide-react";

import type { LibraryItem } from "../types";

interface MovieCollectionProps {
  items: LibraryItem[];
  search: string;
  statusFilter: string;
  onSelect: (item: LibraryItem) => void;
}

interface FranchiseGroup {
  name: string;
  items: LibraryItem[];
  completed: number;
  expectedTotal: number;
}

function getGenres(item: LibraryItem) {
  return item.genres?.length
    ? item.genres
    : item.genre
      ? [item.genre]
      : [];
}

function formatDuration(minutes: number | null) {
  if (!minutes) return null;

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours === 0) return `${remainingMinutes} min`;
  if (remainingMinutes === 0) return `${hours}h`;

  return `${hours}h ${remainingMinutes}min`;
}

function getCurrentMonthValue() {
  const now = new Date();

  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function sortByFranchisePosition(a: LibraryItem, b: LibraryItem) {
  return (
    (a.franchise_position ?? Number.MAX_SAFE_INTEGER) -
    (b.franchise_position ?? Number.MAX_SAFE_INTEGER)
  );
}

export default function MovieCollection({
  items,
  search,
  statusFilter,
  onSelect,
}: MovieCollectionProps) {
const [selectedGenre, setSelectedGenre] = useState("todos");
const [selectedFranchise, setSelectedFranchise] = useState("todas");
const [activeMovieView, setActiveMovieView] = useState<
  "filmes" | "franquias"
>("filmes");
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthValue());
  const [selectedYear, setSelectedYear] = useState(
  new Date().getFullYear()
);

  const movies = useMemo(
    () => items.filter((item) => item.media_type === "filme"),
    [items]
  );

  const availableGenres = useMemo(() => {
    const genres = movies.flatMap(getGenres);

    return [...new Set(genres)].sort((a, b) =>
      a.localeCompare(b, "pt-BR")
    );
  }, [movies]);

  const availableFranchises = useMemo(() => {
    const franchises = movies
      .map((item) => item.franchise_name?.trim())
      .filter((name): name is string => Boolean(name));

    return [...new Set(franchises)].sort((a, b) =>
      a.localeCompare(b, "pt-BR")
    );
  }, [movies]);

  const filteredMovies = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return movies.filter((movie) => {
      const matchesSearch =
        !normalizedSearch ||
        movie.title.toLowerCase().includes(normalizedSearch) ||
        (movie.creator ?? "").toLowerCase().includes(normalizedSearch) ||
        (movie.franchise_name ?? "").toLowerCase().includes(normalizedSearch);

      const matchesStatus =
        statusFilter === "todos" || movie.status === statusFilter;

      const matchesGenre =
        selectedGenre === "todos" ||
        getGenres(movie).includes(selectedGenre);

      const matchesFranchise =
        selectedFranchise === "todas" ||
        movie.franchise_name === selectedFranchise;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesGenre &&
        matchesFranchise
      );
    });
  }, [
    movies,
    search,
    statusFilter,
    selectedGenre,
    selectedFranchise,
  ]);

  const monthlyStats = useMemo(() => {
    const completedMovies = movies.filter(
      (movie) =>
        movie.status === "concluido" &&
        movie.completed_at?.slice(0, 7) === selectedMonth
    );

    const totalMinutes = completedMovies.reduce(
      (total, movie) => total + (movie.duration_minutes ?? 0),
      0
    );

    const moviesWithDuration = completedMovies.filter(
      (movie) => (movie.duration_minutes ?? 0) > 0
    );

    const moviesWithRating = completedMovies.filter(
      (movie) => movie.rating !== null
    );

    const averageDuration =
      moviesWithDuration.length > 0
        ? Math.round(
            moviesWithDuration.reduce(
              (total, movie) => total + (movie.duration_minutes ?? 0),
              0
            ) / moviesWithDuration.length
          )
        : 0;

    const averageRating =
      moviesWithRating.length > 0
        ? moviesWithRating.reduce(
            (total, movie) => total + (movie.rating ?? 0),
            0
          ) / moviesWithRating.length
        : null;

    const genreCounts = new Map<string, number>();

    completedMovies.forEach((movie) => {
      getGenres(movie).forEach((genre) => {
        genreCounts.set(genre, (genreCounts.get(genre) ?? 0) + 1);
      });
    });

    const topGenres = [...genreCounts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 5);

    return {
      completedMovies,
      totalMinutes,
      averageDuration,
      averageRating,
      ratedCount: moviesWithRating.length,
      topGenres,
    };
  }, [movies, selectedMonth]);

    const availableYears = useMemo(() => {
    const years = movies
      .filter(
        (movie) =>
          movie.status === "concluido" && movie.completed_at
      )
      .map((movie) => Number(movie.completed_at!.slice(0, 4)))
      .filter((year) => Number.isFinite(year));

    return [...new Set([...years, new Date().getFullYear()])].sort(
      (a, b) => b - a
    );
  }, [movies]);

  const annualStats = useMemo(() => {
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

    const monthlyCounts = monthNames.map((name, index) => ({
      name,
      month: index + 1,
      count: 0,
    }));

    movies.forEach((movie) => {
      if (
        movie.status !== "concluido" ||
        !movie.completed_at
      ) {
        return;
      }

      const completedYear = Number(movie.completed_at.slice(0, 4));
      const completedMonth = Number(movie.completed_at.slice(5, 7));

      if (
        completedYear === selectedYear &&
        completedMonth >= 1 &&
        completedMonth <= 12
      ) {
        monthlyCounts[completedMonth - 1].count += 1;
      }
    });

    const total = monthlyCounts.reduce(
      (sum, month) => sum + month.count,
      0
    );

    const peakMonth = [...monthlyCounts].sort(
      (a, b) => b.count - a.count
    )[0];

    const maxCount = Math.max(
      1,
      ...monthlyCounts.map((month) => month.count)
    );

    return {
      monthlyCounts,
      total,
      peakMonth: peakMonth.count > 0 ? peakMonth : null,
      maxCount,
    };
  }, [movies, selectedYear]);

  const franchiseGroups = useMemo(() => {
    const groups = new Map<string, LibraryItem[]>();

    filteredMovies.forEach((movie) => {
      const franchise = movie.franchise_name?.trim();

      if (!franchise) return;

      const current = groups.get(franchise) ?? [];
      current.push(movie);
      groups.set(franchise, current);
    });

    return [...groups.entries()]
      .map(([name, visibleItems]) => {
        const allFranchiseItems = movies.filter(
          (movie) => movie.franchise_name?.trim() === name
        );

        const orderedItems = [...visibleItems].sort(sortByFranchisePosition);

        const completed = allFranchiseItems.filter(
          (movie) => movie.status === "concluido"
        ).length;

        const expectedTotal = Math.max(
          allFranchiseItems.length,
          ...allFranchiseItems.map(
            (movie) => movie.franchise_total ?? 0
          )
        );

        return {
          name,
          items: orderedItems,
          completed,
          expectedTotal,
        } satisfies FranchiseGroup;
      })
      .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  }, [filteredMovies, movies]);

  const independentMovies = filteredMovies.filter(
    (movie) => !movie.franchise_name?.trim()
  );

  const hasActiveFilters =
    selectedGenre !== "todos" || selectedFranchise !== "todas";

  function clearFilters() {
    setSelectedGenre("todos");
    setSelectedFranchise("todas");
  }

  return (
  <section className="space-y-5">
    {/* ESTATÍSTICAS MENSAIS */}
    <div className="space-y-4 rounded-2xl border border-white/[0.07] bg-[#151923] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <CalendarDays size={18} className="text-violet-300" />
            <h3 className="text-sm font-semibold text-white">
              Estatísticas de filmes
            </h3>
          </div>

          <p className="mt-1 text-xs text-slate-500">
            Seu histórico de filmes concluídos
          </p>
        </div>

        <input
          type="month"
          value={selectedMonth}
          onChange={(event) => setSelectedMonth(event.target.value)}
          className="rounded-xl border border-white/[0.08] bg-[#10141d] px-3 py-2 text-sm text-slate-300 outline-none focus:border-violet-500/50"
        />
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {/* FILMES CONCLUÍDOS */}
        <div className="rounded-xl border border-white/[0.06] bg-[#10141d] p-3 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-400">
              Filmes assistidos
            </span>
            <Film size={17} className="text-violet-300" />
          </div>

          <p className="mt-3 text-2xl font-bold text-white">
            {monthlyStats.completedMovies.length}
          </p>

          <p className="mt-1 text-[10px] text-slate-500">
            Concluídos no mês
          </p>
        </div>

        {/* TEMPO TOTAL */}
        <div className="rounded-xl border border-white/[0.06] bg-[#10141d] p-3 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-400">
              Tempo assistido
            </span>
            <Clock size={17} className="text-sky-300" />
          </div>

          <p className="mt-3 text-2xl font-bold text-white">
            {formatDuration(monthlyStats.totalMinutes) ?? "0 min"}
          </p>

          <p className="mt-1 text-[10px] text-slate-500">
            Soma das durações registradas
          </p>
        </div>

        {/* DURAÇÃO MÉDIA */}
        <div className="rounded-xl border border-white/[0.06] bg-[#10141d] p-3 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-400">
              Duração média
            </span>
            <Clock size={17} className="text-amber-300" />
          </div>

          <p className="mt-3 text-2xl font-bold text-white">
            {formatDuration(monthlyStats.averageDuration) ?? "—"}
          </p>

          <p className="mt-1 text-[10px] text-slate-500">
            Por filme concluído
          </p>
        </div>

        {/* NOTA MÉDIA */}
        <div className="rounded-xl border border-white/[0.06] bg-[#10141d] p-3 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-400">
              Nota média
            </span>
            <Star size={17} className="text-amber-300" />
          </div>

          <p className="mt-3 flex items-center gap-1.5 text-2xl font-bold text-white">
            {monthlyStats.averageRating !== null
              ? monthlyStats.averageRating.toFixed(1)
              : "—"}

            {monthlyStats.averageRating !== null && (
              <span className="text-xs font-normal text-slate-500">
                / 5
              </span>
            )}
          </p>

          <p className="mt-1 text-[10px] text-slate-500">
            {monthlyStats.ratedCount}{" "}
            {monthlyStats.ratedCount === 1
              ? "filme avaliado"
              : "filmes avaliados"}
          </p>
        </div>
      </div>

      {/* GÊNEROS DO MÊS */}
      <div className="border-t border-white/[0.06] pt-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h4 className="text-xs font-semibold text-slate-300">
            Gêneros mais assistidos
          </h4>

          <span className="text-[10px] text-slate-500">
            No período selecionado
          </span>
        </div>

        {monthlyStats.topGenres.length > 0 ? (
          <div className="space-y-3">
            {monthlyStats.topGenres.map((genre) => {
              const percentage =
                monthlyStats.completedMovies.length > 0
                  ? (genre.count /
                      monthlyStats.completedMovies.length) *
                    100
                  : 0;

              return (
                <div key={genre.name}>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-300">
                      {genre.name}
                    </span>

                    <span className="text-[10px] text-slate-500">
                      {genre.count}{" "}
                      {genre.count === 1 ? "filme" : "filmes"}
                    </span>
                  </div>

                  <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full bg-violet-500 transition-all"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="py-3 text-center text-xs text-slate-500">
            Nenhum filme concluído neste mês para gerar estatísticas.
          </p>
        )}
      </div>
    </div>

    {/* HISTÓRICO ANUAL */}
    <div className="space-y-4 rounded-2xl border border-white/[0.07] bg-[#151923] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <CalendarDays size={18} className="text-violet-300" />

            <h3 className="text-sm font-semibold text-white">
              Histórico anual
            </h3>
          </div>

          <p className="mt-1 text-xs text-slate-500">
            Sua evolução ao longo do ano
          </p>
        </div>

        <select
          value={selectedYear}
          onChange={(event) =>
            setSelectedYear(Number(event.target.value))
          }
          className="rounded-xl border border-white/[0.08] bg-[#10141d] px-3 py-2 text-sm text-slate-300 outline-none focus:border-violet-500/50"
        >
          {availableYears.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
      </div>

      {/* RESUMO DO ANO */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-white/[0.06] bg-[#10141d] p-3 sm:p-4">
          <p className="text-xs text-slate-400">
            Total no ano
          </p>

          <p className="mt-2 text-2xl font-bold text-white">
            {annualStats.total}
          </p>

          <p className="mt-1 text-[10px] text-slate-500">
            Filmes concluídos em {selectedYear}
          </p>
        </div>

        <div className="rounded-xl border border-white/[0.06] bg-[#10141d] p-3 sm:p-4">
          <p className="text-xs text-slate-400">
            Seu melhor mês
          </p>

          <p className="mt-2 text-2xl font-bold text-white">
            {annualStats.peakMonth?.name ?? "—"}
          </p>

          <p className="mt-1 text-[10px] text-slate-500">
            {annualStats.peakMonth
              ? `${annualStats.peakMonth.count} ${
                  annualStats.peakMonth.count === 1
                    ? "filme concluído"
                    : "filmes concluídos"
                }`
              : "Nenhum filme concluído ainda"}
          </p>
        </div>
      </div>

      {/* GRÁFICO MENSAL */}
      <div className="border-t border-white/[0.06] pt-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-semibold text-slate-300">
            Filmes concluídos por mês
          </h4>

          <span className="text-[10px] text-slate-500">
            {selectedYear}
          </span>
        </div>

        <div className="grid grid-cols-6 gap-2 sm:grid-cols-12">
          {annualStats.monthlyCounts.map((month) => {
            const percentage =
              (month.count / annualStats.maxCount) * 100;

            const isPeak =
              annualStats.peakMonth?.month === month.month;

            return (
              <div
                key={month.month}
                className="flex min-w-0 flex-col items-center"
                title={`${month.name}: ${month.count} filmes`}
              >
                <span className="mb-2 text-[10px] font-medium text-slate-400">
                  {month.count}
                </span>

                <div className="flex h-28 w-full items-end justify-center rounded-lg bg-[#10141d] p-1">
                  <div
                    className={`w-full max-w-7 rounded-md transition-all ${
                      isPeak
                        ? "bg-emerald-400"
                        : "bg-violet-500"
                    }`}
                    style={{
                      height:
                        month.count > 0
                          ? `${Math.max(8, percentage)}%`
                          : "2px",
                    }}
                  />
                </div>

                <span
                  className={`mt-2 text-[10px] ${
                    isPeak
                      ? "font-semibold text-emerald-300"
                      : "text-slate-500"
                  }`}
                >
                  {month.name}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-4">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-sm bg-violet-500" />
            <span className="text-[10px] text-slate-500">
              Demais meses
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-sm bg-emerald-400" />
            <span className="text-[10px] text-slate-500">
              Melhor mês
            </span>
          </div>
        </div>
      </div>
    </div>      

    {/* FILTROS DE FILMES */}
      <div className="space-y-3 rounded-2xl border border-white/[0.07] bg-[#151923] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Explorar filmes
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Filtre sua coleção por gênero ou franquia
            </p>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs text-violet-300 transition hover:text-violet-200"
            >
              Limpar filtros
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-xs font-medium text-slate-400">
              Gênero
            </label>

            <select
              value={selectedGenre}
              onChange={(event) => setSelectedGenre(event.target.value)}
              className="w-full rounded-xl border border-white/[0.08] bg-[#10141d] px-3 py-2.5 text-sm text-slate-300 outline-none focus:border-violet-500/50"
            >
              <option value="todos">Todos os gêneros</option>
              {availableGenres.map((genre) => (
                <option key={genre} value={genre}>
                  {genre}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-slate-400">
              Franquia / saga
            </label>

            <select
              value={selectedFranchise}
              onChange={(event) =>
                setSelectedFranchise(event.target.value)
              }
              className="w-full rounded-xl border border-white/[0.08] bg-[#10141d] px-3 py-2.5 text-sm text-slate-300 outline-none focus:border-violet-500/50"
            >
              <option value="todas">Todas as franquias</option>
              {availableFranchises.map((franchise) => (
                <option key={franchise} value={franchise}>
                  {franchise}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p className="text-xs text-slate-500">
          {filteredMovies.length}{" "}
          {filteredMovies.length === 1
            ? "filme encontrado"
            : "filmes encontrados"}
        </p>
      </div>

      
      {/* ABAS: FILMES E FRANQUIAS */}
      <div className="relative grid grid-cols-2 border-b border-white/[0.08]">
        <button
          type="button"
          onClick={() => setActiveMovieView("filmes")}
          className={`relative flex items-center justify-center gap-2 py-4 text-sm font-semibold transition-colors ${
            activeMovieView === "filmes"
              ? "text-violet-300"
              : "text-slate-500 hover:text-slate-300"
          }`}
        >
          <Film size={17} />
          Filmes
          <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px]">
            {filteredMovies.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMovieView("franquias")}
          className={`relative flex items-center justify-center gap-2 py-4 text-sm font-semibold transition-colors ${
            activeMovieView === "franquias"
              ? "text-violet-300"
              : "text-slate-500 hover:text-slate-300"
          }`}
        >
          <Layers size={17} />
          Franquias
          <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px]">
            {franchiseGroups.length}
          </span>
        </button>

        {/* INDICADOR DESLIZANTE */}
        <div
          className={`absolute bottom-0 left-0 h-0.5 w-1/2 rounded-full bg-violet-500 transition-transform duration-300 ease-in-out ${
            activeMovieView === "franquias"
              ? "translate-x-full"
              : "translate-x-0"
          }`}
        />
      </div>

      {/* VISUALIZAÇÃO: TODOS OS FILMES */}
      {activeMovieView === "filmes" && (
        <>
          {filteredMovies.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filteredMovies.map((movie) => {
                const genres = getGenres(movie);

                const statusStyles =
                  movie.status === "concluido"
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                    : movie.status === "em_andamento"
                      ? "border-violet-500/30 bg-violet-500/10 text-violet-300"
                      : movie.status === "pausado"
                        ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                        : movie.status === "abandonado"
                          ? "border-red-500/30 bg-red-500/10 text-red-300"
                          : "border-white/10 bg-white/5 text-slate-400";

                const statusLabel =
                  movie.status === "concluido"
                    ? "Concluído"
                    : movie.status === "em_andamento"
                      ? "Em andamento"
                      : movie.status === "pausado"
                        ? "Pausado"
                        : movie.status === "abandonado"
                          ? "Abandonado"
                          : "Planejado";

                return (
                  <button
                    key={movie.id}
                    type="button"
                    onClick={() => onSelect(movie)}
                    className="group flex min-h-48 gap-4 rounded-2xl border border-white/[0.07] bg-[#151923] p-4 text-left transition hover:border-violet-500/30 hover:bg-[#191e2b]"
                  >
                    {/* PÔSTER */}
                    {movie.cover_url ? (
                      <img
                        src={movie.cover_url}
                        alt={`Pôster de ${movie.title}`}
                        className="h-36 w-24 shrink-0 self-start rounded-lg bg-white/5 object-cover"
                      />
                    ) : (
                      <div className="flex h-36 w-24 shrink-0 self-start items-center justify-center rounded-lg bg-violet-500/10 text-violet-300">
                        <Film size={28} />
                      </div>
                    )}

                    {/* INFORMAÇÕES */}
                    <div className="flex min-w-0 flex-1 flex-col">
                      {/* IDENTIFICAÇÃO E STATUS */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] ${statusStyles}`}
                        >
                          {statusLabel}
                        </span>

                        {movie.franchise_name?.trim() ? (
                          <span
                            className="max-w-full truncate rounded-full border border-violet-500/20 bg-violet-500/[0.07] px-2 py-0.5 text-[10px] text-violet-300"
                            title={movie.franchise_name}
                          >
                            {movie.franchise_name}
                            {movie.franchise_position
                              ? ` · ${movie.franchise_position}º`
                              : ""}
                          </span>
                        ) : (
                          <span className="rounded-full border border-white/[0.08] bg-white/[0.035] px-2 py-0.5 text-[10px] text-slate-500">
                            Avulso
                          </span>
                        )}
                      </div>

                      {/* TÍTULO */}
                      <h4 className="mt-2 line-clamp-2 font-semibold text-white transition group-hover:text-violet-200">
                        {movie.title}
                      </h4>

                      {/* DIRETOR */}
                      {movie.creator && (
                        <p className="mt-1 truncate text-xs text-slate-500">
                          {movie.creator}
                        </p>
                      )}

                      {/* GÊNEROS */}
                      {genres.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {genres.slice(0, 3).map((genre) => (
                            <span
                              key={genre}
                              className="rounded-full border border-violet-500/20 bg-violet-500/[0.07] px-2 py-0.5 text-[10px] text-violet-300"
                            >
                              {genre}
                            </span>
                          ))}

                          {genres.length > 3 && (
                            <span className="px-1 py-0.5 text-[10px] text-slate-500">
                              +{genres.length - 3}
                            </span>
                          )}
                        </div>
                      )}

                      {/* ANO, DURAÇÃO E NOTA */}
                      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 text-xs text-slate-500">
                        {movie.release_year && (
                          <span>{movie.release_year}</span>
                        )}

                        {movie.duration_minutes && (
                          <span className="inline-flex items-center gap-1">
                            <Clock size={11} />
                            {formatDuration(movie.duration_minutes)}
                          </span>
                        )}

                        {movie.rating !== null && (
                          <span className="inline-flex items-center gap-1 text-amber-300">
                            <Star size={11} fill="currentColor" />
                            {movie.rating}/5
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-white/10 bg-[#151923]/60 px-5 py-12 text-center">
              <Film size={28} className="mx-auto text-violet-300" />
              <h3 className="mt-3 font-semibold text-white">
                Nenhum filme encontrado
              </h3>
              <p className="mt-2 text-sm text-slate-400">
                Tente alterar os filtros ou adicione um novo filme à sua coleção.
              </p>
            </div>
          )}
        </>
      )}

      {/* VISUALIZAÇÃO: FRANQUIAS */}
      {activeMovieView === "franquias" && (
        <div className="space-y-4">
          {/* FRANQUIAS */}
          {franchiseGroups.map((franchise) => {
            const percentage =
              franchise.expectedTotal > 0
                ? Math.round(
                    (franchise.completed / franchise.expectedTotal) * 100
                  )
                : 0;

            return (
              <div
                key={franchise.name}
                className="overflow-hidden rounded-2xl border border-violet-500/20 bg-[#151923]"
              >
                <div className="border-b border-white/[0.07] bg-violet-500/[0.045] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
                        <Layers size={19} />
                      </div>

                      <div>
                        <h3 className="font-semibold text-white">
                          {franchise.name}
                        </h3>

                        <p className="mt-1 text-xs text-slate-500">
                          {franchise.items.length}{" "}
                          {franchise.items.length === 1
                            ? "filme exibido"
                            : "filmes exibidos"}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-sm font-semibold text-emerald-300">
                        {franchise.completed}/{franchise.expectedTotal}
                      </p>

                      <p className="text-[10px] text-slate-500">
                        concluídos
                      </p>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="mb-1.5 flex justify-between text-[10px] text-slate-400">
                      <span>Progresso da franquia</span>
                      <span>{percentage}%</span>
                    </div>

                    <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-violet-500 transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-white/[0.06]">
                  {franchise.items.map((movie) => (
                    <button
                      key={movie.id}
                      type="button"
                      onClick={() => onSelect(movie)}
                      className="flex w-full items-center gap-3 p-3 text-left transition hover:bg-white/[0.035] sm:p-4"
                    >
                      {movie.cover_url ? (
                        <img
                          src={movie.cover_url}
                          alt={`Pôster de ${movie.title}`}
                          className="h-20 w-14 shrink-0 rounded-lg bg-white/5 object-cover"
                        />
                      ) : (
                        <div className="flex h-20 w-14 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-violet-300">
                          <Film size={22} />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {movie.franchise_position && (
                            <span className="rounded-md bg-violet-500/10 px-2 py-0.5 text-[10px] font-semibold text-violet-300">
                              Filme {movie.franchise_position}
                            </span>
                          )}

                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] ${
                              movie.status === "concluido"
                                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                                : movie.status === "em_andamento"
                                  ? "border-violet-500/30 bg-violet-500/10 text-violet-300"
                                  : "border-white/10 bg-white/5 text-slate-400"
                            }`}
                          >
                            {movie.status === "concluido"
                              ? "Concluído"
                              : movie.status === "em_andamento"
                                ? "Em andamento"
                                : movie.status === "pausado"
                                  ? "Pausado"
                                  : movie.status === "abandonado"
                                    ? "Abandonado"
                                    : "Planejado"}
                          </span>
                        </div>

                        <h4 className="mt-2 line-clamp-2 text-sm font-semibold text-white">
                          {movie.title}
                        </h4>

                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                          {movie.release_year && (
                            <span>{movie.release_year}</span>
                          )}

                          {movie.duration_minutes && (
                            <span className="inline-flex items-center gap-1">
                              <Clock size={11} />
                              {formatDuration(movie.duration_minutes)}
                            </span>
                          )}

                          {movie.rating !== null && (
                            <span className="inline-flex items-center gap-1 text-amber-300">
                              <Star size={11} fill="currentColor" />
                              {movie.rating}/5
                            </span>
                          )}
                        </div>
                      </div>

                      {movie.status === "concluido" && (
                        <CheckCircle2
                          size={18}
                          className="shrink-0 text-emerald-400"
                        />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}

          {/* FILMES SEM FRANQUIA */}
          {independentMovies.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Film size={17} className="text-violet-300" />

                <h3 className="text-sm font-semibold text-white">
                  Filmes avulsos
                </h3>

                <span className="text-xs text-slate-500">
                  {independentMovies.length}
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {independentMovies.map((movie) => (
                  <button
                    key={movie.id}
                    type="button"
                    onClick={() => onSelect(movie)}
                    className="flex gap-3 rounded-2xl border border-white/[0.07] bg-[#151923] p-3 text-left transition hover:border-violet-500/30 hover:bg-[#191e2b]"
                  >
                    {movie.cover_url ? (
                      <img
                        src={movie.cover_url}
                        alt={`Pôster de ${movie.title}`}
                        className="h-28 w-20 shrink-0 rounded-lg bg-white/5 object-cover"
                      />
                    ) : (
                      <div className="flex h-28 w-20 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-violet-300">
                        <Film size={24} />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] text-slate-500">
                        Avulso
                      </span>

                      <h4 className="mt-1 line-clamp-2 text-sm font-semibold text-white">
                        {movie.title}
                      </h4>

                      {movie.creator && (
                        <p className="mt-1 truncate text-xs text-slate-500">
                          {movie.creator}
                        </p>
                      )}

                      <div className="mt-2 space-y-1 text-xs text-slate-500">
                        {movie.release_year && (
                          <p>{movie.release_year}</p>
                        )}

                        {movie.duration_minutes && (
                          <p>{formatDuration(movie.duration_minutes)}</p>
                        )}

                        {movie.rating !== null && (
                          <p className="inline-flex items-center gap-1 text-amber-300">
                            <Star size={11} fill="currentColor" />
                            {movie.rating}/5
                          </p>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* NENHUMA FRANQUIA OU FILME */}
          {filteredMovies.length === 0 && (
            <div className="rounded-2xl border border-dashed border-white/10 bg-[#151923]/60 px-5 py-12 text-center">
              <Layers size={28} className="mx-auto text-violet-300" />

              <h3 className="mt-3 font-semibold text-white">
                Nenhum resultado encontrado
              </h3>

              <p className="mt-2 text-sm text-slate-400">
                Tente alterar os filtros para visualizar sua coleção.
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
