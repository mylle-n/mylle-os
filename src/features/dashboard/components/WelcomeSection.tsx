
export default function WelcomeSection() {
  const now = new Date();
  const hour = now.getHours();

  const greeting =
    hour < 12
      ? "Bom dia"
      : hour < 18
        ? "Boa tarde"
        : "Boa noite";

  const formattedDate = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(now);

  const capitalizedDate =
    formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1);

  return (
    <section className="flex flex-col gap-2">
      <p className="text-sm font-medium tracking-wide text-primary">
        PERSONAL WORKSPACE
      </p>

      <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        {greeting}, Mylle.
      </h1>

      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
        <p className="text-sm text-muted">
          {capitalizedDate}
        </p>

        <span className="hidden text-muted/50 sm:block">•</span>

        <p className="text-sm text-muted">
          Vamos organizar seu dia?
        </p>
      </div>
    </section>
  );
}
