
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { supabase } from "../../lib/supabase";
import {
  Wallet,
  CreditCard,
  Plus,
  Landmark,
  CalendarDays,
  RefreshCw,
  Power,
} from "lucide-react";

import Transactions from "./Transactions";
import CardInvoices from "./CardInvoices";
import Loans from "./Loans";
import {
  useFinanceSummary,
  notifyFinanceDataChanged,
} from "./hooks/useFinanceSummary";

type Account = {
  id: string;
  name: string;
  account_type: string;
  opening_balance: number;
  is_active: boolean;
};

type CreditCardData = {
  id: string;
  name: string;
  issuer: string | null;
  owner_name: string;
  credit_limit: number;
  closing_day: number;
  due_day: number;
  is_active: boolean;
};

const ACCOUNT_TYPES = [
  { value: "banco", label: "Conta bancária" },
  { value: "carteira_digital", label: "Carteira digital" },
  { value: "dinheiro", label: "Dinheiro em espécie" },
  { value: "outro", label: "Outro / benefício" },
];

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value || 0);

const getNextDate = (day: number) => {
  const today = new Date();
  const currentMonth = new Date(
    today.getFullYear(),
    today.getMonth(),
    1
  );

  let year = currentMonth.getFullYear();
  let month = currentMonth.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  let date = new Date(year, month, Math.min(day, daysInMonth));

  if (date < today) {
    month += 1;
    if (month > 11) {
      month = 0;
      year += 1;
    }

    const nextDaysInMonth = new Date(year, month + 1, 0).getDate();
    date = new Date(year, month, Math.min(day, nextDaysInMonth));
  }

  return date;
};

const daysUntil = (date: Date) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const target = new Date(date);
  target.setHours(0, 0, 0, 0);

  return Math.ceil(
    (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );
};

const formatDate = (date: Date) =>
  date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
  });

