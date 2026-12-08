import { useMemo, useState } from "react";

import type { LibraryItem, MediaType } from "../types";
import { getBookSize } from "../utils/libraryConfig";

interface UseLibraryFiltersProps {
  items: LibraryItem[];
  activeSection: MediaType | "maratonas";
}

export function useLibraryFilters({
  items,
  activeSection,
}: UseLibraryFiltersProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("todos");
  const [selectedGenres, setSelectedGenres] = useState<string[]>([]);
  const [sizeFilter, setSizeFilter] = useState("todos");
  const [ratingFilter, setRatingFilter] = useState("todos");

  const availableGenres = useMemo(() => {
    const genres = items
      .filter((item) => item.media_type === activeSection)
      .flatMap((item) =>
        item.genres?.length
          ? item.genres
          : item.genre
            ? [item.genre]
            : []
      );

    return [...new Set(genres)].sort((a, b) =>
      a.localeCompare(b, "pt-BR")
    );
  }, [items, activeSection]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesSection = item.media_type === activeSection;

      const searchText = search.trim().toLowerCase();

      const matchesSearch =
        !searchText ||
        item.title.toLowerCase().includes(searchText) ||
        (item.creator ?? "").toLowerCase().includes(searchText);

      const matchesStatus =
        statusFilter === "todos" || item.status === statusFilter;

      const itemGenres = item.genres?.length
        ? item.genres
        : item.genre
          ? [item.genre]
          : [];

      const matchesGenres =
        selectedGenres.length === 0 ||
        selectedGenres.some((genre) => itemGenres.includes(genre));

      const bookSize = getBookSize(item.progress_total);

      const matchesSize =
        activeSection !== "livro" ||
        sizeFilter === "todos" ||
        bookSize?.value === sizeFilter;

      const matchesRating =
        activeSection !== "livro" ||
        ratingFilter === "todos"
          ? true
          : ratingFilter === "sem_avaliacao"
            ? item.rating === null
            : item.rating !== null &&
              item.rating >= Number(ratingFilter);

      return (
        matchesSection &&
        matchesSearch &&
        matchesStatus &&
        matchesGenres &&
        matchesSize &&
        matchesRating
      );
    });
  }, [
    items,
    activeSection,
    search,
    statusFilter,
    selectedGenres,
    sizeFilter,
    ratingFilter,
  ]);

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("todos");
    setSelectedGenres([]);
    setSizeFilter("todos");
    setRatingFilter("todos");
  };

  return {
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    selectedGenres,
    setSelectedGenres,
    sizeFilter,
    setSizeFilter,
    ratingFilter,
    setRatingFilter,
    availableGenres,
    filteredItems,
    resetFilters,
  };
}
