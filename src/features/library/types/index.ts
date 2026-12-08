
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

export type BookSize =
  | "pequeno"
  | "medio"
  | "grande"
  | "grandao";

export interface LibraryItem {
  id: string;
  user_id: string;
  title: string;
  media_type: MediaType;
  creator: string | null;
  description: string | null;
  cover_url: string | null;
  genre: string | null;
  genres: string[];
  status: LibraryStatus;
  added_at: string;
  started_at: string | null;
  completed_at: string | null;
  progress_current: number;
  progress_total: number | null;
  progress_label: string | null;
  rating: number | null;
  notes: string | null;
  release_year: number | null;
  duration_minutes: number | null;
  franchise_name: string | null;
  franchise_position: number | null;
  franchise_total: number | null;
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

export interface LibraryReadingLog {
  id: string;
  user_id: string;
  item_id: string;
  reading_date: string;
  pages_read: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// =====================================================
// SÉRIES
// =====================================================

export interface LibrarySeriesSeason {
  id: string;
  user_id: string;
  item_id: string;
  season_number: number;
  title: string | null;
  episode_count: number;
  created_at: string;
  updated_at: string;
}

export interface LibrarySeriesEpisode {
  id: string;
  user_id: string;
  season_id: string;
  episode_number: number;
  title: string | null;
  duration_minutes: number | null;
  created_at: string;
  updated_at: string;
}

export interface LibrarySeriesWatchLog {
  id: string;
  user_id: string;
  episode_id: string;
  watched_date: string;
  duration_minutes: number | null;
  notes: string | null;
  created_at: string;
}

export interface LibrarySeriesSeasonInput {
  item_id: string;
  season_number: number;
  title?: string | null;
  episode_count: number;
}

export interface LibrarySeriesEpisodeInput {
  season_id: string;
  episode_number: number;
  title?: string | null;
  duration_minutes?: number | null;
}

export interface LibrarySeriesWatchLogInput {
  episode_id: string;
  watched_date: string;
  duration_minutes?: number | null;
  notes?: string | null;
}

export interface LibrarySeriesSeasonProgress {
  season: LibrarySeriesSeason;
  totalEpisodes: number;
  watchedEpisodes: number;
  progressPercentage: number;
}

export interface LibrarySeriesProgress {
  itemId: string;
  totalSeasons: number;
  totalEpisodes: number;
  watchedEpisodes: number;
  totalViews: number;
  progressPercentage: number;
  totalMinutesWatched: number;
  seasons: LibrarySeriesSeasonProgress[];
}

export interface LibrarySeriesMonthlyStats {
  year: number;
  month: number;
  daysInMonth: number;
  totalViews: number;
  uniqueEpisodesWatched: number;
  totalMinutesWatched: number;
  watchingDays: number;
  completedSeries: number;
}

// =====================================================
// INPUTS E ESTATÍSTICAS EXISTENTES
// =====================================================

export interface LibraryItemInput {
  title: string;
  media_type: MediaType;
  creator?: string | null;
  description?: string | null;
  cover_url?: string | null;
  genre?: string | null;
  genres?: string[];
  status?: LibraryStatus;
  added_at?: string;
  started_at?: string | null;
  completed_at?: string | null;
  progress_current?: number;
  progress_total?: number | null;
  progress_label?: string | null;
  rating?: number | null;
  notes?: string | null;
  release_year?: number | null;
  duration_minutes?: number | null;
  franchise_name?: string | null;
  franchise_position?: number | null;
  franchise_total?: number | null;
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

export interface LibraryReadingLogInput {
  item_id: string;
  reading_date: string;
  pages_read: number;
  notes?: string | null;
}

export interface LibraryGenreStats {
  genre: string;
  pages: number;
}

export interface LibraryMonthlyStats {
  year: number;
  month: number;
  daysInMonth: number;
  totalPages: number;
  readingDays: number;
  averagePagesPerDay: number;
  averagePagesPerReadingDay: number;
  completedBooks: number;
  genreBreakdown: LibraryGenreStats[];
}

export interface MarathonWithItems extends LibraryMarathon {
  items: LibraryItem[];
}
