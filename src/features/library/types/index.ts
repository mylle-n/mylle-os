
export type MediaType =
  | "livro"
  | "filme"
  | "serie"
  | "anime"
  | "manga_hq";

export type LibraryStatus =
  | "planejado"
  | "em_andamento"
  | "concluido"
  | "pausado"
  | "abandonado";

export type MarathonStatus =
  | "planejada"
  | "em_andamento"
  | "concluida"
  | "pausada";

export interface LibraryItem {
  id: string;
  user_id: string;
  title: string;
  media_type: MediaType;
  creator: string | null;
  description: string | null;
  cover_url: string | null;
  status: LibraryStatus;
  added_at: string;
  started_at: string | null;
  completed_at: string | null;
  progress_current: number;
  progress_total: number | null;
  progress_label: string | null;
  rating: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface LibraryMarathon {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  status: MarathonStatus;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface LibraryMarathonItem {
  id: string;
  user_id: string;
  marathon_id: string;
  item_id: string;
  sort_order: number;
  created_at: string;
}

export interface LibraryItemInput {
  title: string;
  media_type: MediaType;
  creator?: string | null;
  description?: string | null;
  cover_url?: string | null;
  status?: LibraryStatus;
  added_at?: string;
  started_at?: string | null;
  completed_at?: string | null;
  progress_current?: number;
  progress_total?: number | null;
  progress_label?: string | null;
  rating?: number | null;
  notes?: string | null;
}

export interface LibraryMarathonInput {
  title: string;
  description?: string | null;
  status?: MarathonStatus;
  started_at?: string | null;
  completed_at?: string | null;
}

export interface MarathonItemInput {
  marathon_id: string;
  item_id: string;
  sort_order?: number;
}

export interface MarathonWithItems extends LibraryMarathon {
  items: LibraryItem[];
}
