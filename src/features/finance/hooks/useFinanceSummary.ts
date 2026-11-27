
import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

export const FINANCE_DATA_CHANGED_EVENT = "mylle-os-finance-updated";

export function notifyFinanceDataChanged() {
  window.dispatchEvent(new Event(FINANCE_DATA_CHANGED_EVENT));
}

type AccountData = {
  id: string;
  name: string;
  opening_balance: number;
  is_active: boolean;
};

type TransactionData = {
  account_id: string | null;
  invoice_id: string | null;
  credit_card_id: string | null;
  amount: number;
  transaction_type: "entrada" | "saida";
  category: string | null;
  transaction_date: string;
};

type InvoiceData = {
  id: string;
  credit_card_id: string;
  due_date: string;
};

type PaymentData = {
  invoice_id: string;
  amount: number;
};

type CardData = {
  id: string;
  name: string;
  owner_name: string;
  credit_limit: number;
  is_active: boolean;
};

type LoanData = {
  id: string;
  name: string;
  creditor: string | null;
};

type LoanInstallmentData = {
  id: string;
  loan_id: string;
  installment_number: number;
  amount: number;
  due_date: string;
  status: string;
};

export type AccountBalance = AccountData & {
  current_balance: number;
};

export type CardBalance = CardData & {
  used: number;
  available: number;
};

export type UpcomingInvoice = {
  id: string;
  cardName: string;
  dueDate: string;
  remaining: number;
};

export type UpcomingLoanInstallment = {
  id: string;
  loanName: string;
  creditor: string | null;
  installmentNumber: number;
  amount: number;
  dueDate: string;
};

export type FinanceSummary = {
  accounts: AccountBalance[];
  cards: CardBalance[];
  cashBalance: number;
  totalCreditLimit: number;
  totalCreditUsed: number;
  totalAvailableCredit: number;
  purchasingPower: number;
  monthIncome: number;
  monthExpenses: number;
  nextMonthInvoices: UpcomingInvoice[];
  nextMonthLoanInstallments: UpcomingLoanInstallment[];
  nextMonthTotal: number;
};

const emptySummary: FinanceSummary = {
  accounts: [],
  cards: [],
  cashBalance: 0,
  totalCreditLimit: 0,
  totalCreditUsed: 0,
  totalAvailableCredit: 0,
  purchasingPower: 0,
  monthIncome: 0,
  monthExpenses: 0,
  nextMonthInvoices: [],
  nextMonthLoanInstallments: [],
  nextMonthTotal: 0,
};

function currentMonthPrefix() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");

  return `${now.getFullYear()}-${month}`;
}

function getNextMonthRange() {
  const now = new Date();

  const firstDay = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    1
  );

  const lastDay = new Date(
    now.getFullYear(),
    now.getMonth() + 2,
    0
  );

  const formatDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  return {
    start: formatDate(firstDay),
    end: formatDate(lastDay),
  };
}

