
import {
  BookOpen,
  Film,
  Tv,
  Clapperboard,
  Book,
  Flag,
} from "lucide-react";

import type {
  LibraryItem,
  LibraryItemInput,
  LibraryStatus,
  MarathonStatus,
  MediaType,
} from "../types";

// =====================================================
// SEÇÕES DA BIBLIOTECA
// =====================================================

export const mediaSections: {
  id: MediaType | "maratonas";
  label: string;
  icon: typeof BookOpen;
}[] = [
  { id: "livro", label: "Livros", icon: BookOpen },
  { id: "filme", label: "Filmes", icon: Film },
  { id: "serie", label: "Séries", icon: Tv },
  { id: "anime", label: "Animes", icon: Clapperboard },
  { id: "manga_hq", label: "Mangás / HQ", icon: Book },
  { id: "maratonas", label: "Maratonas", icon: Flag },
];

// =====================================================
// STATUS DOS CONTEÚDOS
// =====================================================

export const statusLabels: Record<LibraryStatus, string> = {
  planejado: "Planejado",
  em_andamento: "Em andamento",
  concluido: "Concluído",
  pausado: "Pausado",
  abandonado: "Abandonado",
};

export const statusColors: Record<LibraryStatus, string> = {
  planejado: "border-slate-500/30 bg-slate-500/10 text-slate-300",
  em_andamento: "border-violet-500/30 bg-violet-500/10 text-violet-300",
  concluido: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  pausado: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  abandonado: "border-rose-500/30 bg-rose-500/10 text-rose-300",
};

// =====================================================
// STATUS DAS MARATONAS
// =====================================================

export const marathonStatusLabels: Record<MarathonStatus, string> = {
  planejada: "Planejada",
  em_andamento: "Em andamento",
  concluida: "Concluída",
  pausada: "Pausada",
};

// =====================================================
// FORMULÁRIO PADRÃO
// =====================================================

export const emptyItemForm: LibraryItemInput = {
  title: "",
  media_type: "livro",
  creator: "",
  description: "",
  cover_url: "",
  genre: "",
  genres: [],
  status: "planejado",
  added_at: new Date().toISOString().slice(0, 10),
  started_at: null,
  completed_at: null,
  progress_current: 0,
  progress_total: null,
  progress_label: "",
  rating: null,
  notes: "",

  release_year: null,
  duration_minutes: null,
  franchise_name: "",
  franchise_position: null,
  franchise_total: null,
};

// =====================================================
// FORMATAÇÃO DE DATAS
// =====================================================

export function formatDate(date: string | null) {
  if (!date) return "—";

  return new Date(`${date}T00:00:00`).toLocaleDateString("pt-BR");
}

// =====================================================
// PROGRESSO DOS CONTEÚDOS
// =====================================================

export function getProgressPercentage(item: LibraryItem) {
  if (!item.progress_total || item.progress_total <= 0) return 0;

  return Math.min(
    100,
    Math.round((item.progress_current / item.progress_total) * 100)
  );
}

// =====================================================
// CLASSIFICAÇÃO DO TAMANHO DOS LIVROS
// =====================================================

export function getBookSize(pages: number | null): {
  label: string;
  value: "pequeno" | "medio" | "grande" | "grandao";
  color: string;
} | null {
  if (!pages || pages <= 0) return null;

  if (pages < 100) {
    return {
      label: "Pequeno",
      value: "pequeno",
      color: "border-sky-500/30 bg-sky-500/10 text-sky-300",
    };
  }

  if (pages < 250) {
    return {
      label: "Médio",
      value: "medio",
      color: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    };
  }

  if (pages <= 400) {
    return {
      label: "Grande",
      value: "grande",
      color: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    };
  }

  return {
    label: "Grandão",
    value: "grandao",
    color: "border-fuchsia-500/30 bg-fuchsia-500/10 text-fuchsia-300",
  };
}
