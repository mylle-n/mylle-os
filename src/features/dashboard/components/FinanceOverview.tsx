
import {
  ArrowDownRight,
  ArrowUpRight,
  Wallet,
  CreditCard,
  Landmark,
  CalendarDays,
  HandCoins,
  Receipt,
} from "lucide-react";

import type {
  FinanceSummary,
} from "../../finance/hooks/useFinanceSummary";

interface FinanceOverviewProps {
  data: FinanceSummary;
  loading: boolean;
  error: string;
}

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

function formatDate(value: string) {
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

function nextMonthLabel() {
  const date = new Date();
  date.setDate(1);
  date.setMonth(date.getMonth() + 1);

  return date.toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
}

export default function FinanceOverview({
  data,
  loading,
  error,
}: FinanceOverviewProps) {
  const commitments = [
    ...data.nextMonthInvoices.map((invoice) => ({
      id: `invoice-${invoice.id}`,
      title: invoice.cardName,
      description: "Fatura de cartão",
      date: invoice.dueDate,
      amount: invoice.remaining,
      type: "invoice" as const,
    })),

    ...data.nextMonthLoanInstallments.map((installment) => ({
      id: `loan-${installment.id}`,
      title: installment.loanName,
      description: `Parcela ${installment.installmentNumber}${
        installment.creditor
          ? ` · ${installment.creditor}`
          : ""
      }`,
      date: installment.dueDate,
      amount: installment.amount,
      type: "loan" as const,
    })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Visão financeira
          </h2>
          <p className="mt-1 text-xs text-muted">
            Sua disponibilidade e seus próximos compromissos
          </p>
        </div>

        <Wallet size={19} className="text-primary" />
      </div>

      {loading ? (
        <div className="space-y-3">
          <div className="h-24 animate-pulse rounded-xl bg-background" />
          <div className="h-20 animate-pulse rounded-xl bg-background" />
          <div className="h-32 animate-pulse rounded-xl bg-background" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
          Não foi possível carregar os dados financeiros: {error}
        </div>
      ) : (
        <>
          {/* PODER DE COMPRA */}
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
            <div className="flex items-center gap-2 text-muted">
              <Landmark size={17} className="text-primary" />
              <span className="text-xs font-medium">
                Poder de compra atual
              </span>
            </div>

            <h3 className="mt-2 text-2xl font-bold text-foreground">
              {currencyFormatter.format(data.purchasingPower)}
            </h3>

            <p className="mt-1 text-xs text-muted">
              Dinheiro disponível + crédito disponível
            </p>
          </div>

          {/* DINHEIRO E CRÉDITO */}
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-background p-3">
              <div className="flex items-center gap-2 text-success">
                <Wallet size={16} />
                <span className="text-xs font-medium">
                  Dinheiro disponível
                </span>
              </div>

              <p className="mt-3 text-base font-semibold text-foreground">
                {currencyFormatter.format(data.cashBalance)}
              </p>
            </div>

            <div className="rounded-xl bg-background p-3">
              <div className="flex items-center gap-2 text-primary">
                <CreditCard size={16} />
                <span className="text-xs font-medium">
                  Crédito disponível
                </span>
              </div>

              <p className="mt-3 text-base font-semibold text-foreground">
                {currencyFormatter.format(data.totalAvailableCredit)}
              </p>
            </div>
          </div>

          {/* MOVIMENTAÇÃO DO MÊS */}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-background p-3">
              <div className="flex items-center gap-2 text-success">
                <ArrowUpRight size={16} />
                <span className="text-xs font-medium">Entradas no mês</span>
              </div>

              <p className="mt-3 text-sm font-semibold text-foreground">
                {currencyFormatter.format(data.monthIncome)}
              </p>
            </div>

            <div className="rounded-xl bg-background p-3">
              <div className="flex items-center gap-2 text-danger">
                <ArrowDownRight size={16} />
                <span className="text-xs font-medium">Despesas no mês</span>
              </div>

              <p className="mt-3 text-sm font-semibold text-foreground">
                {currencyFormatter.format(data.monthExpenses)}
              </p>
            </div>
          </div>

          {/* COMPROMISSOS DO PRÓXIMO MÊS */}
          <div className="mt-6 border-t border-border pt-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <CalendarDays size={17} className="text-primary" />
                  Próximo mês
                </h3>

                <p className="mt-1 text-xs capitalize text-muted">
                  {nextMonthLabel()}
                </p>
              </div>

              <div className="text-right">
                <p className="text-[11px] text-muted">
                  Total previsto
                </p>
                <p className="text-lg font-bold text-danger">
                  {currencyFormatter.format(data.nextMonthTotal)}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-background p-3">
                <div className="flex items-center gap-2 text-muted">
                  <Receipt size={15} />
                  <span className="text-xs">Faturas</span>
                </div>

                <p className="mt-2 text-sm font-semibold text-foreground">
                  {currencyFormatter.format(
                    data.nextMonthInvoices.reduce(
                      (total, invoice) => total + invoice.remaining,
                      0
                    )
                  )}
                </p>
              </div>

              <div className="rounded-lg bg-background p-3">
                <div className="flex items-center gap-2 text-muted">
                  <HandCoins size={15} />
                  <span className="text-xs">Empréstimos</span>
                </div>

                <p className="mt-2 text-sm font-semibold text-foreground">
                  {currencyFormatter.format(
                    data.nextMonthLoanInstallments.reduce(
                      (total, installment) => total + installment.amount,
                      0
                    )
                  )}
                </p>
              </div>
            </div>

            {/* LISTA DE VENCIMENTOS */}
            <div className="mt-4 space-y-2">
              {commitments.length === 0 ? (
                <div className="rounded-lg border border-border bg-background p-4 text-center">
                  <p className="text-sm text-muted">
                    Nenhum pagamento pendente cadastrado para o próximo mês.
                  </p>
                </div>
              ) : (
                commitments.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-lg bg-background p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {item.title}
                      </p>

                      <p className="mt-0.5 text-xs text-muted">
                        {item.description} · Vence em{" "}
                        {formatDate(item.date)}
                      </p>
                    </div>

                    <p className="shrink-0 text-sm font-semibold text-foreground">
                      {currencyFormatter.format(item.amount)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