export default function Finance() {
  const financeSummary = useFinanceSummary();

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [cards, setCards] = useState<CreditCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [accountForm, setAccountForm] = useState({
    name: "",
    account_type: "banco",
    opening_balance: "0",
  });

  const [cardForm, setCardForm] = useState({
    name: "",
    issuer: "",
    owner_name: "Mylle",
    credit_limit: "",
    closing_day: "10",
    due_day: "17",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    const [accountsResult, cardsResult] = await Promise.all([
      supabase
        .from("financial_accounts")
        .select("*")
        .order("created_at", { ascending: true }),

      supabase
        .from("credit_cards")
        .select("*")
        .order("created_at", { ascending: true }),
    ]);

    if (accountsResult.error || cardsResult.error) {
      setError(
        accountsResult.error?.message ||
          cardsResult.error?.message ||
          "Não foi possível carregar os dados."
      );
    } else {
      setAccounts(accountsResult.data || []);
      setCards(cardsResult.data || []);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAccountSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!accountForm.name.trim()) {
      setError("Informe o nome da conta.");
      return;
    }

    const balance = Number(accountForm.opening_balance.replace(",", "."));

    if (!Number.isFinite(balance)) {
      setError("Informe um saldo inicial válido.");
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

    const { error: insertError } = await supabase
      .from("financial_accounts")
      .insert({
        user_id: userData.user.id,
        name: accountForm.name.trim(),
        account_type: accountForm.account_type,
        opening_balance: balance,
        is_active: true,
      });

    if (insertError) {
      setError(insertError.message);
    } else {
      setAccountForm({
        name: "",
        account_type: "banco",
        opening_balance: "0",
      });
      setSuccess("Conta cadastrada com sucesso!");
      await loadData();
      notifyFinanceDataChanged();
    }

    setSaving(false);
  };

  const handleCardSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const limit = Number(cardForm.credit_limit.replace(",", "."));
    const closingDay = Number(cardForm.closing_day);
    const dueDay = Number(cardForm.due_day);

    if (!cardForm.name.trim()) {
      setError("Informe o nome do cartão.");
      return;
    }

    if (!Number.isFinite(limit) || limit < 0) {
      setError("Informe um limite válido.");
      return;
    }

    if (
      closingDay < 1 ||
      closingDay > 31 ||
      dueDay < 1 ||
      dueDay > 31
    ) {
      setError("Os dias de fechamento e vencimento devem estar entre 1 e 31.");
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

    const { error: insertError } = await supabase
      .from("credit_cards")
      .insert({
        user_id: userData.user.id,
        name: cardForm.name.trim(),
        issuer: cardForm.issuer.trim() || null,
        owner_name: cardForm.owner_name.trim() || "Mylle",
        credit_limit: limit,
        closing_day: closingDay,
        due_day: dueDay,
        is_active: true,
      });

    if (insertError) {
      setError(insertError.message);
    } else {
      setCardForm({
        name: "",
        issuer: "",
        owner_name: "Mylle",
        credit_limit: "",
        closing_day: "10",
        due_day: "17",
      });
      setSuccess("Cartão cadastrado com sucesso!");
      await loadData();
      notifyFinanceDataChanged(); 
    }

    setSaving(false);
  };

  const toggleAccount = async (account: Account) => {
    setError("");
    setSuccess("");

    const { error: updateError } = await supabase
      .from("financial_accounts")
      .update({ is_active: !account.is_active })
      .eq("id", account.id);

    if (updateError) {
      setError(updateError.message);
    } else {
      setSuccess("Status da conta atualizado.");
      await loadData();
      notifyFinanceDataChanged();
    }
  };

  const toggleCard = async (card: CreditCardData) => {
    setError("");
    setSuccess("");

    const { error: updateError } = await supabase
      .from("credit_cards")
      .update({ is_active: !card.is_active })
      .eq("id", card.id);

    if (updateError) {
      setError(updateError.message);
    } else {
      setSuccess("Status do cartão atualizado.");
      await loadData();
      notifyFinanceDataChanged();
    }
  };



  if (loading || financeSummary.loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <RefreshCw className="animate-spin text-primary" size={24} />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-foreground">
            Financeiro
          </h2>
          <p className="mt-1 text-sm text-muted">
            Gerencie suas contas, cartões e movimentações financeiras.
          </p>
        </div>

        <button
          onClick={loadData}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-2 text-sm text-foreground transition hover:bg-border"
        >
          <RefreshCw size={16} />
          Atualizar
        </button>
      </div>

      {(error || financeSummary.error) && (
        <div className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-red-300">
          {error || financeSummary.error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-green-300">
          {success}
        </div>
      )}

      
      {/* RESUMO FINANCEIRO */}
      <section className="space-y-4">
        <div>
          <h3 className="font-semibold text-foreground">
            Minha disponibilidade financeira
          </h3>
          <p className="text-xs text-muted">
            Valores atualizados com base nas contas, movimentações e faturas.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <div className="rounded-2xl border border-border bg-surface p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted">Dinheiro disponível</p>
              <Wallet className="text-primary" size={20} />
            </div>
            <p className="mt-3 text-2xl font-semibold text-foreground">
              {formatCurrency(financeSummary.cashBalance)}
            </p>
            <p className="mt-1 text-xs text-muted">
              Saldo real de todas as suas contas e fontes.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted">Crédito disponível</p>
              <CreditCard className="text-secondary" size={20} />
            </div>
            <p className="mt-3 text-2xl font-semibold text-foreground">
              {formatCurrency(financeSummary.totalAvailableCredit)}
            </p>
            <p className="mt-1 text-xs text-muted">
              Limites livres somados dos cartões ativos.
            </p>
          </div>

          <div className="rounded-2xl border border-primary/30 bg-primary/5 p-5 sm:col-span-2 xl:col-span-1">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted">Poder de compra total</p>
              <Landmark className="text-primary" size={20} />
            </div>
            <p className="mt-3 text-2xl font-semibold text-foreground">
              {formatCurrency(financeSummary.purchasingPower)}
            </p>
            <p className="mt-1 text-xs text-muted">
              Dinheiro disponível + crédito disponível.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="text-xs text-muted">Entradas neste mês</p>
            <p className="mt-1 text-lg font-semibold text-green-400">
              {formatCurrency(financeSummary.monthIncome)}
            </p>
          </div>

          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="text-xs text-muted">Despesas neste mês</p>
            <p className="mt-1 text-lg font-semibold text-red-400">
              {formatCurrency(financeSummary.monthExpenses)}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <div className="flex flex-wrap justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-foreground">
                Limites dos cartões
              </p>
              <p className="text-xs text-muted">
                Utilizado: {formatCurrency(financeSummary.totalCreditUsed)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted">Limite total ativo</p>
              <p className="font-semibold text-foreground">
                {formatCurrency(financeSummary.totalCreditLimit)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CONTAS */}
      <section className="grid gap-5 xl:grid-cols-[1fr_1.2fr]">
        <form
          onSubmit={handleAccountSubmit}
          className="h-fit rounded-2xl border border-border bg-surface p-5"
        >
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
              <Plus size={20} />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">
                Nova conta ou fonte
              </h3>
              <p className="text-xs text-muted">
                Cadastre onde seu dinheiro fica armazenado.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm text-muted">
                Nome
              </label>
              <input
                value={accountForm.name}
                onChange={(event) =>
                  setAccountForm({
                    ...accountForm,
                    name: event.target.value,
                  })
                }
                placeholder="Ex.: Nubank, Caixa Tem, INSS..."
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm text-muted">
                Tipo de conta
              </label>
              <select
                value={accountForm.account_type}
                onChange={(event) =>
                  setAccountForm({
                    ...accountForm,
                    account_type: event.target.value,
                  })
                }
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
              >
                {ACCOUNT_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm text-muted">
                Saldo inicial (R$)
              </label>
              <input
                value={accountForm.opening_balance}
                onChange={(event) =>
                  setAccountForm({
                    ...accountForm,
                    opening_balance: event.target.value,
                  })
                }
                type="number"
                step="0.01"
                placeholder="0,00"
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
            >
              <Plus size={17} />
              {saving ? "Salvando..." : "Cadastrar conta"}
            </button>
          </div>
        </form>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-foreground">
                Minhas contas
              </h3>
              <p className="text-xs text-muted">
                Contas bancárias e outras fontes de dinheiro.
              </p>
            </div>
            <Wallet className="text-primary" size={21} />
          </div>

          {accounts.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted">
              Nenhuma conta cadastrada ainda.
            </p>
          ) : (
            <div className="space-y-3">
              {accounts.map((account) => (
                <div
                  key={account.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-4"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">
                      {account.name}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {ACCOUNT_TYPES.find(
                        (type) => type.value === account.account_type
                      )?.label || account.account_type}
                    </p>
                      <p className="mt-2 text-sm font-semibold text-foreground">
                        {formatCurrency(
                          financeSummary.accounts.find(
                            (item) => item.id === account.id
                          )?.current_balance ?? Number(account.opening_balance)
                        )}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        Saldo atual
                      </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleAccount(account)}
                    title={account.is_active ? "Desativar conta" : "Ativar conta"}
                    className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs ${
                      account.is_active
                        ? "bg-success/10 text-green-400"
                        : "bg-border text-muted"
                    }`}
                  >
                    <Power size={14} />
                    {account.is_active ? "Ativa" : "Inativa"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CARTOES */}
      <section className="grid gap-5 xl:grid-cols-[1fr_1.2fr]">
        <form
          onSubmit={handleCardSubmit}
          className="h-fit rounded-2xl border border-border bg-surface p-5"
        >
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-secondary/10 p-2.5 text-secondary">
              <CreditCard size={20} />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">
                Novo cartão de crédito
              </h3>
              <p className="text-xs text-muted">
                Configure limite, fechamento e vencimento.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm text-muted">
                Nome do cartão
              </label>
              <input
                value={cardForm.name}
                onChange={(event) =>
                  setCardForm({ ...cardForm, name: event.target.value })
                }
                placeholder="Ex.: Nubank Platinum"
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm text-muted">
                Banco ou emissor
              </label>
              <input
                value={cardForm.issuer}
                onChange={(event) =>
                  setCardForm({ ...cardForm, issuer: event.target.value })
                }
                placeholder="Ex.: Nubank, Mercado Pago..."
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm text-muted">
                Titular do cartão
              </label>
              <input
                value={cardForm.owner_name}
                onChange={(event) =>
                  setCardForm({
                    ...cardForm,
                    owner_name: event.target.value,
                  })
                }
                placeholder="Mylle ou Matheus"
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm text-muted">
                Limite total (R$)
              </label>
              <input
                value={cardForm.credit_limit}
                onChange={(event) =>
                  setCardForm({
                    ...cardForm,
                    credit_limit: event.target.value,
                  })
                }
                type="number"
                min="0"
                step="0.01"
                placeholder="Ex.: 1500"
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-sm text-muted">
                  Dia de fechamento
                </label>
                <select
                  value={cardForm.closing_day}
                  onChange={(event) =>
                    setCardForm({
                      ...cardForm,
                      closing_day: event.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
                >
                  {Array.from({ length: 31 }, (_, index) => index + 1).map(
                    (day) => (
                      <option key={day} value={day}>
                        Dia {day}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm text-muted">
                  Dia de vencimento
                </label>
                <select
                  value={cardForm.due_day}
                  onChange={(event) =>
                    setCardForm({
                      ...cardForm,
                      due_day: event.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary"
                >
                  {Array.from({ length: 31 }, (_, index) => index + 1).map(
                    (day) => (
                      <option key={day} value={day}>
                        Dia {day}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
            >
              <Plus size={17} />
              {saving ? "Salvando..." : "Cadastrar cartão"}
            </button>
          </div>
        </form>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-foreground">
                Meus cartões
              </h3>
              <p className="text-xs text-muted">
                Limites e datas importantes.
              </p>
            </div>
            <CreditCard className="text-secondary" size={21} />
          </div>

          {cards.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted">
              Nenhum cartão cadastrado ainda.
            </p>
          ) : (
            <div className="space-y-3">
              {cards.map((card) => {
                const closingDate = getNextDate(card.closing_day);
                const dueDate = getNextDate(card.due_day);

                return (
                  <div
                    key={card.id}
                    className="rounded-xl border border-border bg-background p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">
                          {card.name}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {card.issuer || "Emissor não informado"} · Titular:{" "}
                          {card.owner_name}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleCard(card)}
                        title={card.is_active ? "Desativar cartão" : "Ativar cartão"}
                        className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs ${
                          card.is_active
                            ? "bg-success/10 text-green-400"
                            : "bg-border text-muted"
                        }`}
                      >
                        <Power size={14} />
                        {card.is_active ? "Ativo" : "Inativo"}
                      </button>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3">
                    <div>
                      <p className="text-xs text-muted">Limite total</p>
                      <p className="mt-1 text-base font-semibold text-foreground">
                        {formatCurrency(Number(card.credit_limit))}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-muted">Disponível</p>
                      <p className="mt-1 text-base font-semibold text-green-400">
                        {formatCurrency(
                          financeSummary.cards.find(
                            (item) => item.id === card.id
                          )?.available ?? 0
                        )}
                      </p>
                    </div>

                    <div className="col-span-2">
                      <p className="text-xs text-muted">
                        Utilizado:{" "}
                        {formatCurrency(
                          financeSummary.cards.find(
                            (item) => item.id === card.id
                          )?.used ?? 0
                        )}
                      </p>
                    </div>
                  </div>

                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <div className="rounded-lg border border-border p-3">
                        <div className="flex items-center gap-1.5 text-xs text-muted">
                          <CalendarDays size={14} />
                          Fechamento
                        </div>
                        <p className="mt-2 text-sm font-medium text-foreground">
                          {formatDate(closingDate)}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {daysUntil(closingDate) === 0
                            ? "Hoje"
                            : `Em ${daysUntil(closingDate)} dias`}
                        </p>
                      </div>

                      <div className="rounded-lg border border-border p-3">
                        <div className="flex items-center gap-1.5 text-xs text-muted">
                          <CalendarDays size={14} />
                          Vencimento
                        </div>
                        <p className="mt-2 text-sm font-medium text-foreground">
                          {formatDate(dueDate)}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          {daysUntil(dueDate) === 0
                            ? "Hoje"
                            : `Em ${daysUntil(dueDate)} dias`}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

        <CardInvoices />

        <Loans />

        <Transactions />

    </div>
  );
}