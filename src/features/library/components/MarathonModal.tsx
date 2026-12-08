
import type { FormEvent } from "react";

import type {
  LibraryItem,
  LibraryMarathon,
} from "../types";

import { mediaSections } from "../utils/libraryConfig";
import { FormField, Modal } from "./LibraryUI";

interface MarathonModalProps {
  open: boolean;
  editingMarathon: LibraryMarathon | null;

  title: string;
  setTitle: (value: string) => void;

  description: string;
  setDescription: (value: string) => void;

  selectedItems: string[];
  toggleItem: (itemId: string) => void;

  items: LibraryItem[];

  saving: boolean;
  actionError: string | null;

  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export default function MarathonModal({
  open,
  editingMarathon,
  title,
  setTitle,
  description,
  setDescription,
  selectedItems,
  toggleItem,
  items,
  saving,
  actionError,
  onClose,
  onSubmit,
}: MarathonModalProps) {
  if (!open) return null;

  return (
    <Modal
      title={editingMarathon ? "Editar maratona" : "Nova maratona"}
      onClose={onClose}
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <FormField label="Nome da maratona *">
          <input
            required
            autoFocus
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="form-input"
            placeholder="Ex.: Maratona MCU"
          />
        </FormField>

        <FormField label="Descrição">
          <textarea
            rows={2}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className="form-input resize-none"
            placeholder="Descreva o tema ou objetivo da maratona..."
          />
        </FormField>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="text-sm font-medium text-slate-300">
              Títulos da maratona
            </label>

            <span className="text-xs text-slate-500">
              {selectedItems.length} selecionados
            </span>
          </div>

          {items.length === 0 ? (
            <p className="rounded-xl border border-white/[0.07] p-4 text-sm text-slate-400">
              Você ainda não tem títulos cadastrados. Adicione filmes,
              séries ou outros conteúdos primeiro.
            </p>
          ) : (
            <div className="max-h-64 space-y-1 overflow-y-auto rounded-xl border border-white/[0.07] p-2">
              {items.map((item) => (
                <label
                  key={item.id}
                  className="flex cursor-pointer items-center gap-3 rounded-lg p-2.5 transition hover:bg-white/5"
                >
                  <input
                    type="checkbox"
                    checked={selectedItems.includes(item.id)}
                    onChange={() => toggleItem(item.id)}
                    className="h-4 w-4 accent-violet-500"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-white">
                      {item.title}
                    </p>

                    <p className="text-xs text-slate-500">
                      {mediaSections.find(
                        (section) => section.id === item.media_type
                      )?.label ?? item.media_type}
                    </p>
                  </div>
                </label>
              ))}
            </div>
          )}
        </div>

        {actionError && (
          <p className="rounded-lg bg-rose-500/10 p-3 text-sm text-rose-300">
            {actionError}
          </p>
        )}

        <div className="flex justify-end gap-2 border-t border-white/[0.07] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-4 py-2.5 text-sm text-slate-300 hover:bg-white/5"
          >
            Cancelar
          </button>

          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
          >
            {saving ? "Salvando..." : "Salvar maratona"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
