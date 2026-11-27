
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./lib/supabase";
import LoginPage from "./features/auth/LoginPage";
import MainLayout from "./components/layout/MainLayout";
import Dashboard from "./features/dashboard/Dashboard";
import Agenda from "./features/agenda/Agenda";
import Tasks from "./features/tasks/Tasks";
import Routine from "./features/routine/Routine";
import Finance from "./features/finance/Finance";
import Faculty from "./features/faculty/Faculty";
import Library from "./features/library/Library";
import Trips from "./features/trips/Trips";

const pageTitles: Record<string, string> = {
  Dashboard: "Dashboard",
  Agenda: "Agenda",
  Tarefas: "Tarefas",
  Rotina: "Rotina",
  Finanças: "Finanças",
  Faculdade: "Faculdade",
  Atividades: "Atividades",
  Viagens: "Viagens",
  Biblioteca: "Biblioteca",
  Configurações: "Configurações",
};

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [activePage, setActivePage] = useState("Dashboard");

  useEffect(() => {
    let mounted = true;

    async function loadSession() {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error) {
        console.error("Erro ao recuperar sessão:", error);
      }

      setSession(data.session);
      setCheckingSession(false);
    }

    loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-sm text-muted">
          Carregando Mylle OS...
        </p>
      </div>
    );
  }

  if (!session) {
    return <LoginPage />;
  }

  return (
    <MainLayout
      title={pageTitles[activePage] ?? activePage}
      activePage={activePage}
      onNavigate={setActivePage}
    >


{activePage === "Dashboard" ? (
  <Dashboard />
) : activePage === "Agenda" ? (
  <Agenda />
) : activePage === "Tarefas" ? (
  <Tasks />
) : activePage === "Rotina" ? (
  <Routine />
) : activePage === "Finanças" ? (
  <Finance />
) : activePage === "Faculdade" ? (
  <Faculty />
) : activePage === "Biblioteca" ? (
  <Library />
) : activePage === "Viagens" ? (
  <Trips />
) : (
  <div className="rounded-2xl border border-white/10 bg-white/5 p-6">
    <h2 className="text-lg font-semibold text-white">
      {activePage}
    </h2>
    <p className="mt-2 text-sm text-slate-400">
      Este módulo está em construção.
    </p>
  </div>
)}


    </MainLayout>
  );
}
