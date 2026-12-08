
import type { Dispatch, SetStateAction } from "react";
import { Search } from "lucide-react";

import type { MediaType } from "../types";

interface LibraryFiltersProps {
  activeSection: MediaType;
  search: string;
  setSearch: (value: string) => void;
  statusFilter: string;
  setStatusFilter: (value: string) => void;
  availableGenres: string[];
  selectedGenres: string[];
  setSelectedGenres: Dispatch<SetStateAction<string[]>>;
  sizeFilter: string;
  setSizeFilter: (value: string) => void;
  ratingFilter: string;
  setRatingFilter: (value: string) => void;
}

export default function LibraryFilters({
  activeSection,
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  availableGenres,
  selectedGenres,
  setSelectedGenres,
  sizeFilter,
  setSizeFilter,
  ratingFilter,
  setRatingFilter,
}: LibraryFiltersProps) {
  return (
    <div className="space-y-4">
      {/* BUSCA E STATUS */}
      <div className="space-y-3">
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

        {(activeSection === "livro" ||
          activeSection === "serie" ||
          activeSection === "anime") && (
          <div className="space-y-3 rounded-2xl border border-white/[0.07] bg-[#151923] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-white">
                Filtros de{" "}
                {activeSection === "livro"
                  ? "livros"
                  : activeSection === "serie"
                    ? "séries"
                    : "animes"}
              </p>

              <button
                type="button"
                onClick={() => {
                  setSelectedGenres([]);
                  setSizeFilter("todos");
                  setRatingFilter("todos");
                  setSearch("");
                  setStatusFilter("todos");
                }}
                className="text-xs text-violet-300 transition hover:text-violet-200"
              >
                Limpar filtros
              </button>
            </div>

            {/* FILTRO DE GÊNEROS */}
            <div>
              <p className="mb-2 text-xs font-medium text-slate-400">
                Gêneros
              </p>

              {availableGenres.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Os gêneros cadastrados aparecerão aqui.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {availableGenres.map((genre) => {
                    const selected = selectedGenres.includes(genre);

                    return (
                      <button
                        key={genre}
                        type="button"
                        onClick={() => {
                          setSelectedGenres((current) =>
                            selected
                              ? current.filter((item) => item !== genre)
                              : [...current, genre]
                          );
                        }}
                        className={`rounded-full border px-3 py-1.5 text-xs transition ${
                          selected
                            ? "border-violet-500/50 bg-violet-500/20 text-violet-200"
                            : "border-white/10 bg-white/[0.03] text-slate-400 hover:border-violet-500/30 hover:text-violet-200"
                        }`}
                      >
                        {genre}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* FILTROS EXCLUSIVOS DOS LIVROS */}
            {activeSection === "livro" && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs font-medium text-slate-400">
                    Tamanho do livro
                  </label>

                  <select
                    value={sizeFilter}
                    onChange={(event) => setSizeFilter(event.target.value)}
                    className="w-full rounded-xl border border-white/[0.08] bg-[#10141d] px-3 py-2.5 text-sm text-slate-300 outline-none focus:border-violet-500/50"
                  >
                    <option value="todos">Todos os tamanhos</option>
                    <option value="pequeno">
                      Pequeno — menos de 100 páginas
                    </option>
                    <option value="medio">
                      Médio — 100 a 249 páginas
                    </option>
                    <option value="grande">
                      Grande — 250 a 400 páginas
                    </option>
                    <option value="grandao">
                      Grandão — mais de 400 páginas
                    </option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-medium text-slate-400">
                    Avaliação
                  </label>

                  <select
                    value={ratingFilter}
                    onChange={(event) => setRatingFilter(event.target.value)}
                    className="w-full rounded-xl border border-white/[0.08] bg-[#10141d] px-3 py-2.5 text-sm text-slate-300 outline-none focus:border-violet-500/50"
                  >
                    <option value="todos">Todas as avaliações</option>
                    <option value="4">4 estrelas ou mais</option>
                    <option value="3">3 estrelas ou mais</option>
                    <option value="2">2 estrelas ou mais</option>
                    <option value="1">1 estrela ou mais</option>
                    <option value="sem_avaliacao">Sem avaliação</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
