
import { useEffect, useMemo, useState } from "react";
import {
  HandCoins,
  Plus,
  RefreshCw,
  CheckCircle2,
  Clock,
  AlertCircle,
  X,
  Wallet,
} from "lucide-react";
import { supabase } from "../../lib/supabase";

type Loan = {
  id: string;
  name: string;
  creditor: string | null;
  total_amount: number;
  installment_count: number;
  first_due_date: string;
  notes: string | null;
};

type Installment = {
  id: string;
  loan_id: string;
  installment_number: number;
  amount: number;
  due_date: string;
  status: string;
  paid_at: string | null;
};

type Account = {
  id: string;
  name: string;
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
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

export default function Loans() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [installments, setInstallments] = useState<Installment[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [selectedInstallment, setSelectedInstallment] =
    useState<Installment | null>(null);

  const [form, setForm] = useState({
    name: "",
    creditor: "",
    total_amount: "",
    installment_count: "1",
    first_due_date: todayString(),
    notes: "",
  });

  const [paymentForm, setPaymentForm] = useState({
    account_id: "",
    payment_date: todayString(),
    notes: "",
  });

  async function loadData() {
    setLoading(true);
    setError("");

    const [loansResult, installmentsResult, accountsResult] =
      await Promise.all([
        supabase
          .from("loans")
          .select(
            "id, name, creditor, total_amount, installment_count, first_due_date, notes"
          )
          .order("first_due_date", { ascending: true }),

        supabase
          .from("loan_installments")
          .select(
            "id, loan_id, installment_number, amount, due_date, status, paid_at"
          )
          .order("due_date", { ascending: true }),

        supabase
          .from("financial_accounts")
          .select("id, name")
          .eq("is_active", true)
          .order("name"),
      ]);

    const firstError = [
      loansResult,
      installmentsResult,
      accountsResult,
    ].find((result) => result.error)?.error;

    if (firstError) {
      setError(firstError.message);
    } else {
      setLoans((loansResult.data || []) as Loan[]);
      setInstallments(
        (installmentsResult.data || []) as Installment[]
      );
      setAccounts((accountsResult.data || []) as Account[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleCreateLoan(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const amount = Number(form.total_amount.replace(",", "."));
    const count = Number(form.installment_count);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Informe um valor total válido.");
      return;
    }

    if (!Number.isInteger(count) || count < 1 || count > 120) {
      setError("Escolha entre 1 e 120 parcelas.");
      return;
    }

    setSaving(true);

    const { data, error: createError } = await supabase.rpc(
      "create_loan_with_installments",
      {
        p_name: form.name.trim(),
        p_creditor: form.creditor.trim() || null,
        p_total_amount: amount,
        p_installment_count: count,
        p_first_due_date: form.first_due_date,
        p_notes: form.notes.trim() || null,
      }
    );

    if (createError) {
      setError(createError.message);
      setSaving(false);
      return;
    }

    setSuccess(
      `Empréstimo cadastrado com ${data?.installments_created ?? count} parcela(s).`
    );

    setForm({
      name: "",
      creditor: "",
      total_amount: "",
      installment_count: "1",
      first_due_date: todayString(),
      notes: "",
    });

    setShowForm(false);
    await loadData();
    setSaving(false);
  }

  async function handlePayInstallment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!selectedInstallment) return;

    setError("");
    setSuccess("");

    if (!paymentForm.account_id) {
      setError("Selecione a conta de origem.");
      return;
    }

    setSaving(true);

    const { error: paymentError } = await supabase.rpc(
      "pay_loan_installment",
      {
        p_installment_id: selectedInstallment.id,
        p_account_id: paymentForm.account_id,
        p_payment_date: paymentForm.payment_date,
        p_notes: paymentForm.notes.trim() || null,
      }
    );

    if (paymentError) {
      setError(paymentError.message);
      setSaving(false);
      return;
    }

    setSuccess("Parcela paga com sucesso!");
    setSelectedInstallment(null);
    setPaymentForm({
      account_id: "",
      payment_date: todayString(),
      notes: "",
    });

    await loadData();
    setSaving(false);
  }

  const summaries = useMemo(() => {
    return loans.map((loan) => {
      const loanInstallments = installments.filter(
        (item) => item.loan_id === loan.id
      );

      const paid = loanInstallments
        .filter((item) => item.status === "paga")
        .reduce((sum, item) => sum + Number(item.amount), 0);

      const remaining = loanInstallments
        .filter((item) => item.status !== "paga")
        .reduce((sum, item) => sum + Number(item.amount), 0);

      const paidCount = loanInstallments.filter(
        (item) => item.status === "paga"
      ).length;

      return {
        ...loan,
        paid,
        remaining,
        paidCount,
        loanInstallments,
      };
    });
  }, [loans, installments]);

  const upcoming = useMemo(() => {
    return installments
      .filter((item) => item.status !== "paga")
      .sort((a, b) => a.due_date.localeCompare(b.due_date))
      .slice(0, 8);
  }, [installments]);

  function openPayment(installment: Installment) {
    setSelectedInstallment(installment);
    setPaymentForm({
      account_id: "",
      payment_date: todayString(),
      notes: "",
    });
    setError("");
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold text-foreground">
            <HandCoins size={21} className="text-primary" />
            Empréstimos e parcelas
          </h2>
          <p className="mt-1 text-sm text-muted">
            Controle valores emprestados, credores e pagamentos pendentes.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="rounded-lg border border-border p-2 text-muted hover:bg-surface disabled:opacity-50"
            aria-label="Atualizar"
          >
            <RefreshCw size={17} />
          </button>

          <button
            type="button"
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:opacity-90"
          >
            <Plus size={16} />
            Novo empréstimo
          </button>
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
          {error}
        </p>
      )}

      {success && (
        <p className="rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success">
          {success}
        </p>
      )}

      {showForm && (
        <form
          onSubmit={handleCreateLoan}
          className="space-y-4 rounded-2xl border border-border bg-surface p-5"
        >
          <h3 className="font-semibold text-foreground">
            Cadastrar empréstimo
          </h3>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-1 block text-sm text-muted">
                Nome ou descrição
              </label>
              <input
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
                placeholder="Ex.: Empréstimo para notebook"
                required
                className="w-full rounded-lg border border-border bg-background px-3 py-3 text-foreground outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm text-muted">
                Credor
              </label>
              <input
                value={form.creditor}
                onChange={(e) =>
                  setForm({ ...form, creditor: e.target.value })
                }
                placeholder="Pessoa ou instituição"
                className="w-full rounded-lg border border-border bg-background px-3 py-3 text-foreground outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm text-muted">
                Valor total (R$)
              </label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={form.total_amount}
                onChange={(e) =>
                  setForm({ ...form, total_amount: e.target.value })
                }
                placeholder="0,00"
                required
                className="w-full rounded-lg border border-border bg-background px-3 py-3 text-foreground outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm text-muted">
                Quantidade de parcelas
              </label>
              <input
                type="number"
                min="1"
                max="120"
                step="1"
                value={form.installment_count}
                onChange={(e) =>
                  setForm({
                    ...form,
                    installment_count: e.target.value,
                  })
                }
                required
                className="w-full rounded-lg border border-border bg-background px-3 py-3 text-foreground outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm text-muted">
                Vencimento da primeira parcela
              </label>
              <input
                type="date"
                value={form.first_due_date}
                onChange={(e) =>
                  setForm({ ...form, first_due_date: e.target.value })
                }
                required
                className="w-full rounded-lg border border-border bg-background px-3 py-3 text-foreground outline-none focus:border-primary"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-sm text-muted">
                Observações
              </label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) =>
                  setForm({ ...form, notes: e.target.value })
                }
                className="w-full resize-none rounded-lg border border-border bg-background px-3 py-3 text-foreground outline-none focus:border-primary"
              />
            </div>
          </div>

          {form.total_amount && Number(form.total_amount) > 0 && (
            <div className="rounded-lg border border-border bg-background p-3">
              <p className="text-sm text-muted">Prévia</p>
              <p className="mt-1 font-semibold text-foreground">
                {currency(Number(form.total_amount))} em{" "}
                {form.installment_count} parcela(s)
              </p>
              <p className="text-sm text-muted">
                Aproximadamente{" "}
                {currency(
                  Number(form.total_amount) /
                    Math.max(1, Number(form.installment_count))
                )}{" "}
                por parcela. Os centavos serão ajustados automaticamente.
              </p>
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-border px-4 py-2 text-sm text-muted hover:bg-background"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              {saving ? "Salvando..." : "Cadastrar empréstimo"}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted">Empréstimos cadastrados</p>
          <p className="mt-2 text-xl font-bold text-foreground">
            {summaries.length}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted">Total já pago</p>
          <p className="mt-2 text-xl font-bold text-success">
            {currency(
              summaries.reduce((sum, loan) => sum + loan.paid, 0)
            )}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-muted">Total pendente</p>
          <p className="mt-2 text-xl font-bold text-foreground">
            {currency(
              summaries.reduce((sum, loan) => sum + loan.remaining, 0)
            )}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="font-semibold text-foreground">
          Parcelas próximas do vencimento
        </h3>

        {upcoming.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface p-5 text-sm text-muted">
            Nenhuma parcela pendente.
          </div>
        ) : (
          <div className="space-y-2">
            {upcoming.map((installment) => {
              const loan = loans.find(
                (item) => item.id === installment.loan_id
              );

              const overdue = installment.due_date < todayString();

              return (
                <div
                  key={installment.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4"
                >
                  <div>
                    <p className="font-medium text-foreground">
                      {loan?.name || "Empréstimo"}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Parcela {installment.installment_number} · Vence em{" "}
                      {dateText(installment.due_date)}
                    </p>
                    <span
                      className={`mt-2 inline-flex items-center gap-1 text-xs ${
                        overdue ? "text-danger" : "text-muted"
                      }`}
                    >
                      {overdue ? (
                        <AlertCircle size={13} />
                      ) : (
                        <Clock size={13} />
                      )}
                      {overdue ? "Vencida" : "Pendente"}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <p className="font-semibold text-foreground">
                      {currency(Number(installment.amount))}
                    </p>
                    <button
                      type="button"
                      onClick={() => openPayment(installment)}
                      className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:opacity-90"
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

      <div className="space-y-3">
        <h3 className="font-semibold text-foreground">
          Empréstimos cadastrados
        </h3>

        {loading ? (
          <p className="py-5 text-center text-sm text-muted">
            Carregando empréstimos...
          </p>
        ) : summaries.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface p-6 text-center">
            <HandCoins size={28} className="mx-auto text-muted" />
            <p className="mt-2 font-medium text-foreground">
              Nenhum empréstimo cadastrado
            </p>
            <p className="mt-1 text-sm text-muted">
              Use o botão acima para cadastrar o primeiro.
            </p>
          </div>
        ) : (
          summaries.map((loan) => (
            <div
              key={loan.id}
              className="space-y-3 rounded-xl border border-border bg-surface p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h4 className="font-semibold text-foreground">
                    {loan.name}
                  </h4>
                  <p className="mt-1 text-sm text-muted">
                    Credor: {loan.creditor || "Não informado"}
                  </p>
                </div>
                <span className="rounded-full border border-border bg-background px-2 py-1 text-xs text-muted">
                  {loan.paidCount}/{loan.installment_count} pagas
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-muted">Valor total</p>
                  <p className="mt-1 font-medium text-foreground">
                    {currency(Number(loan.total_amount))}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted">Saldo pendente</p>
                  <p className="mt-1 font-medium text-foreground">
                    {currency(loan.remaining)}
                  </p>
                </div>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-background">
                <div
                  className="h-full rounded-full bg-success"
                  style={{
                    width: `${
                      loan.total_amount > 0
                        ? Math.min(
                            100,
                            (loan.paid / Number(loan.total_amount)) * 100
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>

              <div className="space-y-2 border-t border-border pt-3">
                {loan.loanInstallments.map((installment) => (
                  <div
                    key={installment.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-sm"
                  >
                    <div>
                      <span className="text-foreground">
                        Parcela {installment.installment_number}
                      </span>
                      <span className="ml-2 text-xs text-muted">
                        {dateText(installment.due_date)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-foreground">
                        {currency(Number(installment.amount))}
                      </span>
                      {installment.status === "paga" ? (
                        <span className="flex items-center gap-1 text-xs text-success">
                          <CheckCircle2 size={13} />
                          Paga
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-xs text-muted">
                          <Clock size={13} />
                          Pendente
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {selectedInstallment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-foreground">
                  Confirmar pagamento
                </h3>
                <p className="mt-1 text-sm text-muted">
                  Parcela {selectedInstallment.installment_number} ·{" "}
                  {currency(Number(selectedInstallment.amount))}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInstallment(null)}
                className="rounded-lg p-2 text-muted hover:bg-background"
                aria-label="Fechar"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handlePayInstallment} className="space-y-3">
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
                  <option value="">Selecione uma conta</option>
                  {accounts.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name}
                    </option>
                  ))}
                </select>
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
                  Observações
                </label>
                <input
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
                className="w-full rounded-lg bg-primary px-4 py-3 font-medium text-white hover:opacity-90 disabled:opacity-50"
              >
                {saving ? "Registrando..." : "Confirmar pagamento"}
              </button>

              {accounts.length === 0 && (
                <p className="text-center text-xs text-muted">
                  Cadastre uma conta ativa antes de registrar pagamentos.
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
            Ao pagar uma parcela, o valor sai da conta escolhida e a parcela
            passa para o status de paga. O pagamento não deve ser somado
            novamente às despesas de consumo.
          </p>
        </div>
      </div>
    </section>
  );
}
