
import { useMemo, useState } from "react";
import {
  Dices,
  Sparkles,
  X,
  RotateCw,
  BookOpen,
} from "lucide-react";

import type { LibraryItem, MediaType } from "../types";

interface MediaRouletteProps {
  items: LibraryItem[];
  mediaType: MediaType;
  mediaLabel: string;
  onSelect: (item: LibraryItem) => void;
}

const segmentColors = [
  "#7c3aed",
  "#4f46e5",
  "#6d28d9",
  "#4338ca",
  "#8b5cf6",
  "#5b21b6",
  "#6366f1",
  "#7e22ce",
];

export default function MediaRoulette({
  items,
  mediaType,
  mediaLabel,
  onSelect,
}: MediaRouletteProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [winner, setWinner] = useState<LibraryItem | null>(null);

  const eligibleItems = useMemo(
    () =>
      items.filter(
        (item) =>
          item.media_type === mediaType &&
          (item.status === "planejado" ||
            item.status === "em_andamento")
      ),
    [items, mediaType]
  );

  const wheelBackground = useMemo(() => {
    if (eligibleItems.length === 0) {
      return "#312e81";
    }

    const segmentAngle = 360 / eligibleItems.length;

    const segments = eligibleItems.map((_, index) => {
      const start = index * segmentAngle;
      const end = (index + 1) * segmentAngle;
      const color = segmentColors[index % segmentColors.length];

      return `${color} ${start}deg ${end}deg`;
    });

    return `conic-gradient(${segments.join(", ")})`;
  }, [eligibleItems]);

  const openRoulette = () => {
    setWinner(null);
    setRotation(0);
    setIsOpen(true);
  };

  const spin = () => {
    if (isSpinning || eligibleItems.length === 0) return;

    setIsSpinning(true);
    setWinner(null);

    const winnerIndex = Math.floor(
      Math.random() * eligibleItems.length
    );

    const selected = eligibleItems[winnerIndex];

    const segmentAngle = 360 / eligibleItems.length;
    const winnerMiddle = winnerIndex * segmentAngle + segmentAngle / 2;

    const finalOffset = (270 - winnerMiddle + 360) % 360;
    const finalRotation = 360 * 7 + finalOffset;

    setRotation(finalRotation);

    window.setTimeout(() => {
      setWinner(selected);
      setIsSpinning(false);
    }, 5200);
  };

  const closeRoulette = () => {
    if (isSpinning) return;

    setIsOpen(false);
    setWinner(null);
  };

  const chooseWinner = () => {
    if (!winner) return;

    onSelect(winner);
    setIsOpen(false);
    setWinner(null);
  };

  return (
    <>
      <button
        type="button"
        onClick={openRoulette}
        disabled={eligibleItems.length === 0}
        title={
          eligibleItems.length === 0
            ? "Adicione livros planejados ou em andamento para sortear"
            : "Sortear um título"
        }
        className="fixed bottom-6 right-6 z-30 flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-xl shadow-violet-950/40 transition hover:-translate-y-1 hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Dices size={19} />
        <span>Surpreenda-me</span>
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !isSpinning
            ) {
              closeRoulette();
            }
          }}
        >
          <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-violet-400/20 bg-[#151923] p-5 shadow-2xl sm:p-7">
            <button
              type="button"
              onClick={closeRoulette}
              disabled={isSpinning}
              className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white disabled:opacity-30"
              aria-label="Fechar roleta"
            >
              <X size={19} />
            </button>

            <div className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-300">
                <Sparkles size={24} />
              </div>

              <h2 className="mt-4 text-xl font-bold text-white">
                Roleta de {mediaLabel}
              </h2>

              <p className="mt-1 text-sm text-slate-400">
                Deixe o acaso escolher sua próxima aventura.
              </p>

              <p className="mt-3 text-xs text-violet-300">
                {eligibleItems.length}{" "}
                {eligibleItems.length === 1
                  ? "título elegível"
                  : "títulos elegíveis"}
              </p>
            </div>

            <div className="relative mx-auto mt-7 aspect-square w-full max-w-[290px]">
              <div className="absolute -top-2 left-1/2 z-20 -translate-x-1/2">
                <div className="h-0 w-0 border-x-[13px] border-t-[24px] border-x-transparent border-t-amber-300 drop-shadow-lg" />
              </div>

              <div
                className="absolute inset-0 rounded-full border-[7px] border-[#252b3b] shadow-[0_0_35px_rgba(139,92,246,0.2)] transition-transform"
                style={{
                  background: wheelBackground,
                  transform: `rotate(${rotation}deg)`,
                  transitionDuration: isSpinning ? "5.2s" : "0s",
                  transitionTimingFunction:
                    "cubic-bezier(0.12, 0.75, 0.08, 1)",
                }}
              >
                <div className="absolute inset-[35%] flex items-center justify-center rounded-full border-4 border-[#252b3b] bg-[#151923] shadow-lg">
                  <BookOpen size={29} className="text-violet-300" />
                </div>
              </div>
            </div>

            {eligibleItems.length === 0 ? (
              <div className="mt-6 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-center">
                <p className="text-sm text-amber-200">
                  Não há títulos disponíveis para sorteio.
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Adicione títulos ou altere o status para Planejado ou Em andamento.
                </p>
              </div>
            ) : winner ? (
              <div className="mt-6 rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.06] p-4 text-center">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  O destino escolheu...
                </p>

                <h3 className="mt-2 text-xl font-bold text-white">
                  {winner.title}
                </h3>

                {winner.creator && (
                  <p className="mt-1 text-sm text-slate-400">
                    {winner.creator}
                  </p>
                )}

                <button
                  type="button"
                  onClick={chooseWinner}
                  className="mt-4 w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500"
                >
                  Abrir este título
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={spin}
                disabled={isSpinning || eligibleItems.length === 0}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 font-semibold text-white transition hover:bg-violet-500 disabled:opacity-50"
              >
                <RotateCw
                  size={18}
                  className={isSpinning ? "animate-spin" : ""}
                />
                {isSpinning ? "Sorteando..." : "Girar roleta"}
              </button>
            )}

            <div className="mt-5 border-t border-white/[0.07] pt-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Participantes
              </p>

              <div className="max-h-28 space-y-1 overflow-y-auto">
                {eligibleItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-xs"
                  >
                    <span className="truncate text-slate-300">
                      {item.title}
                    </span>

                    <span className="shrink-0 text-slate-500">
                      {item.status === "em_andamento"
                        ? "Em andamento"
                        : "Planejado"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
