
import {
  CalendarDays,
  CheckSquare,
  Clock3,
} from "lucide-react";
import WelcomeSection from "./components/WelcomeSection";
import SummaryCard from "./components/SummaryCard";
import TodaySchedule from "./components/TodaySchedule";
import PriorityTasks from "./components/PriorityTasks";
import FinanceOverview from "./components/FinanceOverview";
import {
  summaryMetrics,
  scheduleItems,
  priorityTasks,
  financeData,
} from "./data/dashboardData";

export default function Dashboard() {
  return (
    <div className="space-y-8">
      <WelcomeSection />

        

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <SummaryCard
          title="Compromissos"
          value={summaryMetrics.appointments.value}
          description={summaryMetrics.appointments.description}
          icon={CalendarDays}
          iconColor="text-blue-400"
        />

        <SummaryCard
          title="Tarefas pendentes"
          value={summaryMetrics.tasks.value}
          description={summaryMetrics.tasks.description}
          icon={CheckSquare}
          iconColor="text-purple-400"
        />

        <SummaryCard
          title="Rotina diária"
          value={summaryMetrics.routine.value}
          description={summaryMetrics.routine.description}
          icon={Clock3}
          iconColor="text-green-400"
        />
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <TodaySchedule items={[...scheduleItems]} />

        <PriorityTasks tasks={priorityTasks} />
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <FinanceOverview data={financeData} />
      </section>
    </div>
  );
}
