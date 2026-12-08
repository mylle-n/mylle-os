import {
  CheckCircle,
  Flag,
  Layers,
  Library as LibraryIcon,
  Play,
  Plus,
} from "lucide-react";

import type { MediaType } from "../types";

import { BookmarkIcon } from "./LibraryUI";

interface LibraryHeaderProps {
  activeSection: MediaType | "maratonas";
  statistics: {
    total: number;
    planned: number;
    inProgress: number;
    completed: number;
    marathons: number;
  };
  onAddItem: () => void;
  onAddMarathon: () => void;
}

export default function LibraryHeader({
  activeSection,
  statistics,
  onAddItem,
  onAddMarathon,
}: LibraryHeaderProps) {
  const isMarathonsSection = activeSection === "maratonas";

  const metrics = [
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
  ];

  return (
    <>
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
          onClick={isMarathonsSection ? onAddMarathon : onAddItem}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-violet-500"
        >
          <Plus size={17} />
          {isMarathonsSection ? "Nova maratona" : "Adicionar título"}
        </button>
      </div>

      {/* INDICADORES */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {metrics.map((metric) => {
          const Icon = metric.icon;

          return (
            <div
              key={metric.label}
              className="rounded-2xl border border-white/[0.07] bg-[#151923] p-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">
                  {metric.label}
                </span>

                <Icon size={17} className={metric.color} />
              </div>

              <p className="mt-3 text-2xl font-bold text-white">
                {metric.value}
              </p>
            </div>
          );
        })}
      </div>
    </>
  );
}