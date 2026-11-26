
import { useState } from "react";
import {
  Menu,
  Search,
  Bell,
  LogOut,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

interface HeaderProps {
  title: string;
  onMenuClick: () => void;
}

export default function Header({
  title,
  onMenuClick,
}: HeaderProps) {
  const [loggingOut, setLoggingOut] = useState(false);

  const today = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  }).format(new Date());

  async function handleLogout() {
    setLoggingOut(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Erro ao sair:", error);
      setLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          onClick={onMenuClick}
          className="rounded-lg p-2 text-muted transition-colors hover:bg-surface hover:text-foreground lg:hidden"
          aria-label="Abrir menu"
        >
          <Menu size={21} />
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold text-foreground">
            {title}
          </h1>

          <p className="hidden text-xs capitalize text-muted sm:block">
            {today}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-4">
        <button
          className="hidden rounded-xl border border-border bg-surface p-2.5 text-muted transition-colors hover:text-foreground md:block"
          aria-label="Pesquisar"
        >
          <Search size={18} />
        </button>

        <button
          className="relative rounded-xl border border-border bg-surface p-2.5 text-muted transition-colors hover:text-foreground"
          aria-label="Notificações"
        >
          <Bell size={18} />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary" />
        </button>

        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 text-sm font-bold text-primary">
          M
        </div>

        <button
          onClick={handleLogout}
          disabled={loggingOut}
          title="Sair da conta"
          aria-label="Sair da conta"
          className="rounded-xl border border-border bg-surface p-2.5 text-muted transition-colors hover:border-red-500/30 hover:text-red-400 disabled:opacity-50"
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
