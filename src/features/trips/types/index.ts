
export type TripStatus =
  | "planejada"
  | "confirmada"
  | "em_andamento"
  | "concluida"
  | "cancelada";

export type ItineraryCategory =
  | "passeio"
  | "alimentacao"
  | "transporte"
  | "compras"
  | "evento"
  | "descanso"
  | "outro";

export type ReservationType =
  | "transporte"
  | "hospedagem"
  | "alimentacao"
  | "atividade"
  | "documento"
  | "outro";

export type ExpenseCategory =
  | "transporte"
  | "hospedagem"
  | "alimentacao"
  | "passeios"
  | "compras"
  | "saude"
  | "outro";

export type ChecklistCategory =
  | "documentos"
  | "bagagem"
  | "eletronicos"
  | "saude"
  | "preparativos"
  | "outro";

// ==========================================
// VIAGEM
// ==========================================

export interface Trip {
  id: string;
  user_id: string;
  title: string;
  destination: string;
  country: string | null;
  description: string | null;
  cover_url: string | null;
  status: TripStatus;
  departure_date: string | null;
  return_date: string | null;
  estimated_budget: number | null;
  currency: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface TripInput {
  title: string;
  destination: string;
  country?: string | null;
  description?: string | null;
  cover_url?: string | null;
  status?: TripStatus;
  departure_date?: string | null;
  return_date?: string | null;
  estimated_budget?: number | null;
  currency?: string;
  notes?: string | null;
}

// ==========================================
// ROTEIRO
// ==========================================

export interface TripItinerary {
  id: string;
  user_id: string;
  trip_id: string;
  title: string;
  description: string | null;
  category: ItineraryCategory;
  day_date: string;
  start_time: string | null;
  end_time: string | null;
  location: string | null;
  address: string | null;
  notes: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface TripItineraryInput {
  trip_id: string;
  title: string;
  description?: string | null;
  category?: ItineraryCategory;
  day_date: string;
  start_time?: string | null;
  end_time?: string | null;
  location?: string | null;
  address?: string | null;
  notes?: string | null;
  sort_order?: number;
}

// ==========================================
// RESERVAS
// ==========================================

export interface TripReservation {
  id: string;
  user_id: string;
  trip_id: string;
  title: string;
  reservation_type: ReservationType;
  provider: string | null;
  confirmation_code: string | null;
  start_at: string | null;
  end_at: string | null;
  location: string | null;
  address: string | null;
  website: string | null;
  cost: number | null;
  currency: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface TripReservationInput {
  trip_id: string;
  title: string;
  reservation_type?: ReservationType;
  provider?: string | null;
  confirmation_code?: string | null;
  start_at?: string | null;
  end_at?: string | null;
  location?: string | null;
  address?: string | null;
  website?: string | null;
  cost?: number | null;
  currency?: string;
  notes?: string | null;
}

// ==========================================
// DESPESAS
// ==========================================

export interface TripExpense {
  id: string;
  user_id: string;
  trip_id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  currency: string;
  expense_date: string;
  payment_method: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface TripExpenseInput {
  trip_id: string;
  title: string;
  category?: ExpenseCategory;
  amount: number;
  currency?: string;
  expense_date?: string;
  payment_method?: string | null;
  notes?: string | null;
}

// ==========================================
// CHECKLIST
// ==========================================

export interface TripChecklistItem {
  id: string;
  user_id: string;
  trip_id: string;
  title: string;
  category: ChecklistCategory;
  is_completed: boolean;
  due_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface TripChecklistInput {
  trip_id: string;
  title: string;
  category?: ChecklistCategory;
  is_completed?: boolean;
  due_date?: string | null;
  notes?: string | null;
}

// ==========================================
// RESUMO COMPLETO DE UMA VIAGEM
// ==========================================

export interface TripDetails extends Trip {
  itinerary: TripItinerary[];
  reservations: TripReservation[];
  expenses: TripExpense[];
  checklist: TripChecklistItem[];
}
