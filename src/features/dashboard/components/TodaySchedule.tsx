
import { Clock3, MapPin } from "lucide-react";

interface ScheduleItem {
  id: number;
  title: string;
  time: string;
  duration: string;
  location?: string;
  category: "faculdade" | "pessoal" | "atividade";
}

interface TodayScheduleProps {
  items: ScheduleItem[];
}

const categoryStyles = {
  faculdade: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  pessoal: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  atividade: "bg-green-500/10 text-green-400 border-green-500/20",
};

export default function TodaySchedule({ items }: TodayScheduleProps) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Agenda de hoje
          </h2>
          <p className="mt-1 text-xs text-muted">
            Seus próximos compromissos
          </p>
        </div>

        <Clock3 size={19} className="text-primary" />
      </div>

      {items.length === 0 ? (
        <div className="py-8 text-center">
          <p className="text-sm text-muted">
            Nenhum compromisso programado para hoje.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <article
              key={item.id}
              className="flex gap-4 border-l-2 border-primary/40 pl-4"
            >
              <div className="w-16 shrink-0">
                <p className="text-sm font-semibold text-foreground">
                  {item.time}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {item.duration}
                </p>
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-medium text-foreground">
                  {item.title}
                </h3>

                {item.location && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                    <MapPin size={12} />
                    {item.location}
                  </p>
                )}

                <span
                  className={`mt-2 inline-flex rounded-md border px-2 py-1 text-[10px] font-medium capitalize ${
                    categoryStyles[item.category]
                  }`}
                >
                  {item.category}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
