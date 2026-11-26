
import type { LucideIcon } from "lucide-react";

interface SummaryCardProps {
  title: string;
  value: string | number;
  description: string;
  icon: LucideIcon;
  iconColor?: string;
}

export default function SummaryCard({
  title,
  value,
  description,
  icon: Icon,
  iconColor = "text-primary",
}: SummaryCardProps) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-primary/30">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-muted">{title}</p>

          <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground">
            {value}
          </h2>
        </div>

        <div className={`rounded-xl bg-background p-3 ${iconColor}`}>
          <Icon size={21} />
        </div>
      </div>

      <p className="mt-4 text-xs text-muted">{description}</p>
    </article>
  );
}
