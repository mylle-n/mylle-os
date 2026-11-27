
import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

import type {
  Trip,
  TripInput,
  TripItinerary,
  TripItineraryInput,
  TripReservation,
  TripReservationInput,
  TripExpense,
  TripExpenseInput,
  TripChecklistItem,
  TripChecklistInput,
  TripStatus,
  TripDetails,
} from "../types";

export function useTrips() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [itinerary, setItinerary] = useState<TripItinerary[]>([]);
  const [reservations, setReservations] = useState<TripReservation[]>([]);
  const [expenses, setExpenses] = useState<TripExpense[]>([]);
  const [checklist, setChecklist] = useState<TripChecklistItem[]>([]);
  const [agendaItineraryIds, setAgendaItineraryIds] = useState<string[]>([]);
  const [agendaReservationIds, setAgendaReservationIds] = useState<string[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ==========================================
  // CARREGAMENTO DOS DADOS
  // ==========================================


  const loadTrips = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [
        tripsResult,
        itineraryResult,
        reservationsResult,
        expensesResult,
        checklistResult,
        agendaLinksResult,
      ] = await Promise.all([
        supabase.from("trips").select("*").order("departure_date", {
          ascending: true,
          nullsFirst: false,
        }),
        supabase
          .from("trip_itinerary")
          .select("*")
          .order("day_date", { ascending: true })
          .order("sort_order", { ascending: true }),
        supabase
          .from("trip_reservations")
          .select("*")
          .order("start_at", { ascending: true, nullsFirst: false }),
        supabase
          .from("trip_expenses")
          .select("*")
          .order("expense_date", { ascending: false }),
        supabase
          .from("trip_checklist")
          .select("*")
          .order("created_at", { ascending: true }),
        supabase
          .from("agenda_events")
          .select("id, trip_itinerary_id, trip_reservation_id")
          .or(
            "trip_itinerary_id.not.is.null,trip_reservation_id.not.is.null"
          ),
      ]);

      const results = [
        tripsResult,
        itineraryResult,
        reservationsResult,
        expensesResult,
        checklistResult,
        agendaLinksResult,
      ];

      const failedResult = results.find((result) => result.error);

      if (failedResult?.error) {
        throw failedResult.error;
      }

      setTrips((tripsResult.data ?? []) as Trip[]);
      setItinerary((itineraryResult.data ?? []) as TripItinerary[]);
      setReservations(
        (reservationsResult.data ?? []) as TripReservation[]
      );
      setExpenses((expensesResult.data ?? []) as TripExpense[]);
      setChecklist(
        (checklistResult.data ?? []) as TripChecklistItem[]
      );

      setAgendaItineraryIds(
        (agendaLinksResult.data ?? [])
          .map((item) => item.trip_itinerary_id)
          .filter((id): id is string => Boolean(id))
      );

      setAgendaReservationIds(
        (agendaLinksResult.data ?? [])
          .map((item) => item.trip_reservation_id)
          .filter((id): id is string => Boolean(id))
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Não foi possível carregar os dados das viagens.";

      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
  loadTrips().catch(() => {
    // O erro já é armazenado no estado do hook.
  });
}, [loadTrips]);



  // ==========================================
  // INTEGRAÇÃO COM A AGENDA
  // ==========================================

  const getTripDescription = (tripId: string): string => {
    const trip = trips.find((item) => item.id === tripId);

    return trip
      ? `Viagem: ${trip.title} — ${trip.destination}`
      : "Compromisso vinculado a uma viagem.";
  };

  const buildItineraryAgendaPayload = (item: TripItinerary) => {
    const startTime = item.start_time?.slice(0, 5) || "09:00";

    const startAt = new Date(
      `${item.day_date}T${startTime}:00`
    ).toISOString();

    const endTime = item.end_time?.slice(0, 5) || "10:00";

    let endAt = new Date(
      `${item.day_date}T${endTime}:00`
    ).toISOString();

    if (new Date(endAt).getTime() <= new Date(startAt).getTime()) {
      endAt = new Date(
        new Date(startAt).getTime() + 60 * 60 * 1000
      ).toISOString();
    }

    return {
      title: item.title,
      description: [
        item.description,
        getTripDescription(item.trip_id),
        item.notes,
      ]
        .filter(Boolean)
        .join("\n\n"),
      category: "viagem",
      location: item.location || item.address || null,
      start_at: startAt,
      end_at: endAt,
      all_day: !item.start_time && !item.end_time,
      trip_itinerary_id: item.id,
      trip_reservation_id: null,
    };
  };

  const buildReservationAgendaPayload = (
    item: TripReservation
  ) => {
    if (!item.start_at) {
      throw new Error(
        "Esta reserva precisa ter uma data de início para entrar na Agenda."
      );
    }

    const startAt = new Date(item.start_at).toISOString();

    let endAt = item.end_at
      ? new Date(item.end_at).toISOString()
      : new Date(
          new Date(startAt).getTime() + 60 * 60 * 1000
        ).toISOString();

    if (new Date(endAt).getTime() <= new Date(startAt).getTime()) {
      endAt = new Date(
        new Date(startAt).getTime() + 60 * 60 * 1000
      ).toISOString();
    }

    return {
      title: item.title,
      description: [
        item.notes,
        item.confirmation_code
          ? `Código de confirmação: ${item.confirmation_code}`
          : null,
        getTripDescription(item.trip_id),
      ]
        .filter(Boolean)
        .join("\n\n"),
      category: "viagem",
      location: item.location || item.address || null,
      start_at: startAt,
      end_at: endAt,
      all_day: false,
      trip_itinerary_id: null,
      trip_reservation_id: item.id,
    };
  };

  const updateLinkedItineraryAgenda = async (
    item: TripItinerary
  ): Promise<void> => {
    const { data: linkedEvent, error: searchError } = await supabase
      .from("agenda_events")
      .select("id")
      .eq("trip_itinerary_id", item.id)
      .maybeSingle();

    if (searchError) throw searchError;

    if (!linkedEvent) return;

    const { error } = await supabase
      .from("agenda_events")
      .update({
        ...buildItineraryAgendaPayload(item),
        updated_at: new Date().toISOString(),
      })
      .eq("id", linkedEvent.id);

    if (error) throw error;
  };

  const updateLinkedReservationAgenda = async (
    item: TripReservation
  ): Promise<void> => {
    const { data: linkedEvent, error: searchError } = await supabase
      .from("agenda_events")
      .select("id")
      .eq("trip_reservation_id", item.id)
      .maybeSingle();

    if (searchError) throw searchError;

    if (!linkedEvent) return;

    const { error } = await supabase
      .from("agenda_events")
      .update({
        ...buildReservationAgendaPayload(item),
        updated_at: new Date().toISOString(),
      })
      .eq("id", linkedEvent.id);

    if (error) throw error;
  };

  const addItineraryToAgenda = async (
    itineraryId: string
  ): Promise<void> => {
    const { data, error: itemError } = await supabase
      .from("trip_itinerary")
      .select("*")
      .eq("id", itineraryId)
      .single();

    if (itemError) throw itemError;

    const item = data as TripItinerary;

    const { data: existingEvent, error: searchError } = await supabase
      .from("agenda_events")
      .select("id")
      .eq("trip_itinerary_id", itineraryId)
      .maybeSingle();

    if (searchError) throw searchError;

    const payload = buildItineraryAgendaPayload(item);

    if (existingEvent) {
      const { error } = await supabase
        .from("agenda_events")
        .update({
          ...payload,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingEvent.id);

      if (error) throw error;
    } else {
      const { error } = await supabase
        .from("agenda_events")
        .insert(payload);

      if (error) throw error;
    }

    await loadTrips();
  };

  const removeItineraryFromAgenda = async (
    itineraryId: string
  ): Promise<void> => {
    const { error } = await supabase
      .from("agenda_events")
      .delete()
      .eq("trip_itinerary_id", itineraryId);

    if (error) throw error;

    await loadTrips();
  };

  const addReservationToAgenda = async (
    reservationId: string
  ): Promise<void> => {
    const { data, error: itemError } = await supabase
      .from("trip_reservations")
      .select("*")
      .eq("id", reservationId)
      .single();

    if (itemError) throw itemError;

    const item = data as TripReservation;

    const { data: existingEvent, error: searchError } = await supabase
      .from("agenda_events")
      .select("id")
      .eq("trip_reservation_id", reservationId)
      .maybeSingle();

    if (searchError) throw searchError;

    const payload = buildReservationAgendaPayload(item);

    if (existingEvent) {
      const { error } = await supabase
        .from("agenda_events")
        .update({
          ...payload,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingEvent.id);

      if (error) throw error;
    } else {
      const { error } = await supabase
        .from("agenda_events")
        .insert(payload);

      if (error) throw error;
    }

    await loadTrips();
  };

  const removeReservationFromAgenda = async (
    reservationId: string
  ): Promise<void> => {
    const { error } = await supabase
      .from("agenda_events")
      .delete()
      .eq("trip_reservation_id", reservationId);

    if (error) throw error;

    await loadTrips();
  };

  const isItineraryInAgenda = (id: string): boolean => {
    return agendaItineraryIds.includes(id);
  };

  const isReservationInAgenda = (id: string): boolean => {
    return agendaReservationIds.includes(id);
  };



  // ==========================================
  // VIAGENS — CRUD
  // ==========================================

  const createTrip = async (input: TripInput): Promise<Trip> => {
    const { data, error } = await supabase
      .from("trips")
      .insert(input)
      .select()
      .single();

    if (error) throw error;

    await loadTrips();

    return data as Trip;
  };

  const updateTrip = async (
    id: string,
    input: Partial<TripInput>
  ): Promise<void> => {
    const { error } = await supabase
      .from("trips")
      .update({
        ...input,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) throw error;

    await loadTrips();
  };

  const deleteTrip = async (id: string): Promise<void> => {
    const { error } = await supabase
      .from("trips")
      .delete()
      .eq("id", id);

    if (error) throw error;

    await loadTrips();
  };


  const changeTripStatus = async (
    tripOrId: Trip | string,
    status: TripStatus
  ): Promise<void> => {
    const trip =
      typeof tripOrId === "string"
        ? trips.find((item) => item.id === tripOrId)
        : tripOrId;

    if (!trip) {
      throw new Error("Viagem não encontrada.");
    }

    const today = new Date().toISOString().slice(0, 10);

    const updates: Partial<TripInput> = { status };

    if (status === "em_andamento" && !trip.departure_date) {
      updates.departure_date = today;
    }

    await updateTrip(trip.id, updates);
  };


  // ==========================================
  // ROTEIRO — CRUD
  // ==========================================

  const createItineraryItem = async (
    input: TripItineraryInput
  ): Promise<TripItinerary> => {
    const { data, error } = await supabase
      .from("trip_itinerary")
      .insert(input)
      .select()
      .single();

    if (error) throw error;

    await loadTrips();

    return data as TripItinerary;
  };


  const updateItineraryItem = async (
    id: string,
    input: Partial<TripItineraryInput>
  ): Promise<void> => {
    const { error } = await supabase
      .from("trip_itinerary")
      .update({
        ...input,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) throw error;

    const { data, error: fetchError } = await supabase
      .from("trip_itinerary")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchError) throw fetchError;

    await updateLinkedItineraryAgenda(data as TripItinerary);

    await loadTrips();
  };


  const deleteItineraryItem = async (id: string): Promise<void> => {
    const { error } = await supabase
      .from("trip_itinerary")
      .delete()
      .eq("id", id);

    if (error) throw error;

    await loadTrips();
  };

  // ==========================================
  // RESERVAS — CRUD
  // ==========================================

  const createReservation = async (
    input: TripReservationInput
  ): Promise<TripReservation> => {
    const { data, error } = await supabase
      .from("trip_reservations")
      .insert(input)
      .select()
      .single();

    if (error) throw error;

    await loadTrips();

    return data as TripReservation;
  };


  const updateReservation = async (
    id: string,
    input: Partial<TripReservationInput>
  ): Promise<void> => {
    const { error } = await supabase
      .from("trip_reservations")
      .update({
        ...input,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) throw error;

    const { data, error: fetchError } = await supabase
      .from("trip_reservations")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchError) throw fetchError;

    await updateLinkedReservationAgenda(data as TripReservation);

    await loadTrips();
  };


  const deleteReservation = async (id: string): Promise<void> => {
    const { error } = await supabase
      .from("trip_reservations")
      .delete()
      .eq("id", id);

    if (error) throw error;

    await loadTrips();
  };

  // ==========================================
  // DESPESAS — CRUD
  // ==========================================

  const createExpense = async (
    input: TripExpenseInput
  ): Promise<TripExpense> => {
    const { data, error } = await supabase
      .from("trip_expenses")
      .insert(input)
      .select()
      .single();

    if (error) throw error;

    await loadTrips();

    return data as TripExpense;
  };

  const updateExpense = async (
    id: string,
    input: Partial<TripExpenseInput>
  ): Promise<void> => {
    const { error } = await supabase
      .from("trip_expenses")
      .update({
        ...input,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) throw error;

    await loadTrips();
  };

  const deleteExpense = async (id: string): Promise<void> => {
    const { error } = await supabase
      .from("trip_expenses")
      .delete()
      .eq("id", id);

    if (error) throw error;

    await loadTrips();
  };

  // ==========================================
  // CHECKLIST — CRUD
  // ==========================================

  const createChecklistItem = async (
    input: TripChecklistInput
  ): Promise<TripChecklistItem> => {
    const { data, error } = await supabase
      .from("trip_checklist")
      .insert(input)
      .select()
      .single();

    if (error) throw error;

    await loadTrips();

    return data as TripChecklistItem;
  };

  const updateChecklistItem = async (
    id: string,
    input: Partial<TripChecklistInput>
  ): Promise<void> => {
    const { error } = await supabase
      .from("trip_checklist")
      .update({
        ...input,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) throw error;

    await loadTrips();
  };

  const deleteChecklistItem = async (id: string): Promise<void> => {
    const { error } = await supabase
      .from("trip_checklist")
      .delete()
      .eq("id", id);

    if (error) throw error;

    await loadTrips();
  };

  // ==========================================
  // CONSULTAS E RESUMOS
  // ==========================================

  const getTripDetails = (tripId: string): TripDetails | null => {
    const trip = trips.find((item) => item.id === tripId);

    if (!trip) return null;

    return {
      ...trip,
      itinerary: itinerary.filter((item) => item.trip_id === tripId),
      reservations: reservations.filter(
        (item) => item.trip_id === tripId
      ),
      expenses: expenses.filter((item) => item.trip_id === tripId),
      checklist: checklist.filter((item) => item.trip_id === tripId),
    };
  };

  const getTripExpensesTotal = (tripId: string): number => {
    return expenses
      .filter((expense) => expense.trip_id === tripId)
      .reduce((total, expense) => total + Number(expense.amount), 0);
  };

  const getTripChecklistProgress = (tripId: string) => {
    const tripItems = checklist.filter(
      (item) => item.trip_id === tripId
    );

    const completed = tripItems.filter(
      (item) => item.is_completed
    ).length;

    return {
      total: tripItems.length,
      completed,
      percentage:
        tripItems.length > 0
          ? Math.round((completed / tripItems.length) * 100)
          : 0,
    };
  };

  const getTripDays = (trip: Trip): number | null => {
    if (!trip.departure_date || !trip.return_date) return null;

    const start = new Date(`${trip.departure_date}T00:00:00`);
    const end = new Date(`${trip.return_date}T00:00:00`);

    const difference = end.getTime() - start.getTime();

    return Math.floor(difference / (1000 * 60 * 60 * 24)) + 1;
  };

  // ==========================================
  // RETORNO DO HOOK
  // ==========================================

  return {
    trips,
    itinerary,
    reservations,
    expenses,
    checklist,

    loading,
    error,
    reload: loadTrips,

    createTrip,
    updateTrip,
    deleteTrip,
    changeTripStatus,

    createItineraryItem,
    updateItineraryItem,
    deleteItineraryItem,

    addItineraryToAgenda,
    removeItineraryFromAgenda,
    isItineraryInAgenda,

    createReservation,
    updateReservation,
    deleteReservation,

    addReservationToAgenda,
    removeReservationFromAgenda,
    isReservationInAgenda,

    createExpense,
    updateExpense,
    deleteExpense,

    createChecklistItem,
    updateChecklistItem,
    deleteChecklistItem,

    getTripDetails,
    getTripExpensesTotal,
    getTripChecklistProgress,
    getTripDays,
  };
}
