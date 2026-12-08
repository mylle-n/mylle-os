
import {
  BookOpen,
  Plus,
  Star,
  Clock,
  Eye,
  X,
  Library as LibraryIcon,
} from "lucide-react";

import type { ReactNode } from "react";

import type {
  LibraryItem,
} from "../types";

import {
  getProgressPercentage,
  getBookSize,
  statusColors,
  statusLabels,
} from "../utils/libraryConfig";

// =====================================================
// ÍCONE DE MARCADOR
// =====================================================

export function BookmarkIcon({
  size = 17,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return <BookOpen size={size} className={className} />;
}

// =====================================================
// CARD DE CONTEÚDO
// =====================================================

export function LibraryItemCard({
  item,
  elapsedDays,
  onOpen,
}: {
  item: LibraryItem;
  elapsedDays: number | null;
  onOpen: () => void;
}) {
  const percentage = getProgressPercentage(item);

  return (
    <button
      onClick={onOpen}
      className="group flex min-h-48 gap-4 rounded-2xl border border-white/[0.07] bg-[#151923] p-4 text-left transition hover:border-violet-500/30 hover:bg-[#191e2b]"
    >
      {item.cover_url ? (
        <img
          src={item.cover_url}
          alt={`Capa de ${item.title}`}
          className="h-36 w-24 shrink-0 rounded-xl bg-white/5 object-cover"
        />
      ) : (
        <div className="flex h-36 w-24 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-300">
          <BookOpen size={27} />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <div>
          <span
            className={`inline-flex rounded-full border px-2 py-1 text-[10px] ${
              statusColors[item.status]
            }`}
          >
            {statusLabels[item.status]}
          </span>

          <h3 className="mt-2 line-clamp-2 font-semibold text-white group-hover:text-violet-200">
            {item.title}
          </h3>

          {item.creator && (
            <p className="mt-1 truncate text-xs text-slate-500">
              {item.creator}
            </p>
          )}

          {(item.media_type === "livro" ||
            item.media_type === "serie" ||
            item.media_type === "anime") && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {(item.genres?.length
                ? item.genres
                : item.genre
                  ? [item.genre]
                  : []
              )
                .slice(0, 3)
                .map((genre) => (
                  <span
                    key={genre}
                    className="rounded-full border border-violet-500/20 bg-violet-500/[0.07] px-2 py-0.5 text-[10px] text-violet-300"
                  >
                    {genre}
                  </span>
                ))}

              {item.media_type === "livro" &&
                getBookSize(item.progress_total) && (
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] ${
                      getBookSize(item.progress_total)!.color
                    }`}
                  >
                    {getBookSize(item.progress_total)!.label}
                  </span>
                )}
            </div>
          )}
        </div>

        <div className="mt-auto pt-3">
          {item.progress_total && item.progress_total > 0 ? (
            <>
              <div className="mb-1.5 flex justify-between text-[10px] text-slate-400">
                <span>
                  {item.progress_current}/{item.progress_total}{" "}
                  {item.progress_label ?? ""}
                </span>

                <span>{percentage}%</span>
              </div>

              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-violet-500"
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </>
          ) : (
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              {item.rating !== null ? (
                <>
                  <Star size={12} className="text-amber-300" />
                  {item.rating}/5
                </>
              ) : elapsedDays !== null ? (
                <>
                  <Clock size={12} />
                  {elapsedDays} dias
                </>
              ) : (
                <>
                  <Eye size={12} />
                  Ver detalhes
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </button>
  );
}

// =====================================================
// ESTADO VAZIO
// =====================================================

export function EmptyState({
  title,
  description,
  action,
  onAction,
}: {
  title: string;
  description: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-white/10 bg-[#151923]/60 px-5 py-14 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-300">
        <LibraryIcon size={25} />
      </div>

      <h3 className="mt-4 font-semibold text-white">{title}</h3>

      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-400">
        {description}
      </p>

      {action && onAction && (
        <button
          onClick={onAction}
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-500"
        >
          <Plus size={16} />
          {action}
        </button>
      )}
    </div>
  );
}

// =====================================================
// MODAL PADRÃO
// =====================================================

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#151923] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
          <h2 className="font-semibold text-white">{title}</h2>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

// =====================================================
// CAMPO DE FORMULÁRIO
// =====================================================

export function FormField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-medium text-slate-400">
        {label}
      </label>

      {children}
    </div>
  );
}

// =====================================================
// MÉTRICA DOS DETALHES
// =====================================================

export function DetailMetric({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
      <p className="text-[11px] text-slate-500">{label}</p>

      <p className="mt-1 text-sm font-medium text-slate-200">
        {value}
      </p>
    </div>
  );
}
