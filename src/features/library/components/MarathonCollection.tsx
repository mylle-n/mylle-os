import { Flag } from "lucide-react";

import type {
  LibraryItem,
  LibraryMarathon,
} from "../types";

import { marathonStatusLabels } from "../utils/libraryConfig";
import { EmptyState } from "./LibraryUI";

interface MarathonCollectionProps {
  marathons: LibraryMarathon[];
  getMarathonItems: (marathonId: string) => LibraryItem[];
  onSelect: (marathon: LibraryMarathon) => void;
  onCreate: () => void;
}

export default function MarathonCollection({
  marathons,
  getMarathonItems,
  onSelect,
  onCreate,
}: MarathonCollectionProps) {
  if (marathons.length === 0) {
    return (
      <EmptyState
        title="Nenhuma maratona criada"
        description="Crie uma lista temática para organizar uma sequência de filmes, séries ou outros conteúdos."
        action="Criar primeira maratona"
        onAction={onCreate}
      />
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {marathons.map((marathon) => {
        const marathonContents = getMarathonItems(marathon.id);

        return (
          <button
            key={marathon.id}
            onClick={() => onSelect(marathon)}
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
  );
}
