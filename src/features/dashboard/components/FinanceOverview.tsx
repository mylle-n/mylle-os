
import { ArrowDownRight, ArrowUpRight, Wallet } from "lucide-react";

export interface FinanceData {
  balance: number;
  income: number;
  expenses: number;
}

interface FinanceOverviewProps {
  data: FinanceData;
}

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export default function FinanceOverview({
  data,
}: FinanceOverviewProps) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Visão financeira
          </h2>
          <p className="mt-1 text-xs text-muted">
            Resumo do seu dinheiro
          </p>
        </div>

        <Wallet size={19} className="text-primary" />
      </div>

      <div className="rounded-xl bg-background p-4">
        <p className="text-xs text-muted">Saldo atual</p>
        <h3 className="mt-2 text-2xl font-bold text-foreground">
          {currencyFormatter.format(data.balance)}
        </h3>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-background p-3">
          <div className="flex items-center gap-2 text-success">
            <ArrowUpRight size={17} />
            <span className="text-xs font-medium">Entradas</span>
          </div>

          <p className="mt-3 text-sm font-semibold text-foreground">
            {currencyFormatter.format(data.income)}
          </p>
        </div>

        <div className="rounded-xl bg-background p-3">
          <div className="flex items-center gap-2 text-danger">
            <ArrowDownRight size={17} />
            <span className="text-xs font-medium">Saídas</span>
          </div>

          <p className="mt-3 text-sm font-semibold text-foreground">
            {currencyFormatter.format(data.expenses)}
          </p>
        </div>
      </div>

      <p className="mt-4 text-xs text-muted">
        Valores demonstrativos. Os dados reais serão integrados ao módulo
        financeiro.
      </p>
    </section>
  );
}