export function useFinanceSummary() {
  const [summary, setSummary] = useState<FinanceSummary>(emptySummary);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError("");

    const [
      accountsResult,
      cardsResult,
      invoicesResult,
      transactionsResult,
      paymentsResult,
      loansResult,
      installmentsResult,
    ] = await Promise.all([
      supabase
        .from("financial_accounts")
        .select("id, name, opening_balance, is_active"),

      supabase
        .from("credit_cards")
        .select("id, name, owner_name, credit_limit, is_active"),

      supabase
        .from("credit_card_invoices")
        .select("id, credit_card_id, due_date"),

      supabase
        .from("financial_transactions")
        .select(
          "account_id, invoice_id, credit_card_id, amount, transaction_type, category, transaction_date"
        ),

      supabase
        .from("credit_card_invoice_payments")
        .select("invoice_id, amount"),

      supabase
        .from("loans")
        .select("id, name, creditor"),

      supabase
        .from("loan_installments")
        .select(
          "id, loan_id, installment_number, amount, due_date, status"
        )
        .neq("status", "paga")
        .order("due_date", { ascending: true }),
    ]);

    const firstError = [
      accountsResult.error,
      cardsResult.error,
      invoicesResult.error,
      transactionsResult.error,
      paymentsResult.error,
      loansResult.error,
      installmentsResult.error,
    ].find(Boolean);

    if (firstError) {
      setError(firstError.message);
      setLoading(false);
      return;
    }

    const accounts = (accountsResult.data || []) as AccountData[];
    const cards = (cardsResult.data || []) as CardData[];
    const invoices = (invoicesResult.data || []) as InvoiceData[];
    const transactions = (transactionsResult.data ||
      []) as TransactionData[];
    const payments = (paymentsResult.data || []) as PaymentData[];
    const loans = (loansResult.data || []) as LoanData[];
    const installments = (installmentsResult.data ||
      []) as LoanInstallmentData[];

    // 1. Saldo real de cada conta.
    const accountBalances: AccountBalance[] = accounts.map((account) => {
      const accountTransactions = transactions.filter(
        (transaction) => transaction.account_id === account.id
      );

      const movementBalance = accountTransactions.reduce(
        (total, transaction) => {
          const amount = Number(transaction.amount);

          return transaction.transaction_type === "entrada"
            ? total + amount
            : total - amount;
        },
        0
      );

      return {
        ...account,
        current_balance:
          Number(account.opening_balance || 0) + movementBalance,
      };
    });

    const cashBalance = accountBalances.reduce(
      (total, account) => total + account.current_balance,
      0
    );

    // 2. Saldo restante de cada fatura.
    const invoiceRemaining = new Map<string, number>();

    invoices.forEach((invoice) => {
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

      invoiceRemaining.set(invoice.id, Math.max(0, total - paid));
    });

    // 3. Limite utilizado e disponível de cada cartão.
    const cardBalances: CardBalance[] = cards.map((card) => {
      const cardInvoices = invoices.filter(
        (invoice) => invoice.credit_card_id === card.id
      );

      const used = cardInvoices.reduce(
        (total, invoice) =>
          total + (invoiceRemaining.get(invoice.id) || 0),
        0
      );

      const creditLimit = Number(card.credit_limit || 0);

      return {
        ...card,
        used,
        available: card.is_active
          ? Math.max(0, creditLimit - used)
          : 0,
      };
    });

    const totalCreditLimit = cardBalances
      .filter((card) => card.is_active)
      .reduce(
        (total, card) => total + Number(card.credit_limit),
        0
      );

    const totalCreditUsed = cardBalances.reduce(
      (total, card) => total + card.used,
      0
    );

    const totalAvailableCredit = cardBalances.reduce(
      (total, card) => total + card.available,
      0
    );

    // 4. Entradas e despesas do mês atual.
    const monthPrefix = currentMonthPrefix();

    const monthTransactions = transactions.filter((transaction) =>
      transaction.transaction_date.startsWith(monthPrefix)
    );

    const monthIncome = monthTransactions
      .filter(
        (transaction) =>
          transaction.transaction_type === "entrada" &&
          transaction.category !== "transferencia"
      )
      .reduce(
        (total, transaction) => total + Number(transaction.amount),
        0
      );

    const settlementCategories = [
      "transferencia",
      "pagamento_fatura",
      "pagamento_emprestimo",
    ];

    const monthExpenses = monthTransactions
      .filter(
        (transaction) =>
          transaction.transaction_type === "saida" &&
          !settlementCategories.includes(transaction.category || "")
      )
      .reduce(
        (total, transaction) => total + Number(transaction.amount),
        0
      );

    // 5. Compromissos com vencimento no próximo mês.
    const { start, end } = getNextMonthRange();

    const nextMonthInvoices: UpcomingInvoice[] = invoices
      .filter(
        (invoice) =>
          invoice.due_date >= start &&
          invoice.due_date <= end &&
          (invoiceRemaining.get(invoice.id) || 0) > 0
      )
      .map((invoice) => {
        const card = cards.find(
          (item) => item.id === invoice.credit_card_id
        );

        return {
          id: invoice.id,
          cardName: card?.name || "Cartão",
          dueDate: invoice.due_date,
          remaining: invoiceRemaining.get(invoice.id) || 0,
        };
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

    const nextMonthLoanInstallments: UpcomingLoanInstallment[] =
      installments
        .filter(
          (installment) =>
            installment.due_date >= start &&
            installment.due_date <= end
        )
        .map((installment) => {
          const loan = loans.find(
            (item) => item.id === installment.loan_id
          );

          return {
            id: installment.id,
            loanName: loan?.name || "Empréstimo",
            creditor: loan?.creditor || null,
            installmentNumber: installment.installment_number,
            amount: Number(installment.amount),
            dueDate: installment.due_date,
          };
        })
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

    const invoiceTotal = nextMonthInvoices.reduce(
      (total, invoice) => total + invoice.remaining,
      0
    );

    const loanInstallmentsTotal = nextMonthLoanInstallments.reduce(
      (total, installment) => total + installment.amount,
      0
    );

    setSummary({
      accounts: accountBalances,
      cards: cardBalances,
      cashBalance,
      totalCreditLimit,
      totalCreditUsed,
      totalAvailableCredit,
      purchasingPower: cashBalance + totalAvailableCredit,
      monthIncome,
      monthExpenses,
      nextMonthInvoices,
      nextMonthLoanInstallments,
      nextMonthTotal: invoiceTotal + loanInstallmentsTotal,
    });

    setLoading(false);
  }, []);

  useEffect(() => {
    loadSummary();

    const handleFinanceUpdate = () => {
      loadSummary();
    };

    const handleWindowFocus = () => {
      loadSummary();
    };

    window.addEventListener(
      FINANCE_DATA_CHANGED_EVENT,
      handleFinanceUpdate
    );

    window.addEventListener("focus", handleWindowFocus);

    return () => {
      window.removeEventListener(
        FINANCE_DATA_CHANGED_EVENT,
        handleFinanceUpdate
      );

      window.removeEventListener("focus", handleWindowFocus);
    };
  }, [loadSummary]);

  return {
    ...summary,
    loading,
    error,
    refresh: loadSummary,
  };
}
