import type { LibraryItem } from "../types";
import { LibraryItemCard, EmptyState } from "./LibraryUI";

interface LibraryItemCollectionProps {
  items: LibraryItem[];
  hasActiveFilters: boolean;
  getElapsedDays: (
    startedAt: LibraryItem["started_at"],
    completedAt: LibraryItem["completed_at"]
  ) => number | null;
  onSelect: (item: LibraryItem) => void;
  onAdd: () => void;
}

export default function LibraryItemCollection({
  items,
  hasActiveFilters,
  getElapsedDays,
  onSelect,
  onAdd,
}: LibraryItemCollectionProps) {
  if (items.length === 0) {
    return (
      <EmptyState
        title={
          hasActiveFilters
            ? "Nenhum resultado encontrado"
            : "Sua coleção começa aqui"
        }
        description={
          hasActiveFilters
            ? "Tente remover alguns filtros ou modificar sua busca."
            : "Adicione seu primeiro título para começar a organizar sua coleção."
        }
        action={
          hasActiveFilters
            ? undefined
            : "Adicionar título"
        }
        onAction={onAdd}
      />
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((item) => (
        <LibraryItemCard
          key={item.id}
          item={item}
          elapsedDays={getElapsedDays(
            item.started_at,
            item.completed_at
          )}
          onOpen={() => onSelect(item)}
        />
      ))}
    </div>
  );
}
