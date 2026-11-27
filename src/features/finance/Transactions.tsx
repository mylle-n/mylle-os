import { useCallback, useEffect, useState, type FormEvent } from "react";
import { supabase } from "../../lib/supabase";
import { notifyFinanceDataChanged } from "./hooks/useFinanceSummary";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Trash2,
  RefreshCw,
  CreditCard,
  Wallet,
} from "lucide-react";

type Account = {
  id: string;
  name: string;
  is_active: boolean;
};

type CreditCardData = {
  id: string;
  name: string;
  owner_name: string;
  credit_limit: number;
  closing_day: number;
  due_day: number;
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
  credit_card_id: string | null;
  invoice_id: string | null;
  purchase_plan_id: string | null;
  installment_number: number | null;
  installment_count: number | null;
  transfer_group_id: string | null;
  credit_cards: { name: string } | null;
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

const inputClass =
  "w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary";

export default function Transactions() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [cards, setCards] = useState<CreditCardData[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    type: "saida" as "entrada" | "saida" | "transferencia",
    payment_method: "conta" as "conta" | "credito",
    description: "",
    amount: "",
    category: "outros",
    date: todayLocal(),
    account_id: "",
    destination_account_id: "",
    credit_card_id: "",
    installment_count: "1",
    notes: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    const [
      accountsResult,
      cardsResult,
      transactionsResult,
    ] = await Promise.all([
      supabase
        .from("financial_accounts")
        .select("id, name, is_active")
        .eq("is_active", true)
        .order("name"),

      supabase
        .from("credit_cards")
        .select(
          "id, name, owner_name, credit_limit, closing_day, due_day"
        )
        .eq("is_active", true)
        .order("name"),

      supabase
        .from("financial_transactions")
        .select(`
          id,
          description,
          amount,
          transaction_type,
          category,
          transaction_date,
          notes,
          account_id,
          credit_card_id,
          invoice_id,
          purchase_plan_id,
          installment_number,
          installment_count,
          transfer_group_id,
          credit_cards(name)
        `)
        .order("transaction_date", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    const firstError = [
      accountsResult.error,
      cardsResult.error,
      transactionsResult.error,
    ].find(Boolean);

    if (firstError) {
      setError(firstError.message);
    } else {
      setAccounts(accountsResult.data || []);
      setCards((cardsResult.data || []) as CreditCardData[]);
      setTransactions(
        (transactionsResult.data || []) as unknown as Transaction[]
      );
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
    const installments = Number(form.installment_count);

    if (!form.description.trim()) {
      setError("Informe a descrição do lançamento.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Informe um valor maior que zero.");
      return;
    }

    if (form.type === "transferencia") {
      if (!form.account_id || !form.destination_account_id) {
        setError("Selecione as contas de origem e destino.");
        return;
      }

      if (form.account_id === form.destination_account_id) {
        setError("As contas de origem e destino precisam ser diferentes.");
        return;
      }
    } else if (form.type === "entrada") {
      if (!form.account_id) {
        setError("Selecione a conta que receberá a entrada.");
        return;
      }
    } else if (form.payment_method === "conta") {
      if (!form.account_id) {
        setError("Selecione a conta de pagamento.");
        return;
      }
    } else {
      if (!form.credit_card_id) {
        setError("Selecione o cartão utilizado.");
        return;
      }

      if (
        !Number.isInteger(installments) ||
        installments < 1 ||
        installments > 48
      ) {
        setError("Escolha entre 1 e 48 parcelas.");
        return;
      }
    }

    if (
      form.type === "transferencia" &&
      accounts.length < 2
    ) {
      setError("Cadastre pelo menos duas contas para transferir.");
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
            notes:
              form.notes.trim() ||
              "Transferência entre contas próprias",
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
            notes:
              form.notes.trim() ||
              "Transferência entre contas próprias",
            transfer_group_id: transferGroupId,
          },
        ]);

      if (insertError) {
        setError(insertError.message);
      } else {
        succeeded = true;
        setSuccess("Transferência registrada com sucesso!");
      }
    } else if (
      form.type === "saida" &&
      form.payment_method === "credito"
    ) {
      const { data, error: rpcError } = await supabase.rpc(
        "register_credit_card_purchase",
        {
          p_credit_card_id: form.credit_card_id,
          p_description: form.description.trim(),
          p_total_amount: amount,
          p_installment_count: installments,
          p_purchase_date: form.date,
          p_category: form.category,
          p_notes: form.notes.trim() || null,
        }
      );

      if (rpcError) {
        setError(rpcError.message);
      } else {
        succeeded = true;
        setSuccess(
          `Compra registrada! ${
            data?.installments_created ?? installments
          } parcela(s) criada(s).`
        );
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
        payment_method: "conta",
        description: "",
        amount: "",
        category: "outros",
        date: todayLocal(),
        account_id: "",
        destination_account_id: "",
        credit_card_id: "",
        installment_count: "1",
        notes: "",
      });

      notifyFinanceDataChanged();
      await loadData();
    }

    setSaving(false);
  };

  const deleteTransaction = async (transaction: Transaction) => {
    if (transaction.purchase_plan_id) {
      setError(
        "Esta parcela pertence a uma compra parcelada. Para evitar inconsistências nas faturas, a exclusão de compras parceladas será disponibilizada em uma função própria."
      );
      return;
    }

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
      query = query.eq(
        "transfer_group_id",
        transaction.transfer_group_id
      );
    } else {
      query = query.eq("id", transaction.id);
    }

    const { error: deleteError } = await query;

    if (deleteError) {
      setError(deleteError.message);
    } else {
      setSuccess("Lançamento excluído com sucesso.");
      notifyFinanceDataChanged();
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
    .reduce(
      (total, transaction) => total + Number(transaction.amount),
      0
    );

  const totalExpenses = transactions
    .filter(
      (transaction) =>
        transaction.transaction_type === "saida" &&
        ![
          "transferencia",
          "pagamento_fatura",
          "pagamento_emprestimo",
        ].includes(transaction.category)
    )
    .reduce(
      (total, transaction) => total + Number(transaction.amount),
      0
    );

  const selectedCard = cards.find(
    (card) => card.id === form.credit_card_id
  );

  const isCreditPurchase =
    form.type === "saida" && form.payment_method === "credito";

  return (
    <section className="space-y-5">
      <div>
        <h3 className="text-xl font-semibold text-foreground">
          Lançamentos
        </h3>
        <p className="mt-1 text-sm text-muted">
          Registre entradas, despesas, compras no crédito e transferências.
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
            Inclui compras no crédito; exclui pagamentos de dívidas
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

          {form.type === "saida" && (
            <div className="mb-4">
              <label className="mb-2 block text-sm text-muted">
                Forma de pagamento
              </label>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      payment_method: "conta",
                      credit_card_id: "",
                    })
                  }
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm transition ${
                    form.payment_method === "conta"
                      ? "border-primary bg-primary/15 text-foreground"
                      : "border-border bg-background text-muted"
                  }`}
                >
                  <Wallet size={17} />
                  Conta / débito
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      payment_method: "credito",
                      account_id: "",
                    })
                  }
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm transition ${
                    form.payment_method === "credito"
                      ? "border-primary bg-primary/15 text-foreground"
                      : "border-border bg-background text-muted"
                  }`}
                >
                  <CreditCard size={17} />
                  Crédito
                </button>
              </div>
            </div>
          )}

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
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm text-muted">
                {isCreditPurchase ? "Valor total da compra (R$)" : "Valor (R$)"}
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
                className={inputClass}
                required
              />
            </div>

            {isCreditPurchase && (
              <>
                <div>
                  <label className="mb-1.5 block text-sm text-muted">
                    Cartão utilizado
                  </label>
                  <select
                    value={form.credit_card_id}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        credit_card_id: event.target.value,
                      })
                    }
                    className={inputClass}
                    required
                  >
                    <option value="">Selecione um cartão</option>
                    {cards.map((card) => (
                      <option key={card.id} value={card.id}>
                        {card.name} — {card.owner_name}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedCard && (
                  <div className="rounded-xl border border-border bg-background p-3 text-sm">
                    <p className="font-medium text-foreground">
                      {selectedCard.name}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Titular: {selectedCard.owner_name}
                    </p>
                    <p className="text-xs text-muted">
                      Fecha dia {selectedCard.closing_day} · Vence dia{" "}
                      {selectedCard.due_day}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Limite cadastrado:{" "}
                      {formatCurrency(Number(selectedCard.credit_limit))}
                    </p>
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-sm text-muted">
                    Número de parcelas
                  </label>
                  <select
                    value={form.installment_count}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        installment_count: event.target.value,
                      })
                    }
                    className={inputClass}
                  >
                    {Array.from({ length: 48 }, (_, index) => index + 1).map(
                      (number) => (
                        <option key={number} value={number}>
                          {number}x {number === 1 ? "(à vista)" : ""}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </>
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
                  className={inputClass}
                >
                  {CATEGORIES.map((category) => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {(form.type === "entrada" ||
              form.type === "transferencia" ||
              (form.type === "saida" &&
                form.payment_method === "conta")) && (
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
                  className={inputClass}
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
            )}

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
                  className={inputClass}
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

            <div>
              <label className="mb-1.5 block text-sm text-muted">
                {isCreditPurchase ? "Data da compra" : "Data"}
              </label>
              <input
                type="date"
                value={form.date}
                onChange={(event) =>
                  setForm({ ...form, date: event.target.value })
                }
                className={inputClass}
                required
              />
            </div>

            {isCreditPurchase &&
              form.amount &&
              Number(form.amount) > 0 && (
                <div className="rounded-xl border border-border bg-background p-3">
                  <p className="text-sm text-muted">Prévia da compra</p>
                  <p className="mt-1 text-lg font-semibold text-foreground">
                    {formatCurrency(Number(form.amount))}
                  </p>
                  <p className="text-sm text-muted">
                    {form.installment_count}x de aproximadamente{" "}
                    {formatCurrency(
                      Number(form.amount) /
                        Number(form.installment_count)
                    )}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    A distribuição será ajustada em centavos para que a soma
                    das parcelas corresponda exatamente ao valor total.
                  </p>
                </div>
              )}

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
                className={`${inputClass} resize-none`}
              />
            </div>

            <button
              type="submit"
              disabled={
                saving ||
                (form.type === "saida" &&
                  form.payment_method === "credito" &&
                  cards.length === 0) ||
                (form.type !== "saida" && accounts.length === 0) ||
                (form.type === "saida" &&
                  form.payment_method === "conta" &&
                  accounts.length === 0)
              }
              className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
            >
              {saving ? "Salvando..." : "Registrar lançamento"}
            </button>

            {form.type === "saida" &&
              form.payment_method === "credito" &&
              cards.length === 0 && (
                <p className="text-center text-xs text-muted">
                  Cadastre e ative um cartão antes de registrar compras no
                  crédito.
                </p>
              )}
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
                const isCredit = Boolean(transaction.credit_card_id);

                const categoryLabel =
                  CATEGORIES.find(
                    (category) => category.value === transaction.category
                  )?.label || transaction.category;

                const paymentLabel = isTransfer
                  ? "Transferência interna"
                  : isCredit
                    ? `Crédito · ${transaction.credit_cards?.name || "Cartão"}`
                    : categoryLabel;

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
                          {paymentLabel}
                          {" · "}
                          {formatDate(transaction.transaction_date)}
                        </p>
                        <p className="mt-1 truncate text-xs text-muted">
                          {isCredit
                            ? transaction.installment_count &&
                              transaction.installment_count > 1
                              ? `Parcela ${transaction.installment_number}/${transaction.installment_count}`
                              : "Compra à vista no crédito"
                            : accountName(transaction.account_id)}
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
                        {isTransfer ? "Transf. " : isIncome ? "+" : "-"}
                        {formatCurrency(Number(transaction.amount))}
                      </span>

                      <button
                        type="button"
                        onClick={() => deleteTransaction(transaction)}
                        title={
                          transaction.purchase_plan_id
                            ? "Exclusão individual de parcela indisponível"
                            : "Excluir lançamento"
                        }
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