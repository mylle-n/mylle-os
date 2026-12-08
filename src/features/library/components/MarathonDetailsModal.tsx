
import { Flag, Pencil, Trash2, X } from "lucide-react";

import type {
  LibraryItem,
  LibraryMarathon,
  LibraryStatus,
  MarathonStatus,
} from "../types";

import { Modal } from "./LibraryUI";

interface MarathonDetailsModalProps {
  marathon: LibraryMarathon;
  items: LibraryItem[];
  statusLabels: Record<LibraryStatus, string>;
  onClose: () => void;
  onStatusChange: (
    marathon: LibraryMarathon,
    status: MarathonStatus
  ) => void;
  onRemoveItem: (itemId: string) => Promise<void>;
  onDelete: (marathon: LibraryMarathon) => void;
  onEdit: (marathon: LibraryMarathon) => void;
}

export default function MarathonDetailsModal({
  marathon,
  items,
  statusLabels,
  onClose,
  onStatusChange,
  onRemoveItem,
  onDelete,
  onEdit,
}: MarathonDetailsModalProps) {
  return (
    <Modal
      title="Detalhes da maratona"
      onClose={onClose}
    >
      <div className="space-y-5">
        <div>
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10 text-amber-300">
            <Flag size={22} />
          </div>

          <h3 className="text-xl font-bold text-white">
            {marathon.title}
          </h3>

          <p className="mt-1 text-sm text-slate-400">
            {marathon.description || "Sem descrição."}
          </p>
        </div>

        <div>
          <label className="mb-2 block text-xs font-medium text-slate-400">
            Status da maratona
          </label>

          <select
            value={marathon.status}
            onChange={(event) =>
              onStatusChange(
                marathon,
                event.target.value as MarathonStatus
              )
            }
            className="form-input"
          >
            <option value="planejada">Planejada</option>
            <option value="em_andamento">Em andamento</option>
            <option value="concluida">Concluída</option>
            <option value="pausada">Pausada</option>
          </select>
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between">
            <h4 className="text-sm font-semibold text-white">
              Sequência de títulos
            </h4>

            <span className="text-xs text-slate-500">
              {items.length} títulos
            </span>
          </div>

          <div className="space-y-2">
            {items.length === 0 ? (
              <p className="rounded-xl border border-white/[0.07] p-4 text-sm text-slate-400">
                Nenhum título associado ainda.
              </p>
            ) : (
              items.map((item, index) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-xs font-semibold text-violet-300">
                    {index + 1}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white">
                      {item.title}
                    </p>

                    <p className="text-xs text-slate-500">
                      {statusLabels[item.status]}
                    </p>
                  </div>

                  <button
                    onClick={() => onRemoveItem(item.id)}
                    title="Remover da maratona"
                    className="rounded-lg p-2 text-slate-500 hover:bg-rose-500/10 hover:text-rose-300"
                  >
                    <X size={15} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="flex flex-wrap justify-between gap-2 border-t border-white/[0.07] pt-4">
          <button
            onClick={() => onDelete(marathon)}
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-rose-300 hover:bg-rose-500/10"
          >
            <Trash2 size={15} />
            Excluir
          </button>

          <button
            onClick={() => onEdit(marathon)}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-500"
          >
            <Pencil size={15} />
            Editar maratona
          </button>
        </div>
      </div>
    </Modal>
  );
}
