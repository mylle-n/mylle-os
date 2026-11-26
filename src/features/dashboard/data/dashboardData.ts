
import type { PriorityTask } from "../components/PriorityTasks";
import type { FinanceData } from "../components/FinanceOverview";

export const summaryMetrics = {
  appointments: {
    value: 3,
    description: "Compromissos programados para hoje",
  },
  tasks: {
    value: 5,
    description: "Tarefas pendentes",
  },
  routine: {
    value: "65%",
    description: "Progresso planejado do dia",
  },
};

export const scheduleItems = [
  {
    id: 1,
    title: "Aula de exemplo",
    time: "08:00",
    duration: "2 horas",
    location: "Universidade",
    category: "faculdade",
  },
  {
    id: 2,
    title: "Estudo individual",
    time: "14:00",
    duration: "1 hora",
    location: "Casa",
    category: "pessoal",
  },
  {
    id: 3,
    title: "Atividade física",
    time: "17:00",
    duration: "1 hora",
    location: "Local de treino",
    category: "atividade",
  },
] as const;

export const priorityTasks: PriorityTask[] = [
  {
    id: 1,
    title: "Revisar conteúdo pendente",
    category: "Faculdade",
    completed: false,
    priority: "alta",
  },
  {
    id: 2,
    title: "Organizar tarefas da semana",
    category: "Pessoal",
    completed: false,
    priority: "media",
  },
  {
    id: 3,
    title: "Atualizar controle financeiro",
    category: "Finanças",
    completed: true,
    priority: "baixa",
  },
];

export const financeData: FinanceData = {
  balance: 1250,
  income: 1621,
  expenses: 371,
};
