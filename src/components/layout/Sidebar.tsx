import {
  LayoutDashboard,
  CalendarDays,
  CheckSquare,
  Clock3,
  Wallet,
  GraduationCap,
  Activity,
  Plane,
  Library,
  Settings,
  Command,
  X,
} from "lucide-react";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  activePage: string;
  onNavigate: (page: string) => void;
}

const navigation = [
  {
    title: "PRINCIPAL",
    items: [
      { name: "Dashboard", icon: LayoutDashboard },
      { name: "Agenda", icon: CalendarDays },
      { name: "Tarefas", icon: CheckSquare },
      { name: "Rotina", icon: Clock3 },
    ],
  },
  {
    title: "GESTÃO",
    items: [
      { name: "Finanças", icon: Wallet },
      { name: "Faculdade", icon: GraduationCap },
    ],
  },
  {
    title: "PESSOAL",
    items: [
      { name: "Atividades", icon: Activity },
      { name: "Viagens", icon: Plane },
      { name: "Biblioteca", icon: Library },
    ],
  },
];

export default function Sidebar({
  isOpen,
  onClose,
  activePage,
  onNavigate,
}: SidebarProps) {
  return (
    <>
      {/* Overlay para dispositivos móveis */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`
          fixed inset-y-0 left-0 z-50
          flex w-[260px] flex-col
          border-r border-border bg-sidebar
          transition-transform duration-300 ease-in-out
          lg:translate-x-0
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        {/* Logo */}
        <div className="flex h-[76px] items-center justify-between border-b border-border px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Command size={22} />
            </div>

            <div>
              <h1 className="text-sm font-bold tracking-[0.15em] text-foreground">
                MYLLE OS
              </h1>
              <p className="text-[10px] tracking-wider text-muted">
                PERSONAL OPERATING SYSTEM
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-muted hover:bg-surface hover:text-foreground lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navegação */}
        <nav className="flex-1 overflow-y-auto px-4 py-6">
          {navigation.map((section) => (
            <div key={section.title} className="mb-7">
              <p className="mb-3 px-3 text-[10px] font-semibold tracking-[0.15em] text-muted/70">
                {section.title}
              </p>

              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activePage === item.name;

                  return (
                    <button
                      key={item.name}
                      onClick={() => {
                        onNavigate(item.name);
                        onClose();
                      }}
                      className={`
                        group flex w-full items-center gap-3
                        rounded-xl px-3 py-2.5
                        text-sm transition-all duration-200
                        ${
                          isActive
                            ? "bg-primary/10 text-primary"
                            : "text-muted hover:bg-surface hover:text-foreground"
                        }
                      `}
                    >
                      <Icon
                        size={18}
                        className={
                          isActive
                            ? "text-primary"
                            : "text-muted group-hover:text-foreground"
                        }
                      />

                      <span className="font-medium">{item.name}</span>

                      {isActive && (
                        <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Configurações */}
        <div className="border-t border-border p-4">
          <button
            onClick={() => {
              onNavigate("Configurações");
              onClose();
            }}
            className={`
              flex w-full items-center gap-3 rounded-xl px-3 py-3
              text-sm transition-colors
              ${
                activePage === "Configurações"
                  ? "bg-primary/10 text-primary"
                  : "text-muted hover:bg-surface hover:text-foreground"
              }
            `}
          >
            <Settings size={18} />
            <span>Configurações</span>
          </button>

          <div className="mt-4 flex items-center gap-3 rounded-xl bg-surface p-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/20 text-sm font-semibold text-primary">
              M
            </div>

            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">Mylle</p>
              <p className="text-xs text-muted">Personal workspace</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}