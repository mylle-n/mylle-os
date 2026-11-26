
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import {
  CreditCard,
  ShoppingCart,
  CalendarDays,
  Receipt,
  RefreshCw,
} from "lucide-react";

type CreditCardData = {
  id: string;
  name: string;
  issuer: string | null;
  owner_name: string;
  credit_limit: number;
  closing_day: number;
  due_day: number;
};

type Purchase = {
  id: string;
  description: string;
  amount: number;
  transaction_date: string;
  category: string | null;
  installment_number: number | null;
  installment_count: number | null;
  credit_cards: { name: string } | null;
  credit_card_invoices: {
    closing_date: string;
    due_date: string;
    status: string;
  } | null;
};

const categories = [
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

function getToday() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatCurrency(value: number) {
  return Number(value).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatDate(value: string) {
  if (!value) return "—";

  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

export default function CardPurchases() {
  const [cards, setCards] = useState<CreditCardData[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    credit_card_id: "",
    description: "",
    total_amount: "",
    installment_count: "1",
    purchase_date: getToday(),
    category: "compras",
    notes: "",
  });

  async function loadData() {
    setLoading(true);
    setError("");

    const [cardsResult, purchasesResult] = await Promise.all([
      supabase
        .from("credit_cards")
        .select(
          "id, name, issuer, owner_name, credit_limit, closing_day, due_day"
        )
        .eq("is_active", true)
        .order("name"),

      supabase
        .from("financial_transactions")
        .select(`
          id,
          description,
          amount,
          transaction_date,
          category,
          installment_number,
          installment_count,
          credit_cards(name),
          credit_card_invoices(closing_date, due_date, status)
        `)
        .not("credit_card_id", "is", null)
        .order("transaction_date", { ascending: false })
        .limit(40),
    ]);

    if (cardsResult.error) {
      setError(cardsResult.error.message);
    } else {
      setCards((cardsResult.data || []) as CreditCardData[]);
    }

    if (purchasesResult.error) {
      setError(purchasesResult.error.message);
    } else {
      setPurchases((purchasesResult.data || []) as unknown as Purchase[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    const amount = Number(form.total_amount.replace(",", "."));
    const installments = Number(form.installment_count);

    if (!form.credit_card_id) {
      setError("Selecione um cartão.");
      return;
    }

    if (!form.description.trim()) {
      setError("Informe a descrição da compra.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Informe um valor válido.");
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

    setSaving(true);

    const { data, error: rpcError } = await supabase.rpc(
      "register_credit_card_purchase",
      {
        p_credit_card_id: form.credit_card_id,
        p_description: form.description.trim(),
        p_total_amount: amount,
        p_installment_count: installments,
        p_purchase_date: form.purchase_date,
        p_category: form.category,
        p_notes: form.notes.trim() || null,
      }
    );

    if (rpcError) {
      setError(rpcError.message);
      setSaving(false);
      return;
    }

    setSuccess(
      `Compra registrada! ${data?.installments_created ?? installments} parcela(s) criada(s).`
    );

    setForm({
      credit_card_id: "",
      description: "",
      total_amount: "",
      installment_count: "1",
      purchase_date: getToday(),
      category: "compras",
      notes: "",
    });

    await loadData();
    setSaving(false);
  }

  const selectedCard = cards.find(
    (card) => card.id === form.credit_card_id
  );

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold text-foreground">
            <CreditCard size={21} className="text-primary" />
            Compras no crédito
          </h2>
          <p className="mt-1 text-sm text-muted">
            Registre compras e distribua as parcelas automaticamente nas faturas.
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

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-border bg-surface p-5"
      >
        <h3 className="flex items-center gap-2 font-semibold text-foreground">
          <ShoppingCart size={18} className="text-primary" />
          Nova compra
        </h3>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="mb-1 block text-sm text-muted">
              Cartão utilizado
            </label>
            <select
              value={form.credit_card_id}
              onChange={(e) =>
                setForm({ ...form, credit_card_id: e.target.value })
              }
              required
              className="w-full rounded-lg border border-border bg-background px-3 py-3 text-foreground outline-none focus:border-primary"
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
            <div className="md:col-span-2 rounded-lg border border-border bg-background p-3 text-sm">
              <p className="font-medium text-foreground">
                {selectedCard.name}
              </p>
              <p className="mt-1 text-muted">
                Titular: {selectedCard.owner_name}
              </p>
              <p className="text-muted">
                Fecha dia {selectedCard.closing_day} · Vence dia{" "}
                {selectedCard.due_day}
              </p>
              <p className="text-muted">
                Limite cadastrado: {formatCurrency(selectedCard.credit_limit)}
              </p>
            </div>
          )}

          <div className="md:col-span-2">
            <label className="mb-1 block text-sm text-muted">
              Descrição da compra
            </label>
            <input
              type="text"
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              placeholder="Ex.: Notebook, supermercado, celular..."
              required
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
              Número de parcelas
            </label>
            <select
              value={form.installment_count}
              onChange={(e) =>
                setForm({ ...form, installment_count: e.target.value })
              }
              className="w-full rounded-lg border border-border bg-background px-3 py-3 text-foreground outline-none focus:border-primary"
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

          <div>
            <label className="mb-1 block text-sm text-muted">
              Data da compra
            </label>
            <input
              type="date"
              value={form.purchase_date}
              onChange={(e) =>
                setForm({ ...form, purchase_date: e.target.value })
              }
              required
              className="w-full rounded-lg border border-border bg-background px-3 py-3 text-foreground outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-muted">
              Categoria
            </label>
            <select
              value={form.category}
              onChange={(e) =>
                setForm({ ...form, category: e.target.value })
              }
              className="w-full rounded-lg border border-border bg-background px-3 py-3 text-foreground outline-none focus:border-primary"
            >
              {categories.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="mb-1 block text-sm text-muted">
              Observações (opcional)
            </label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              rows={2}
              placeholder="Detalhes adicionais..."
              className="w-full resize-none rounded-lg border border-border bg-background px-3 py-3 text-foreground outline-none focus:border-primary"
            />
          </div>
        </div>

        {form.total_amount && Number(form.total_amount) > 0 && (
          <div className="rounded-lg border border-border bg-background p-3">
            <p className="text-sm text-muted">Prévia da compra</p>
            <p className="mt-1 text-lg font-semibold text-foreground">
              {formatCurrency(Number(form.total_amount))}
            </p>
            <p className="text-sm text-muted">
              {form.installment_count}x de aproximadamente{" "}
              {formatCurrency(
                Number(form.total_amount) / Number(form.installment_count)
              )}
            </p>
            <p className="mt-1 text-xs text-muted">
              A distribuição final será ajustada em centavos para que a soma
              das parcelas seja exatamente igual ao valor total.
            </p>
          </div>
        )}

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

        <button
          type="submit"
          disabled={saving || cards.length === 0}
          className="w-full rounded-lg bg-primary px-4 py-3 font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Registrando compra..." : "Registrar compra"}
        </button>

        {cards.length === 0 && !loading && (
          <p className="text-center text-sm text-muted">
            Cadastre e ative um cartão na área de contas e cartões antes de
            registrar uma compra.
          </p>
        )}
      </form>

      <div className="space-y-3">
        <div>
          <h3 className="flex items-center gap-2 font-semibold text-foreground">
            <Receipt size={18} className="text-primary" />
            Compras registradas
          </h3>
          <p className="mt-1 text-sm text-muted">
            Exibindo as últimas 40 parcelas registradas.
          </p>
        </div>

        {loading ? (
          <p className="py-6 text-center text-sm text-muted">
            Carregando compras...
          </p>
        ) : purchases.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface p-6 text-center">
            <CreditCard size={28} className="mx-auto text-muted" />
            <p className="mt-2 font-medium text-foreground">
              Nenhuma compra no crédito
            </p>
            <p className="mt-1 text-sm text-muted">
              As compras registradas aparecerão aqui.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {purchases.map((purchase) => (
              <div
                key={purchase.id}
                className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-foreground">
                    {purchase.description}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {purchase.credit_cards?.name || "Cartão"}
                    {purchase.installment_count &&
                    purchase.installment_count > 1
                      ? ` · Parcela ${purchase.installment_number}/${purchase.installment_count}`
                      : " · À vista"}
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                    <CalendarDays size={13} />
                    Compra: {formatDate(purchase.transaction_date)}
                    {purchase.credit_card_invoices?.due_date
                      ? ` · Vencimento: ${formatDate(
                          purchase.credit_card_invoices.due_date
                        )}`
                      : ""}
                  </p>
                </div>

                <p className="shrink-0 font-semibold text-foreground">
                  {formatCurrency(purchase.amount)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
