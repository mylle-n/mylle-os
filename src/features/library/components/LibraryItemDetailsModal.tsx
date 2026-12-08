
import type { ComponentProps } from "react";
import {
  BookOpen,
  Pencil,
  Trash2,
  Star,
} from "lucide-react";

import type {
  LibraryItem,
  LibraryStatus,
} from "../types";

import {
  statusLabels,
  statusColors,
  formatDate,
  getProgressPercentage,
  getBookSize,
} from "../utils/libraryConfig";

import {
  Modal,
  DetailMetric,
} from "./LibraryUI";

import SeriesTracker from "./SeriesTracker";
import ReadingDiary from "./ReadingDiary";

interface LibraryItemDetailsModalProps {
  item: LibraryItem;
  elapsedDays: number | null;

  onClose: () => void;
  onDelete: (item: LibraryItem) => void;
  onEdit: (item: LibraryItem) => void;
  onStatusChange: (
    item: LibraryItem,
    status: LibraryStatus
  ) => void;

  seriesTrackerProps: ComponentProps<typeof SeriesTracker>;
  readingDiaryProps: ComponentProps<typeof ReadingDiary>;
}

export default function LibraryItemDetailsModal({
  item,
  elapsedDays,
  onClose,
  onDelete,
  onEdit,
  onStatusChange,
  seriesTrackerProps,
  readingDiaryProps,
}: LibraryItemDetailsModalProps) {
  return (
    <Modal
      title="Detalhes do título"
      onClose={onClose}
    >
      <div className="space-y-5">
        <div className="flex gap-4">
          {item.cover_url ? (
            <img
              src={item.cover_url}
              alt={`Capa de ${item.title}`}
              className="h-36 w-24 shrink-0 rounded-xl bg-white/5 object-cover"
            />
          ) : (
            <div className="flex h-36 w-24 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
              <BookOpen size={30} />
            </div>
          )}

          <div className="min-w-0">
            <h3 className="text-xl font-bold text-white">
              {item.title}
            </h3>

            {item.creator && (
              <p className="mt-1 text-sm text-slate-400">
                {item.creator}
              </p>
            )}

            <span
              className={`mt-3 inline-flex rounded-full border px-2.5 py-1 text-xs ${
                statusColors[item.status]
              }`}
            >
              {statusLabels[item.status]}
            </span>

            {item.rating !== null && (
              <div className="mt-3 flex items-center gap-1.5 text-sm text-amber-300">
                <Star size={15} fill="currentColor" />
                {item.rating}/5
              </div>
            )}
          </div>
        </div>

        {item.description && (
          <p className="text-sm leading-relaxed text-slate-300">
            {item.description}
          </p>
        )}

        {(item.media_type === "serie" ||
          item.media_type === "anime") && (
          <SeriesTracker {...seriesTrackerProps} />
        )}

        {/* INFORMAÇÕES ESPECÍFICAS DO FILME */}
        {item.media_type === "filme" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <DetailMetric
                label="Ano de lançamento"
                value={item.release_year?.toString() ?? "—"}
              />

              <DetailMetric
                label="Duração"
                value={
                  item.duration_minutes
                    ? `${Math.floor(item.duration_minutes / 60)}h ${
                        item.duration_minutes % 60
                      }min`
                    : "—"
                }
              />

              <DetailMetric
                label="Conclusão"
                value={formatDate(item.completed_at)}
              />
            </div>

            {item.franchise_name && (
              <div className="rounded-xl border border-violet-500/20 bg-violet-500/[0.05] p-4">
                <p className="text-xs font-medium uppercase tracking-wider text-violet-300">
                  Franquia / saga
                </p>

                <h4 className="mt-1 font-semibold text-white">
                  {item.franchise_name}
                </h4>

                {item.franchise_position && (
                  <p className="mt-1 text-sm text-slate-400">
                    Filme {item.franchise_position}
                    {item.franchise_total
                      ? ` de ${item.franchise_total}`
                      : ""}
                  </p>
                )}
              </div>
            )}

            {(item.genres?.length || item.genre) && (
              <div>
                <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-500">
                  Gêneros
                </p>

                <div className="flex flex-wrap gap-2">
                  {(
                    item.genres?.length
                      ? item.genres
                      : [item.genre!]
                  ).map((genre) => (
                    <span
                      key={genre}
                      className="rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1.5 text-xs text-violet-200"
                    >
                      {genre}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* INFORMAÇÕES ESPECÍFICAS DO LIVRO */}
        {item.media_type === "livro" && (
          <div className="space-y-3">
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-500">
                Gêneros
              </p>

              <div className="flex flex-wrap gap-2">
                {(item.genres?.length
                  ? item.genres
                  : item.genre
                    ? [item.genre]
                    : []
                ).map((genre) => (
                  <span
                    key={genre}
                    className="rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1.5 text-xs text-violet-200"
                  >
                    {genre}
                  </span>
                ))}

                {!item.genres?.length && !item.genre && (
                  <span className="text-xs text-slate-500">
                    Nenhum gênero cadastrado.
                  </span>
                )}
              </div>
            </div>

            {getBookSize(item.progress_total) && (
              <div>
                <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-500">
                  Classificação por tamanho
                </p>

                <span
                  className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-medium ${
                    getBookSize(item.progress_total)!.color
                  }`}
                >
                  {getBookSize(item.progress_total)!.label}
                  {" · "}
                  {item.progress_total} páginas
                </span>
              </div>
            )}
          </div>
        )}

        {/* DATAS E PROGRESSO */}
        <div className="grid grid-cols-2 gap-3">
          <DetailMetric
            label="Início"
            value={formatDate(item.started_at)}
          />

          <DetailMetric
            label="Conclusão"
            value={formatDate(item.completed_at)}
          />

          <DetailMetric
            label="Tempo decorrido"
            value={
              elapsedDays !== null
                ? `${elapsedDays} dias`
                : "Não iniciado"
            }
          />

          <DetailMetric
            label="Progresso"
            value={
              item.progress_total
                ? `${item.progress_current}/${item.progress_total} ${
                    item.progress_label ?? ""
                  }`
                : `${item.progress_current} ${
                    item.progress_label ?? "unidades"
                  }`
            }
          />
        </div>

        {item.progress_total &&
          item.progress_total > 0 && (
            <div>
              <div className="mb-2 flex justify-between text-xs text-slate-400">
                <span>Progresso</span>
                <span>{getProgressPercentage(item)}%</span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-violet-500 transition-all"
                  style={{
                    width: `${getProgressPercentage(item)}%`,
                  }}
                />
              </div>
            </div>
          )}

        {/* DIÁRIO DE LEITURA */}
        {item.media_type === "livro" && (
          <ReadingDiary {...readingDiaryProps} />
        )}

        {/* ANOTAÇÕES */}
        {item.notes && (
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Anotações pessoais
            </p>

            <p className="whitespace-pre-wrap text-sm text-slate-300">
              {item.notes}
            </p>
          </div>
        )}

        {/* ATUALIZAÇÃO DE STATUS */}
        <div>
          <label className="mb-2 block text-xs font-medium text-slate-400">
            Atualizar status
          </label>

          <select
            value={item.status}
            onChange={(event) =>
              onStatusChange(
                item,
                event.target.value as LibraryStatus
              )
            }
            className="form-input"
          >
            {Object.entries(statusLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        {/* AÇÕES */}
        <div className="flex flex-wrap justify-between gap-2 border-t border-white/[0.07] pt-4">
          <button
            onClick={() => onDelete(item)}
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-rose-300 hover:bg-rose-500/10"
          >
            <Trash2 size={15} />
            Excluir
          </button>

          <button
            onClick={() => onEdit(item)}
            className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-500"
          >
            <Pencil size={15} />
            Editar título
          </button>
        </div>
      </div>
    </Modal>
  );
}
