
import { CheckCircle2, Circle, Flag } from "lucide-react";

export interface PriorityTask {
  id: number;
  title: string;
  category: string;
  completed: boolean;
  priority: "alta" | "media" | "baixa";
}

interface PriorityTasksProps {
  tasks: PriorityTask[];
}

const priorityStyles = {
  alta: "text-red-400 bg-red-500/10",
  media: "text-yellow-400 bg-yellow-500/10",
  baixa: "text-blue-400 bg-blue-500/10",
};

export default function PriorityTasks({ tasks }: PriorityTasksProps) {
  const completedCount = tasks.filter((task) => task.completed).length;

  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Tarefas prioritárias
          </h2>
          <p className="mt-1 text-xs text-muted">
            O que merece sua atenção
          </p>
        </div>

        <Flag size={19} className="text-primary" />
      </div>

      <div className="mb-4 flex items-center justify-between">
        <span className="text-xs text-muted">
          Progresso das tarefas
        </span>
        <span className="text-xs font-medium text-foreground">
          {completedCount}/{tasks.length} concluídas
        </span>
      </div>

      <div className="mb-5 h-2 overflow-hidden rounded-full bg-background">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{
            width:
              tasks.length === 0
                ? "0%"
                : `${(completedCount / tasks.length) * 100}%`,
          }}
        />
      </div>

      {tasks.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">
          Nenhuma tarefa cadastrada.
        </p>
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => (
            <article
              key={task.id}
              className="flex items-center gap-3 rounded-xl bg-background/60 p-3"
            >
              {task.completed ? (
                <CheckCircle2
                  size={19}
                  className="shrink-0 text-success"
                />
              ) : (
                <Circle
                  size={19}
                  className="shrink-0 text-muted"
                />
              )}

              <div className="min-w-0 flex-1">
                <p
                  className={`truncate text-sm font-medium ${
                    task.completed
                      ? "text-muted line-through"
                      : "text-foreground"
                  }`}
                >
                  {task.title}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {task.category}
                </p>
              </div>

              <span
                className={`shrink-0 rounded-md px-2 py-1 text-[10px] font-semibold uppercase ${
                  priorityStyles[task.priority]
                }`}
              >
                {task.priority}
              </span>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
