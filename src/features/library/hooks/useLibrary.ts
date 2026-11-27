
import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

import type {
  LibraryItem,
  LibraryItemInput,
  LibraryMarathon,
  LibraryMarathonInput,
  LibraryMarathonItem,
  MarathonItemInput,
  MediaType,
} from "../types";

export function useLibrary() {
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [marathons, setMarathons] = useState<LibraryMarathon[]>([]);
  const [marathonItems, setMarathonItems] = useState<
    LibraryMarathonItem[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLibrary = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [
        itemsResult,
        marathonsResult,
        marathonItemsResult,
      ] = await Promise.all([
        supabase
          .from("library_items")
          .select("*")
          .order("created_at", { ascending: false }),

        supabase
          .from("library_marathons")
          .select("*")
          .order("created_at", { ascending: false }),

        supabase
          .from("library_marathon_items")
          .select("*")
          .order("sort_order", { ascending: true }),
      ]);

      if (itemsResult.error) throw itemsResult.error;
      if (marathonsResult.error) throw marathonsResult.error;
      if (marathonItemsResult.error) {
        throw marathonItemsResult.error;
      }

      setItems((itemsResult.data ?? []) as LibraryItem[]);
      setMarathons(
        (marathonsResult.data ?? []) as LibraryMarathon[]
      );
      setMarathonItems(
        (marathonItemsResult.data ?? []) as LibraryMarathonItem[]
      );
    } catch (err) {
      console.error("Erro ao carregar Biblioteca:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar a Biblioteca."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLibrary();
  }, [loadLibrary]);

  // =====================================================
  // CONTEÚDOS
  // =====================================================

  const createItem = async (input: LibraryItemInput) => {
    const { data, error } = await supabase
      .from("library_items")
      .insert(input)
      .select()
      .single();

    if (error) throw error;

    await loadLibrary();
    return data as LibraryItem;
  };

  const updateItem = async (
    id: string,
    input: Partial<LibraryItemInput>
  ) => {
    const { data, error } = await supabase
      .from("library_items")
      .update({
        ...input,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    await loadLibrary();
    return data as LibraryItem;
  };

  const deleteItem = async (id: string) => {
    const { error } = await supabase
      .from("library_items")
      .delete()
      .eq("id", id);

    if (error) throw error;

    await loadLibrary();
  };

  const changeItemStatus = async (
    item: LibraryItem,
    status: LibraryItem["status"]
  ) => {
    const today = new Date().toISOString().slice(0, 10);

    const updates: Partial<LibraryItemInput> = { status };

    if (status === "em_andamento" && !item.started_at) {
      updates.started_at = today;
    }

    if (status === "concluido") {
      if (!item.started_at) {
        updates.started_at = today;
      }

      updates.completed_at = today;
    }

    if (
      status === "planejado" ||
      status === "pausado" ||
      status === "abandonado"
    ) {
      updates.completed_at = null;
    }

    await updateItem(item.id, updates);
  };

  // =====================================================
  // MARATONAS
  // =====================================================

  const createMarathon = async (
    input: LibraryMarathonInput
  ) => {
    const { data, error } = await supabase
      .from("library_marathons")
      .insert(input)
      .select()
      .single();

    if (error) throw error;

    await loadLibrary();
    return data as LibraryMarathon;
  };

  const updateMarathon = async (
    id: string,
    input: Partial<LibraryMarathonInput>
  ) => {
    const { data, error } = await supabase
      .from("library_marathons")
      .update({
        ...input,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    await loadLibrary();
    return data as LibraryMarathon;
  };

  const deleteMarathon = async (id: string) => {
    const { error } = await supabase
      .from("library_marathons")
      .delete()
      .eq("id", id);

    if (error) throw error;

    await loadLibrary();
  };

  const changeMarathonStatus = async (
    marathon: LibraryMarathon,
    status: LibraryMarathon["status"]
  ) => {
    const today = new Date().toISOString().slice(0, 10);

    const updates: Partial<LibraryMarathonInput> = { status };

    if (status === "em_andamento" && !marathon.started_at) {
      updates.started_at = today;
    }

    if (status === "concluida") {
      if (!marathon.started_at) {
        updates.started_at = today;
      }

      updates.completed_at = today;
    }

    if (
      status === "planejada" ||
      status === "pausada"
    ) {
      updates.completed_at = null;
    }

    await updateMarathon(marathon.id, updates);
  };

  // =====================================================
  // RELAÇÃO ENTRE CONTEÚDOS E MARATONAS
  // =====================================================

  const addItemToMarathon = async (
    input: MarathonItemInput
  ) => {
    const { data, error } = await supabase
      .from("library_marathon_items")
      .insert(input)
      .select()
      .single();

    if (error) throw error;

    await loadLibrary();
    return data as LibraryMarathonItem;
  };

  const removeItemFromMarathon = async (
    marathonId: string,
    itemId: string
  ) => {
    const { error } = await supabase
      .from("library_marathon_items")
      .delete()
      .eq("marathon_id", marathonId)
      .eq("item_id", itemId);

    if (error) throw error;

    await loadLibrary();
  };

  const reorderMarathonItems = async (
    marathonId: string,
    orderedItemIds: string[]
  ) => {
    const updates = orderedItemIds.map((itemId, index) =>
      supabase
        .from("library_marathon_items")
        .update({ sort_order: index })
        .eq("marathon_id", marathonId)
        .eq("item_id", itemId)
    );

    const results = await Promise.all(updates);
    const failed = results.find((result) => result.error);

    if (failed?.error) throw failed.error;

    await loadLibrary();
  };

  // =====================================================
  // ESTATÍSTICAS E UTILITÁRIOS
  // =====================================================

  const getItemsByType = (type: MediaType) =>
    items.filter((item) => item.media_type === type);

  const getMarathonItems = (marathonId: string) => {
    const relations = marathonItems
      .filter((relation) => relation.marathon_id === marathonId)
      .sort((a, b) => a.sort_order - b.sort_order);

    return relations
      .map((relation) =>
        items.find((item) => item.id === relation.item_id)
      )
      .filter((item): item is LibraryItem => Boolean(item));
  };

  const getElapsedDays = (
    startedAt: string | null,
    completedAt: string | null
  ): number | null => {
    if (!startedAt) return null;

    const endDate = completedAt
      ? new Date(`${completedAt}T00:00:00Z`)
      : new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z");

    const startDate = new Date(`${startedAt}T00:00:00Z`);

    return Math.max(
      0,
      Math.floor(
        (endDate.getTime() - startDate.getTime()) /
          (1000 * 60 * 60 * 24)
      )
    );
  };

  const statistics = {
    total: items.length,
    planned: items.filter((item) => item.status === "planejado").length,
    inProgress: items.filter(
      (item) => item.status === "em_andamento"
    ).length,
    completed: items.filter(
      (item) => item.status === "concluido"
    ).length,
    paused: items.filter((item) => item.status === "pausado").length,
    abandoned: items.filter(
      (item) => item.status === "abandonado"
    ).length,
    marathons: marathons.length,
  };

  return {
    items,
    marathons,
    marathonItems,
    loading,
    error,
    statistics,

    loadLibrary,

    createItem,
    updateItem,
    deleteItem,
    changeItemStatus,

    createMarathon,
    updateMarathon,
    deleteMarathon,
    changeMarathonStatus,

    addItemToMarathon,
    removeItemFromMarathon,
    reorderMarathonItems,

    getItemsByType,
    getMarathonItems,
    getElapsedDays,
  };
}
