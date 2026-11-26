
import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Receipt,
  Wallet,
  CheckCircle2,
  Clock,
  AlertCircle,
  RefreshCw,
  X,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

type Card = {
  id: string;
  name: string;
  owner_name: string;
  credit_limit: number;
};

type Account = {
  id: string;
  name: string;
};

type Invoice = {
  id: string;
  credit_card_id: string;
  cycle_start: string;
  closing_date: string;
  due_date: string;
  status: string;
  credit_cards: {
    id: string;
    name: string;
    owner_name: string;
    credit_limit: number;
  } | null;
};

type Transaction = {
  id: string;
  invoice_id: string | null;
  credit_card_id: string | null;
  amount: number;
};

type Payment = {
  id: string;
  invoice_id: string;
  amount: number;
};

type InvoiceSummary = Invoice & {
  total: number;
  paid: number;
  remaining: number;
  calculatedStatus: "aberta" | "fechada" | "parcial" | "paga" | "atrasada";
};

function currency(value: number) {
  return Number(value).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function dateText(value: string) {
  if (!value) return "—";
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

function todayString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function monthLabel(date: Date) {
  return date.toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
}

function statusInfo(status: InvoiceSummary["calculatedStatus"]) {
  switch (status) {
    case "paga":
      return {
        label: "Paga",
        color: "text-success bg-success/10 border-success/20",
        icon: CheckCircle2,
      };
    case "parcial":
      return {
        label: "Pagamento parcial",
        color: "text-primary bg-primary/10 border-primary/20",
        icon: Receipt,
      };
    case "atrasada":
      return {
        label: "Atrasada",
        color: "text-danger bg-danger/10 border-danger/20",
        icon: AlertCircle,
      };
    case "fechada":
      return {
        label: "Fechada",
        color: "text-secondary bg-secondary/10 border-secondary/20",
        icon: Clock,
      };
    default:
      return {
        label: "Em aberto",
        color: "text-muted bg-background border-border",
        icon: Clock,
      };
  }
}

export default function CardInvoices() {
  const [cards, setCards] = useState<Card[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [calendarDate, setCalendarDate] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );

  const [selectedInvoice, setSelectedInvoice] =
    useState<InvoiceSummary | null>(null);

  const [paymentForm, setPaymentForm] = useState({
    account_id: "",
    amount: "",
    payment_date: todayString(),
    notes: "",
  });

  async function loadData() {
    setLoading(true);
    setError("");

    const [
      cardsResult,
      accountsResult,
      invoicesResult,
      transactionsResult,
      paymentsResult,
    ] = await Promise.all([
      supabase
        .from("credit_cards")
        .select("id, name, owner_name, credit_limit")
        .eq("is_active", true)
        .order("name"),

      supabase
        .from("financial_accounts")
        .select("id, name")
        .eq("is_active", true)
        .order("name"),

      supabase
        .from("credit_card_invoices")
        .select(`
          id,
          credit_card_id,
          cycle_start,
          closing_date,
          due_date,
          status,
          credit_cards(id, name, owner_name, credit_limit)
        `)
        .order("due_date", { ascending: true }),

      supabase
        .from("financial_transactions")
        .select("id, invoice_id, credit_card_id, amount")
        .not("credit_card_id", "is", null),

      supabase
        .from("credit_card_invoice_payments")
        .select("id, invoice_id, amount"),
    ]);

    const results = [
      cardsResult,
      accountsResult,
      invoicesResult,
      transactionsResult,
      paymentsResult,
    ];

    const firstError = results.find((result) => result.error)?.error;

    if (firstError) {
      setError(firstError.message);
    } else {
      setCards((cardsResult.data || []) as Card[]);
      setAccounts((accountsResult.data || []) as Account[]);
      setInvoices((invoicesResult.data || []) as unknown as Invoice[]);
      setTransactions((transactionsResult.data || []) as Transaction[]);
      setPayments((paymentsResult.data || []) as Payment[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  const invoiceSummaries = useMemo<InvoiceSummary[]>(() => {
    const today = todayString();

    return invoices.map((invoice) => {
      const invoiceTransactions = transactions.filter(
        (transaction) => transaction.invoice_id === invoice.id
      );

      const invoicePayments = payments.filter(
        (payment) => payment.invoice_id === invoice.id
      );

      const total = invoiceTransactions.reduce(
        (sum, transaction) => sum + Number(transaction.amount),
        0
      );

      const paid = invoicePayments.reduce(
        (sum, payment) => sum + Number(payment.amount),
        0
      );

      const remaining = Math.max(0, total - paid);

      let calculatedStatus: InvoiceSummary["calculatedStatus"] = "aberta";

      if (remaining <= 0 && total > 0) {
        calculatedStatus = "paga";
      } else if (paid > 0) {
        calculatedStatus = "parcial";
      } else if (invoice.due_date < today) {
        calculatedStatus = "atrasada";
      } else if (invoice.closing_date < today) {
        calculatedStatus = "fechada";
      }

      return {
        ...invoice,
        total,
        paid,
        remaining,
        calculatedStatus,
      };
    });
  }, [invoices, transactions, payments]);

  const cardSummaries = useMemo(() => {
    return cards.map((card) => {
      const cardInvoices = invoiceSummaries.filter(
        (invoice) => invoice.credit_card_id === card.id
      );

      const used = cardInvoices.reduce(
        (sum, invoice) => sum + invoice.remaining,
        0
      );

      const limit = Number(card.credit_limit);
      const available = Math.max(0, limit - used);

      return {
        ...card,
        used,
        available,
        usagePercentage:
          limit > 0 ? Math.min(100, (used / limit) * 100) : 0,
      };
    });
  }, [cards, invoiceSummaries]);

  const upcomingInvoices = useMemo(() => {
    return [...invoiceSummaries]
      .filter((invoice) => invoice.remaining > 0)
      .sort((a, b) => a.due_date.localeCompare(b.due_date))
      .slice(0, 8);
  }, [invoiceSummaries]);

  async function handlePayment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!selectedInvoice) return;

    setError("");
    setSuccess("");

    const amount = Number(paymentForm.amount.replace(",", "."));

    if (!paymentForm.account_id) {
      setError("Selecione a conta de onde sairá o pagamento.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Informe um valor de pagamento válido.");
      return;
    }

    if (amount > selectedInvoice.remaining + 0.001) {
      setError("O pagamento não pode ultrapassar o valor restante.");
      return;
    }

    setSaving(true);

    const { error: paymentError } = await supabase.rpc(
      "pay_credit_card_invoice",
      {
        p_invoice_id: selectedInvoice.id,
        p_account_id: paymentForm.account_id,
        p_amount: amount,
        p_payment_date: paymentForm.payment_date,
        p_notes: paymentForm.notes.trim() || null,
      }
    );

    if (paymentError) {
      setError(paymentError.message);
      setSaving(false);
      return;
    }

    setSuccess("Pagamento registrado com sucesso!");
    setSelectedInvoice(null);
    setPaymentForm({
      account_id: "",
      amount: "",
      payment_date: todayString(),
      notes: "",
    });

    await loadData();
    setSaving(false);
  }

  function openPayment(invoice: InvoiceSummary) {
    setSelectedInvoice(invoice);
    setPaymentForm({
      account_id: "",
      amount: invoice.remaining.toFixed(2),
      payment_date: todayString(),
      notes: "",
    });
    setError("");
    setSuccess("");
  }

  const calendarDays = useMemo(() => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    const firstDay = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const offset = (firstDay.getDay() + 6) % 7;

    return [
      ...Array(offset).fill(null),
      ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
    ];
  }, [calendarDate]);

  function invoicesForDay(day: number) {
    const date = [
      calendarDate.getFullYear(),
      String(calendarDate.getMonth() + 1).padStart(2, "0"),
      String(day).padStart(2, "0"),
    ].join("-");

    return invoiceSummaries.filter((invoice) => invoice.due_date === date);
  }

  function changeMonth(amount: number) {
    setCalendarDate(
      (current) =>
        new Date(current.getFullYear(), current.getMonth() + amount, 1)
    );
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold text-foreground">
            <Receipt size={21} className="text-primary" />
            Faturas e limites
          </h2>
          <p className="mt-1 text-sm text-muted">
            Acompanhe dívidas, limites disponíveis e vencimentos dos cartões.
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-muted transition hover:bg-surface disabled:opacity-50"
        >
          <RefreshCw size={15} />
          Atualizar
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {cardSummaries.map((card) => (
          <div
            key={card.id}
            className="rounded-2xl border border-border bg-surface p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm text-muted">{card.owner_name}</p>
                <h3 className="mt-1 font-semibold text-foreground">
                  {card.name}
                </h3>
              </div>
              <div className="rounded-xl bg-primary/10 p-3 text-primary">
                <CreditCard size={21} />
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-muted">Limite total</p>
                <p className="mt-1 font-semibold text-foreground">
                  {currency(Number(card.credit_limit))}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted">Limite disponível</p>
                <p className="mt-1 font-semibold text-success">
                  {currency(card.available)}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-xs text-muted">Valor comprometido</p>
                <p className="mt-1 font-semibold text-foreground">
                  {currency(card.used)}
                </p>
              </div>
            </div>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-background">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${card.usagePercentage}%` }}
              />
            </div>

            <p className="mt-2 text-right text-xs text-muted">
              {card.usagePercentage.toFixed(1)}% do limite utilizado
            </p>
          </div>
        ))}

        {!loading && cards.length === 0 && (
          <div className="rounded-xl border border-border bg-surface p-5 text-sm text-muted">
            Nenhum cartão ativo cadastrado.
          </div>
        )}
      </div>

      <div className="space-y-3">
        <div>
          <h3 className="font-semibold text-foreground">
            Próximos vencimentos
          </h3>
          <p className="mt-1 text-sm text-muted">
            Faturas que ainda possuem saldo a pagar.
          </p>
        </div>

        {upcomingInvoices.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface p-5 text-center text-sm text-muted">
            Nenhuma fatura com saldo pendente.
          </div>
        ) : (
          <div className="space-y-2">
            {upcomingInvoices.map((invoice) => {
              const info = statusInfo(invoice.calculatedStatus);
              const StatusIcon = info.icon;

              return (
                <div
                  key={invoice.id}
                  className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">
                      {invoice.credit_cards?.name || "Cartão"}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Vencimento: {dateText(invoice.due_date)}
                      {" · "}
                      Fechamento: {dateText(invoice.closing_date)}
                    </p>
                    <span
                      className={`mt-2 inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs ${info.color}`}
                    >
                      <StatusIcon size={12} />
                      {info.label}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <div className="text-right">
                      <p className="font-semibold text-foreground">
                        {currency(invoice.remaining)}
                      </p>
                      <p className="text-xs text-muted">
                        de {currency(invoice.total)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openPayment(invoice)}
                      className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white transition hover:opacity-90"
                    >
                      Pagar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 font-semibold text-foreground">
              <CalendarDays size={18} className="text-primary" />
              Calendário de vencimentos
            </h3>
            <p className="mt-1 text-sm text-muted">
              Consulte os dias em que suas faturas vencem.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => changeMonth(-1)}
              className="rounded-lg border border-border p-2 text-muted hover:bg-background"
              aria-label="Mês anterior"
            >
              <ChevronLeft size={17} />
            </button>
            <span className="min-w-32 text-center text-sm font-medium capitalize text-foreground">
              {monthLabel(calendarDate)}
            </span>
            <button
              type="button"
              onClick={() => changeMonth(1)}
              className="rounded-lg border border-border p-2 text-muted hover:bg-background"
              aria-label="Próximo mês"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center">
          {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((day) => (
            <div
              key={day}
              className="py-2 text-xs font-medium text-muted"
            >
              {day}
            </div>
          ))}

          {calendarDays.map((day, index) => {
            const dayInvoices = day ? invoicesForDay(day) : [];
            const hasPending = dayInvoices.some(
              (invoice) => invoice.remaining > 0
            );
            const hasPaid = dayInvoices.some(
              (invoice) => invoice.calculatedStatus === "paga"
            );

            return (
              <div
                key={`${day ?? "empty"}-${index}`}
                className={`min-h-16 rounded-lg border p-1 text-left ${
                  day
                    ? "border-border bg-background"
                    : "border-transparent"
                }`}
              >
                {day && (
                  <>
                    <span className="pl-1 text-xs text-muted">{day}</span>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {hasPending && (
                        <span
                          className="h-2 w-2 rounded-full bg-danger"
                          title="Fatura pendente"
                        />
                      )}
                      {hasPaid && (
                        <span
                          className="h-2 w-2 rounded-full bg-success"
                          title="Fatura paga"
                        />
                      )}
                    </div>
                    {dayInvoices.length > 0 && (
                      <p className="mt-1 truncate text-[10px] text-muted">
                        {dayInvoices.length} fatura(s)
                      </p>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-4 text-xs text-muted">
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-danger" />
            Pendente
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-success" />
            Paga
          </span>
        </div>
      </div>

      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-foreground">
                  Pagar fatura
                </h3>
                <p className="mt-1 text-sm text-muted">
                  {selectedInvoice.credit_cards?.name} · Vence em{" "}
                  {dateText(selectedInvoice.due_date)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                className="rounded-lg p-2 text-muted hover:bg-background"
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <div className="rounded-xl border border-border bg-background p-4">
              <p className="text-sm text-muted">Saldo restante</p>
              <p className="mt-1 text-2xl font-bold text-foreground">
                {currency(selectedInvoice.remaining)}
              </p>
            </div>

            <form onSubmit={handlePayment} className="space-y-3">
              <div>
                <label className="mb-1 block text-sm text-muted">
                  Conta de origem
                </label>
                <select
                  value={paymentForm.account_id}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      account_id: e.target.value,
                    })
                  }
                  required
                  className="w-full rounded-lg border border-border bg-background px-3 py-3 text-foreground outline-none focus:border-primary"
                >
                  <option value="">Selecione a conta</option>
                  {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm text-muted">
                  Valor pago (R$)
                </label>
                <input
                  type="number"
                  min="0.01"
                  max={selectedInvoice.remaining}
                  step="0.01"
                  value={paymentForm.amount}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      amount: e.target.value,
                    })
                  }
                  required
                  className="w-full rounded-lg border border-border bg-background px-3 py-3 text-foreground outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm text-muted">
                  Data do pagamento
                </label>
                <input
                  type="date"
                  value={paymentForm.payment_date}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      payment_date: e.target.value,
                    })
                  }
                  required
                  className="w-full rounded-lg border border-border bg-background px-3 py-3 text-foreground outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm text-muted">
                  Observações (opcional)
                </label>
                <input
                  type="text"
                  value={paymentForm.notes}
                  onChange={(e) =>
                    setPaymentForm({
                      ...paymentForm,
                      notes: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-border bg-background px-3 py-3 text-foreground outline-none focus:border-primary"
                />
              </div>

              {error && (
                <p className="rounded-lg bg-danger/10 p-3 text-sm text-danger">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={saving || accounts.length === 0}
                className="w-full rounded-lg bg-primary px-4 py-3 font-medium text-white transition hover:opacity-90 disabled:opacity-50"
              >
                {saving ? "Registrando pagamento..." : "Confirmar pagamento"}
              </button>

              {accounts.length === 0 && (
                <p className="text-center text-xs text-muted">
                  Cadastre uma conta ativa antes de pagar uma fatura.
                </p>
              )}
            </form>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-border bg-background p-4 text-sm text-muted">
        <div className="flex items-start gap-2">
          <Wallet size={17} className="mt-0.5 shrink-0 text-primary" />
          <p>
            O pagamento de uma fatura gera uma saída na conta selecionada e
            reduz a dívida do cartão. Ele não deve ser contabilizado novamente
            como uma despesa de consumo.
          </p>
        </div>
      </div>
    </section>
  );
}
