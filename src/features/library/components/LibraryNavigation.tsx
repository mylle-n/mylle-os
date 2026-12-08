import { mediaSections } from "../utils/libraryConfig";
import type {
  LibraryItem,
  LibraryMarathon,
  MediaType,
} from "../types";

interface LibraryNavigationProps {
  activeSection: MediaType | "maratonas";
  items: LibraryItem[];
  marathons: LibraryMarathon[];
  onSectionChange: (section: MediaType | "maratonas") => void;
}

export default function LibraryNavigation({
  activeSection,
  items,
  marathons,
  onSectionChange,
}: LibraryNavigationProps) {
  return (
    <div className="flex gap-2 overflow-x-auto border-b border-white/[0.08] pb-3">
      {mediaSections.map((section) => {
        const Icon = section.icon;
        const active = activeSection === section.id;

        const count =
          section.id === "maratonas"
            ? marathons.length
            : items.filter(
                (item) => item.media_type === section.id
              ).length;

        return (
          <button
            key={section.id}
            onClick={() => onSectionChange(section.id)}
            className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm transition ${
              active
                ? "bg-violet-600/20 text-violet-200 ring-1 ring-violet-500/30"
                : "text-slate-400 hover:bg-white/5 hover:text-white"
            }`}
          >
            <Icon size={16} />
            {section.label}

            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                active
                  ? "bg-violet-500/20 text-violet-200"
                  : "bg-white/5 text-slate-500"
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
