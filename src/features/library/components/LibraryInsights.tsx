
import { useMemo, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Flame,
  Layers,
} from "lucide-react";

import type {
  LibraryItem,
  LibraryReadingLog,
} from "../types";

interface LibraryInsightsProps {
  items: LibraryItem[];
  readingLogs: LibraryReadingLog[];
}

function getMonthKey(year: number, month: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}`;
}

function formatMonth(year: number, month: number) {
  return new Date(year, month, 1).toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
}

function MetricCard({
  label,
  value,
  description,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  description: string;
  icon: React.ElementType;
}) {
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-[#151923] p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-slate-400">{label}</span>
        <Icon size={17} className="text-violet-300" />
      </div>

      <p className="mt-3 text-2xl font-bold text-white">{value}</p>

      <p className="mt-1 text-[11px] text-slate-500">{description}</p>
    </div>
  );
}

export default function LibraryInsights({
  items,
  readingLogs,
}: LibraryInsightsProps) {
  const today = new Date();

  const [selectedMonth, setSelectedMonth] = useState(
    today.getMonth()
  );

  const [selectedYear, setSelectedYear] = useState(
    today.getFullYear()
  );

  const monthlyData = useMemo(() => {
    const monthKey = getMonthKey(selectedYear, selectedMonth);

    const logs = readingLogs.filter((log) =>
      log.reading_date.startsWith(monthKey)
    );

    const totalPages = logs.reduce(
      (total, log) => total + log.pages_read,
      0
    );

    const readingDays = new Set(
      logs.map((log) => log.reading_date)
    ).size;

    const daysInMonth = new Date(
      selectedYear,
      selectedMonth + 1,
      0
    ).getDate();

    const booksWithReading = new Set(
      logs.map((log) => log.item_id)
    ).size;

    const completedBooks = items.filter(
      (item) =>
        item.media_type === "livro" &&
        item.status === "concluido" &&
        item.completed_at?.startsWith(monthKey)
    ).length;

    const genreMap = new Map<string, number>();

    logs.forEach((log) => {
      const book = items.find(
        (item) => item.id === log.item_id
      );

      const genre = book?.genre?.trim() || "Sem gênero";

      genreMap.set(
        genre,
        (genreMap.get(genre) ?? 0) + log.pages_read
      );
    });

    const genres = Array.from(genreMap.entries())
      .map(([genre, pages]) => ({ genre, pages }))
      .sort((a, b) => b.pages - a.pages);

    return {
      totalPages,
      readingDays,
      daysInMonth,
      booksWithReading,
      completedBooks,
      averagePerCalendarDay: totalPages / daysInMonth,
      averagePerReadingDay:
        readingDays > 0 ? totalPages / readingDays : 0,
      genres,
    };
  }, [items, readingLogs, selectedMonth, selectedYear]);

  const history = useMemo(() => {
    return Array.from({ length: 6 }, (_, index) => {
      const date = new Date(
        selectedYear,
        selectedMonth - 5 + index,
        1
      );

      const year = date.getFullYear();
      const month = date.getMonth();
      const key = getMonthKey(year, month);

      const logs = readingLogs.filter((log) =>
        log.reading_date.startsWith(key)
      );

      const pages = logs.reduce(
        (total, log) => total + log.pages_read,
        0
      );

      const completed = items.filter(
        (item) =>
          item.media_type === "livro" &&
          item.status === "concluido" &&
          item.completed_at?.startsWith(key)
      ).length;

      return {
        key,
        label: date.toLocaleDateString("pt-BR", {
          month: "short",
        }),
        pages,
        completed,
      };
    });
  }, [items, readingLogs, selectedMonth, selectedYear]);

  const maxPages = Math.max(
    ...history.map((month) => month.pages),
    1
  );

  const changeMonth = (direction: number) => {
    const date = new Date(
      selectedYear,
      selectedMonth + direction,
      1
    );

    setSelectedMonth(date.getMonth());
    setSelectedYear(date.getFullYear());
  };

  const currentMonthIsFuture =
    selectedYear > today.getFullYear() ||
    (selectedYear === today.getFullYear() &&
      selectedMonth > today.getMonth());

  return (
    <section className="space-y-4 rounded-2xl border border-violet-500/20 bg-[#151923] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-violet-300">
            <Layers size={18} />
            <span className="text-xs font-semibold uppercase tracking-[0.15em]">
              Desempenho literário
            </span>
          </div>

          <h2 className="mt-1 text-lg font-bold text-white">
            Estatísticas de leitura
          </h2>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.03] p-1">
          <button
            type="button"
            onClick={() => changeMonth(-1)}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
            aria-label="Mês anterior"
          >
            <ChevronLeft size={17} />
          </button>

          <span className="min-w-32 text-center text-sm font-medium capitalize text-white">
            {formatMonth(selectedYear, selectedMonth)}
          </span>

          <button
            type="button"
            onClick={() => changeMonth(1)}
            disabled={currentMonthIsFuture}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
            aria-label="Próximo mês"
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <MetricCard
          label="Páginas lidas"
          value={monthlyData.totalPages.toLocaleString("pt-BR")}
          description="Total registrado no mês"
          icon={BookOpen}
        />

        <MetricCard
          label="Livros concluídos"
          value={monthlyData.completedBooks}
          description="Finalizados neste mês"
          icon={BookOpen}
        />

        <MetricCard
          label="Dias de leitura"
          value={monthlyData.readingDays}
          description={`De ${monthlyData.daysInMonth} dias`}
          icon={CalendarDays}
        />

        <MetricCard
          label="Livros movimentados"
          value={monthlyData.booksWithReading}
          description="Com pelo menos um registro"
          icon={Flame}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
          <h3 className="text-sm font-semibold text-white">
            Ritmo de leitura
          </h3>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div>
              <p className="text-xs text-slate-500">
                Média por dia do mês
              </p>
              <p className="mt-1 text-xl font-bold text-violet-300">
                {monthlyData.averagePerCalendarDay.toFixed(1)}
              </p>
              <p className="text-[11px] text-slate-500">
                páginas/dia
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">
                Média nos dias de leitura
              </p>
              <p className="mt-1 text-xl font-bold text-emerald-300">
                {monthlyData.averagePerReadingDay.toFixed(1)}
              </p>
              <p className="text-[11px] text-slate-500">
                páginas/dia
              </p>
            </div>
          </div>

          <div className="mt-4 border-t border-white/[0.07] pt-3">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Clock3 size={14} />
              {monthlyData.readingDays > 0
                ? `Você leu em ${monthlyData.readingDays} dias diferentes.`
                : "Ainda não há registros neste mês."}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
          <h3 className="text-sm font-semibold text-white">
            Páginas por gênero
          </h3>

          {monthlyData.genres.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">
              Registre leituras para visualizar seus gêneros mais lidos.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {monthlyData.genres.map((genre) => {
                const percentage =
                  (genre.pages / monthlyData.totalPages) * 100;

                return (
                  <div key={genre.genre}>
                    <div className="mb-1 flex items-center justify-between gap-3 text-xs">
                      <span className="truncate text-slate-300">
                        {genre.genre}
                      </span>
                      <span className="shrink-0 text-slate-500">
                        {genre.pages.toLocaleString("pt-BR")} pág.
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-violet-500 transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Histórico de desempenho
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Comparação dos últimos seis meses até o período selecionado.
            </p>
          </div>
        </div>

        <div className="flex h-40 items-end gap-2 sm:gap-4">
          {history.map((month) => {
            const height =
              month.pages > 0
                ? Math.max((month.pages / maxPages) * 100, 5)
                : 2;

            return (
              <div
                key={month.key}
                className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
              >
                <span className="text-[10px] text-slate-400">
                  {month.pages > 0 ? month.pages : ""}
                </span>

                <div className="flex h-full w-full items-end">
                  <div
                    className="w-full rounded-t-lg bg-gradient-to-t from-violet-700 to-violet-400 transition-all"
                    style={{ height: `${height}%` }}
                    title={`${month.pages} páginas`}
                  />
                </div>

                <span className="text-[10px] capitalize text-slate-500">
                  {month.label}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap gap-4 border-t border-white/[0.07] pt-3 text-xs text-slate-400">
          <span>
            Total no período:{" "}
            <strong className="text-white">
              {history
                .reduce((total, month) => total + month.pages, 0)
                .toLocaleString("pt-BR")}{" "}
              páginas
            </strong>
          </span>

          <span>
            Livros concluídos:{" "}
            <strong className="text-white">
              {history.reduce(
                (total, month) => total + month.completed,
                0
              )}
            </strong>
          </span>
        </div>
      </div>
    </section>
  );
}
