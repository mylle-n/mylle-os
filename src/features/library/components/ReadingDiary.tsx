
import type { FormEvent } from "react";

import type { LibraryReadingLog } from "../types";

import { formatDate } from "../utils/libraryConfig";
import { DetailMetric, FormField } from "./LibraryUI";
import { Pencil, Trash2 } from "lucide-react";

interface ReadingDiaryProps {
  pagesRead: number;
  logs: LibraryReadingLog[];

  readingDate: string;
  setReadingDate: (value: string) => void;

  readingPages: string;
  setReadingPages: (value: string) => void;

  readingNotes: string;
  setReadingNotes: (value: string) => void;

  readingSaving: boolean;
  readingError: string | null;

  editingReadingLogId: string | null;

  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onCancelEdit: () => void;
  onEditLog: (log: LibraryReadingLog) => void;
  onDeleteLog: (logId: string) => void;
}

export default function ReadingDiary({
  pagesRead,
  logs,
  readingDate,
  setReadingDate,
  readingPages,
  setReadingPages,
  readingNotes,
  setReadingNotes,
  readingSaving,
  readingError,
  editingReadingLogId,
  onSubmit,
  onCancelEdit,
  onEditLog,
  onDeleteLog,
}: ReadingDiaryProps) {
  return (
    <div className="space-y-4 rounded-2xl border border-violet-500/20 bg-violet-500/[0.04] p-4">
      <div>
        <h4 className="font-semibold text-white">
          Diário de leitura
        </h4>
        <p className="mt-1 text-xs text-slate-400">
          Registre quantas páginas você leu em cada dia.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <DetailMetric
          label="Total de páginas lidas"
          value={`${pagesRead} páginas`}
        />

        <DetailMetric
          label="Total de registros"
          value={`${logs.length}`}
        />
      </div>

      <form onSubmit={onSubmit} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Data da leitura">
            <input
              type="date"
              required
              value={readingDate}
              onChange={(event) => setReadingDate(event.target.value)}
              className="form-input"
            />
          </FormField>

          <FormField label="Páginas lidas">
            <input
              type="number"
              required
              min="1"
              step="1"
              value={readingPages}
              onChange={(event) => setReadingPages(event.target.value)}
              className="form-input"
              placeholder="Ex.: 25"
            />
          </FormField>
        </div>

        <FormField label="Observações (opcional)">
          <textarea
            rows={2}
            value={readingNotes}
            onChange={(event) => setReadingNotes(event.target.value)}
            className="form-input resize-none"
            placeholder="O que achou da leitura de hoje?"
          />
        </FormField>

        {readingError && (
          <p className="rounded-lg bg-rose-500/10 p-3 text-sm text-rose-300">
            {readingError}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          {editingReadingLogId && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="rounded-xl px-3 py-2 text-sm text-slate-400 hover:bg-white/5"
            >
              Cancelar edição
            </button>
          )}

          <button
            type="submit"
            disabled={readingSaving}
            className="ml-auto rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
          >
            {readingSaving
              ? "Salvando..."
              : editingReadingLogId
                ? "Atualizar leitura"
                : "Registrar leitura"}
          </button>
        </div>
      </form>

      <div className="border-t border-white/[0.07] pt-4">
        <h5 className="mb-3 text-sm font-semibold text-white">
          Histórico de leitura
        </h5>

        {logs.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/10 p-4 text-center text-sm text-slate-500">
            Nenhuma leitura registrada ainda.
          </p>
        ) : (
          <div className="max-h-64 space-y-2 overflow-y-auto">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-white">
                    {log.pages_read} páginas
                  </p>

                  <p className="text-xs text-slate-500">
                    {formatDate(log.reading_date)}
                  </p>

                  {log.notes && (
                    <p className="mt-1 whitespace-pre-wrap text-xs text-slate-400">
                      {log.notes}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onEditLog(log)}
                  title="Editar registro"
                  className="rounded-lg p-2 text-slate-400 hover:bg-violet-500/10 hover:text-violet-300"
                >
                  <Pencil size={15} />
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteLog(log.id)}
                  title="Excluir registro"
                  className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/10 hover:text-rose-300"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
