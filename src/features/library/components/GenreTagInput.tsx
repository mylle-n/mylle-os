
import { useState } from "react";
import { Plus, X, Tags } from "lucide-react";

interface GenreTagInputProps {
  value: string[];
  onChange: (genres: string[]) => void;
}

const SUGGESTED_GENRES = [
  "Fantasia",
  "Fantasia sombria",
  "Ficção científica",
  "Distopia",
  "Romance",
  "Romance contemporâneo",
  "Suspense",
  "Thriller",
  "Mistério",
  "Terror",
  "Horror psicológico",
  "Drama",
  "Aventura",
  "Ação",
  "Histórico",
  "Biografia",
  "Autobiografia",
  "Filosofia",
  "Psicologia",
  "Desenvolvimento pessoal",
  "Clássico",
  "Poesia",
  "Conto",
  "Crônica",
  "Young adult",
  "Literatura nacional",
  "Literatura estrangeira",
];

export default function GenreTagInput({
  value,
  onChange,
}: GenreTagInputProps) {
  const [customGenre, setCustomGenre] = useState("");

  const addGenre = (genre: string) => {
    const normalized = genre.trim();

    if (
      !normalized ||
      value.some(
        (item) => item.toLowerCase() === normalized.toLowerCase()
      )
    ) {
      return;
    }

    onChange([...value, normalized]);
    setCustomGenre("");
  };

  const removeGenre = (genre: string) => {
    onChange(value.filter((item) => item !== genre));
  };

  const availableGenres = SUGGESTED_GENRES.filter(
    (genre) =>
      !value.some(
        (selected) => selected.toLowerCase() === genre.toLowerCase()
      )
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {value.length > 0 ? (
          value.map((genre) => (
            <span
              key={genre}
              className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-200"
            >
              {genre}
              <button
                type="button"
                onClick={() => removeGenre(genre)}
                className="rounded-full text-violet-300 transition hover:text-white"
                aria-label={`Remover ${genre}`}
              >
                <X size={13} />
              </button>
            </span>
          ))
        ) : (
          <p className="text-xs text-slate-500">
            Nenhuma etiqueta selecionada.
          </p>
        )}
      </div>

      <div className="flex gap-2">
        <input
          value={customGenre}
          onChange={(event) => setCustomGenre(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addGenre(customGenre);
            }
          }}
          className="form-input min-w-0 flex-1"
          placeholder="Criar etiqueta personalizada..."
        />

        <button
          type="button"
          onClick={() => addGenre(customGenre)}
          disabled={!customGenre.trim()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3 text-sm font-medium text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus size={15} />
          Adicionar
        </button>
      </div>

      {availableGenres.length > 0 && (
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-500">
            <Tags size={13} />
            Sugestões
          </p>

          <div className="flex flex-wrap gap-1.5">
            {availableGenres.map((genre) => (
              <button
                key={genre}
                type="button"
                onClick={() => addGenre(genre)}
                className="rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-xs text-slate-400 transition hover:border-violet-500/30 hover:bg-violet-500/10 hover:text-violet-200"
              >
                + {genre}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
