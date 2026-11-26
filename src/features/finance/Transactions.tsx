
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { supabase } from "../../lib/supabase";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Trash2,
  RefreshCw,
} from "lucide-react";

type Account = {
  id: string;
  name: string;
  is_active: boolean;
};

type Transaction = {
  id: string;
  description: string;
  amount: number;
  transaction_type: "entrada" | "saida";
  category: string;
  transaction_date: string;
  notes: string | null;
  account_id: string | null;
  transfer_group_id: string | null;
};

const CATEGORIES = [
  { value: "alimentacao", label: "Alimentação" },
  { value: "transporte", label: "Transporte" },
  { value: "moradia", label: "Moradia" },
  { value: "educacao", label: "Educação" },
  { value: "saude", label: "Saúde" },
  { value: "lazer", label: "Lazer" },
  { value: "assinaturas", label: "Assinaturas" },
  { value: "compras", label: "Compras" },
  { value: "salario", label: "Salário" },
  { value: "pensao", label: "Pensão" },
  { value: "transferencia", label: "Transferência" },
  { value: "outros", label: "Outros" },
];

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value || 0);

const todayLocal = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("pt-BR");

export default function Transactions() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    type: "saida" as "entrada" | "saida" | "transferencia",
    description: "",
    amount: "",
    category: "outros",
    date: todayLocal(),
    account_id: "",
    destination_account_id: "",
    notes: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    const [accountsResult, transactionsResult] = await Promise.all([
      supabase
        .from("financial_accounts")
        .select("id, name, is_active")
        .eq("is_active", true)
        .order("name"),

      supabase
        .from("financial_transactions")
        .select("*")
        .order("transaction_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    if (accountsResult.error || transactionsResult.error) {
      setError(
        accountsResult.error?.message ||
          transactionsResult.error?.message ||
          "Não foi possível carregar os lançamentos."
      );
    } else {
      setAccounts(accountsResult.data || []);
      setTransactions(transactionsResult.data || []);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const amount = Number(form.amount.replace(",", "."));

    if (!form.description.trim()) {
      setError("Informe a descrição do lançamento.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Informe um valor maior que zero.");
      return;
    }

    if (!form.account_id) {
      setError("Selecione uma conta.");
      return;
    }

    if (
      form.type === "transferencia" &&
      !form.destination_account_id
    ) {
      setError("Selecione a conta de destino.");
      return;
    }

    if (
      form.type === "transferencia" &&
      form.account_id === form.destination_account_id
    ) {
      setError("As contas de origem e destino precisam ser diferentes.");
      return;
    }

    if (accounts.length === 0) {
      setError("Cadastre uma conta antes de registrar movimentações.");
      return;
    }

    setSaving(true);

    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError || !userData.user) {
      setError("Não foi possível identificar sua sessão.");
      setSaving(false);
      return;
    }

    const userId = userData.user.id;
    let succeeded = false;

    if (form.type === "transferencia") {
      const transferGroupId = crypto.randomUUID();

      const { error: insertError } = await supabase
        .from("financial_transactions")
        .insert([
          {
            user_id: userId,
            account_id: form.account_id,
            description: form.description.trim(),
            amount,
            transaction_type: "saida",
            category: "transferencia",
            transaction_date: form.date,
            notes: form.notes.trim() || "Transferência entre contas próprias",
            transfer_group_id: transferGroupId,
          },
          {
            user_id: userId,
            account_id: form.destination_account_id,
            description: form.description.trim(),
            amount,
            transaction_type: "entrada",
            category: "transferencia",
            transaction_date: form.date,
            notes: form.notes.trim() || "Transferência entre contas próprias",
            transfer_group_id: transferGroupId,
          },
        ]);

            if (insertError) {
        setError(insertError.message);
        } else {
        succeeded = true;
        setSuccess("Transferência registrada com sucesso!");
        }
    } else {
      const { error: insertError } = await supabase
        .from("financial_transactions")
        .insert({
          user_id: userId,
          account_id: form.account_id,
          description: form.description.trim(),
          amount,
          transaction_type: form.type,
          category: form.category,
          transaction_date: form.date,
          notes: form.notes.trim() || null,
        });

    if (insertError) {
  setError(insertError.message);
} else {
  succeeded = true;
  setSuccess(
    form.type === "entrada"
      ? "Entrada registrada com sucesso!"
      : "Despesa registrada com sucesso!"
  );
}
    }

    if (succeeded) {
      setForm({
        type: "saida",
        description: "",
        amount: "",
        category: "outros",
        date: todayLocal(),
        account_id: "",
        destination_account_id: "",
        notes: "",
      });
      await loadData();
    }

    setSaving(false);
  };

  const deleteTransaction = async (transaction: Transaction) => {
    const confirmed = window.confirm(
      transaction.transfer_group_id
        ? "Essa movimentação faz parte de uma transferência. Deseja excluir os dois lados?"
        : "Deseja realmente excluir este lançamento?"
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    let query = supabase.from("financial_transactions").delete();

    if (transaction.transfer_group_id) {
      query = query.eq("transfer_group_id", transaction.transfer_group_id);
    } else {
      query = query.eq("id", transaction.id);
    }

    const { error: deleteError } = await query;

    if (deleteError) {
      setError(deleteError.message);
    } else {
      setSuccess("Lançamento excluído com sucesso.");
      await loadData();
    }
  };

  const accountName = (id: string | null) =>
    accounts.find((account) => account.id === id)?.name ||
    "Conta não disponível";

  const visibleTransactions = transactions.filter(
    (transaction) =>
      !transaction.transfer_group_id ||
      transaction.transaction_type === "saida"
  );

  const totalIncome = transactions
    .filter(
      (transaction) =>
        transaction.transaction_type === "entrada" &&
        transaction.category !== "transferencia"
    )
    .reduce((total, transaction) => total + Number(transaction.amount), 0);

  const totalExpenses = transactions
    .filter(
      (transaction) =>
        transaction.transaction_type === "saida" &&
        transaction.category !== "transferencia"
    )
    .reduce((total, transaction) => total + Number(transaction.amount), 0);

  return (
    <section className="space-y-5">
      <div>
        <h3 className="text-xl font-semibold text-foreground">
          Lançamentos
        </h3>
        <p className="mt-1 text-sm text-muted">
          Registre entradas, despesas e transferências entre contas.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-green-300">
          {success}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center gap-2 text-sm text-muted">
            <ArrowDownLeft size={17} className="text-success" />
            Entradas registradas
          </div>
          <p className="mt-2 text-xl font-semibold text-success">
            {formatCurrency(totalIncome)}
          </p>
          <p className="mt-1 text-xs text-muted">
            Soma dos últimos 50 lançamentos carregados
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="flex items-center gap-2 text-sm text-muted">
            <ArrowUpRight size={17} className="text-danger" />
            Despesas registradas
          </div>
          <p className="mt-2 text-xl font-semibold text-danger">
            {formatCurrency(totalExpenses)}
          </p>
          <p className="mt-1 text-xs text-muted">
            Soma dos últimos 50 lançamentos carregados
          </p>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_1.2fr]">
        <form
          onSubmit={handleSubmit}
          className="h-fit rounded-2xl border border-border bg-surface p-5"
        >
          <h4 className="mb-4 font-semibold text-foreground">
            Novo lançamento
          </h4>

          <div className="mb-4 grid grid-cols-3 gap-2">
            {[
              { value: "saida", label: "Despesa" },
              { value: "entrada", label: "Entrada" },
              { value: "transferencia", label: "Transferir" },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    type: option.value as typeof form.type,
                  })
                }
                className={`rounded-lg border px-2 py-2 text-xs font-medium transition ${
                  form.type === option.value
                    ? "border-primary bg-primary/15 text-foreground"
                    : "border-border bg-background text-muted hover:border-primary/50"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm text-muted">
                Descrição
              </label>
              <input
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
                placeholder="Ex.: Compra no supermercado"
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm text-muted">
                Valor (R$)
              </label>
              <input
                value={form.amount}
                onChange={(event) =>
                  setForm({ ...form, amount: event.target.value })
                }
                type="number"
                min="0.01"
                step="0.01"
                placeholder="0,00"
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm text-muted">
                {form.type === "transferencia"
                  ? "Conta de origem"
                  : form.type === "entrada"
                    ? "Conta de destino"
                    : "Conta de pagamento"}
              </label>
              <select
                value={form.account_id}
                onChange={(event) =>
                  setForm({ ...form, account_id: event.target.value })
                }
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
                required
              >
                <option value="">Selecione uma conta</option>
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </select>
            </div>

            {form.type === "transferencia" && (
              <div>
                <label className="mb-1.5 block text-sm text-muted">
                  Conta de destino
                </label>
                <select
                  value={form.destination_account_id}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      destination_account_id: event.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
                  required
                >
                  <option value="">Selecione uma conta</option>
                  {accounts
                    .filter((account) => account.id !== form.account_id)
                    .map((account) => (
                      <option key={account.id} value={account.id}>
                        {account.name}
                      </option>
                    ))}
                </select>
              </div>
            )}

            {form.type !== "transferencia" && (
              <div>
                <label className="mb-1.5 block text-sm text-muted">
                  Categoria
                </label>
                <select
                  value={form.category}
                  onChange={(event) =>
                    setForm({ ...form, category: event.target.value })
                  }
                  className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
                >
                  {CATEGORIES.map((category) => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-sm text-muted">
                Data
              </label>
              <input
                type="date"
                value={form.date}
                onChange={(event) =>
                  setForm({ ...form, date: event.target.value })
                }
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm text-muted">
                Observações (opcional)
              </label>
              <textarea
                value={form.notes}
                onChange={(event) =>
                  setForm({ ...form, notes: event.target.value })
                }
                rows={2}
                placeholder="Detalhes adicionais..."
                className="w-full resize-none rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
              />
            </div>

            <button
              type="submit"
              disabled={saving || accounts.length === 0}
              className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
            >
              {saving ? "Salvando..." : "Registrar lançamento"}
            </button>
          </div>
        </form>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h4 className="font-semibold text-foreground">
                Histórico recente
              </h4>
              <p className="text-xs text-muted">
                Últimos 50 registros.
              </p>
            </div>

            <button
              type="button"
              onClick={loadData}
              className="rounded-lg border border-border p-2 text-muted transition hover:bg-background"
              title="Atualizar histórico"
            >
              <RefreshCw size={16} />
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center py-10">
              <RefreshCw size={20} className="animate-spin text-primary" />
            </div>
          ) : visibleTransactions.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted">
              Nenhum lançamento encontrado.
            </p>
          ) : (
            <div className="space-y-3">
              {visibleTransactions.map((transaction) => {
                const isTransfer = Boolean(transaction.transfer_group_id);
                const isIncome =
                  transaction.transaction_type === "entrada";

                const categoryLabel =
                  CATEGORIES.find(
                    (category) => category.value === transaction.category
                  )?.label || transaction.category;

                return (
                  <div
                    key={transaction.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`rounded-xl p-2 ${
                          isTransfer
                            ? "bg-secondary/10 text-secondary"
                            : isIncome
                              ? "bg-success/10 text-success"
                              : "bg-danger/10 text-danger"
                        }`}
                      >
                        {isTransfer ? (
                          <ArrowLeftRight size={18} />
                        ) : isIncome ? (
                          <ArrowDownLeft size={18} />
                        ) : (
                          <ArrowUpRight size={18} />
                        )}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">
                          {transaction.description}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {isTransfer
                            ? "Transferência interna"
                            : categoryLabel}
                          {" · "}
                          {formatDate(transaction.transaction_date)}
                        </p>
                        <p className="mt-1 truncate text-xs text-muted">
                          {accountName(transaction.account_id)}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`text-sm font-semibold ${
                          isTransfer
                            ? "text-secondary"
                            : isIncome
                              ? "text-success"
                              : "text-danger"
                        }`}
                      >
                        {isTransfer
                          ? "Transf."
                          : isIncome
                            ? "+"
                            : "-"}
                        {formatCurrency(Number(transaction.amount))}
                      </span>

                      <button
                        type="button"
                        onClick={() => deleteTransaction(transaction)}
                        title="Excluir lançamento"
                        className="rounded-lg p-2 text-muted transition hover:bg-danger/10 hover:text-danger"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
