
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface ExpensesPageProps {
  businessId: number | string;
}

interface Expense {
  id: number;
  amount: number;
  category: string;
  description: string | null;
  expense_date: string;
  payment_method: string | null;
  reference: string | null;
  notes: string | null;
  created_at: string;
}

const categories = [
  "Rent",
  "Staff Salary",
  "Transportation",
  "Utilities",
  "Stock Purchase",
  "Fuel",
  "Maintenance",
  "Marketing",
  "Feeding",
  "Other",
];

const paymentMethods = ["Cash", "Transfer", "Card", "Other"];

const money = (value: number) =>
  "₦" + value.toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function ExpensesPage({ businessId }: ExpensesPageProps) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState("all");
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    amount: "",
    category: "",
    description: "",
    expense_date: new Date().toISOString().slice(0, 10),
    payment_method: "Cash",
    reference: "",
    notes: "",
  });

  async function loadExpenses() {
    setLoading(true);
    setError("");

    const { data, error } = await (supabase as any)
      .from("expenses")
      .select("*")
      .eq("business_id", businessId)
      .order("expense_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
      setExpenses([]);
    } else {
      setExpenses((data || []) as Expense[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    if (businessId) loadExpenses();
  }, [businessId]);

  async function addExpense(e: React.FormEvent) {
    e.preventDefault();

    const amount = Number(form.amount);

    if (!amount || amount <= 0 || !form.category) {
      setError("Enter a valid amount and select a category.");
      return;
    }

    setSaving(true);
    setError("");

    const { error } = await (supabase as any)
      .from("expenses")
      .insert({
        business_id: businessId,
        amount,
        category: form.category,
        description: form.description.trim() || null,
        expense_date: form.expense_date,
        payment_method: form.payment_method,
        reference: form.reference.trim() || null,
        notes: form.notes.trim() || null,
      });

    setSaving(false);

    if (error) {
      setError(error.message);
      return;
    }

    setForm({
      amount: "",
      category: "",
      description: "",
      expense_date: new Date().toISOString().slice(0, 10),
      payment_method: "Cash",
      reference: "",
      notes: "",
    });

    setShowForm(false);
    await loadExpenses();
  }

  async function deleteExpense(id: number) {
    if (!window.confirm("Are you sure you want to delete this expense?")) {
      return;
    }

    const { error } = await (supabase as any)
      .from("expenses")
      .delete()
      .eq("id", id)
      .eq("business_id", businessId);

    if (error) {
      setError(error.message);
      return;
    }

    await loadExpenses();
  }

  const filteredExpenses = useMemo(() => {
    const now = new Date();

    return expenses.filter((expense) => {
      const date = new Date(expense.expense_date + "T00:00:00");

      let matchesPeriod = true;

      if (period === "today") {
        matchesPeriod =
          expense.expense_date === new Date().toISOString().slice(0, 10);
      } else if (period === "week") {
        const start = new Date(now);
        start.setDate(now.getDate() - 7);
        start.setHours(0, 0, 0, 0);
        matchesPeriod = date >= start;
      } else if (period === "month") {
        matchesPeriod =
          date.getMonth() === now.getMonth() &&
          date.getFullYear() === now.getFullYear();
      }

      const searchText =
        `${expense.category} ${expense.description || ""} ${expense.reference || ""}`.toLowerCase();

      return matchesPeriod && searchText.includes(search.toLowerCase());
    });
  }, [expenses, period, search]);

  const totalExpenses = filteredExpenses.reduce(
    (sum, expense) => sum + Number(expense.amount || 0),
    0
  );

  const categoryTotals = filteredExpenses.reduce(
    (result: Record<string, number>, expense) => {
      result[expense.category] =
        (result[expense.category] || 0) + Number(expense.amount || 0);
      return result;
    },
    {}
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Expenses</h1>
          <p className="text-sm text-muted-foreground">
            Record and monitor your business spending.
          </p>
        </div>

        <button
          onClick={() => setShowForm(!showForm)}
          className="rounded-lg bg-primary px-4 py-2 text-primary-foreground"
        >
          {showForm ? "Close Form" : "+ Add Expense"}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">
            Total Expenses
          </p>
          <p className="mt-2 text-2xl font-bold">{money(totalExpenses)}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Based on the selected period
          </p>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">
            Expense Records
          </p>
          <p className="mt-2 text-2xl font-bold">
            {filteredExpenses.length}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Records in this period
          </p>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={addExpense}
          className="space-y-4 rounded-xl border bg-card p-5"
        >
          <h2 className="text-lg font-semibold">Record New Expense</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1 text-sm">
              <span>Amount (₦) *</span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={form.amount}
                onChange={(e) =>
                  setForm({ ...form, amount: e.target.value })
                }
                className="w-full rounded-lg border bg-background p-2"
                placeholder="Enter amount"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span>Category *</span>
              <select
                required
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value })
                }
                className="w-full rounded-lg border bg-background p-2"
              >
                <option value="">Select category</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-sm">
              <span>Description</span>
              <input
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                className="w-full rounded-lg border bg-background p-2"
                placeholder="What was the expense for?"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span>Expense Date *</span>
              <input
                type="date"
                required
                value={form.expense_date}
                onChange={(e) =>
                  setForm({ ...form, expense_date: e.target.value })
                }
                className="w-full rounded-lg border bg-background p-2"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span>Payment Method</span>
              <select
                value={form.payment_method}
                onChange={(e) =>
                  setForm({ ...form, payment_method: e.target.value })
                }
                className="w-full rounded-lg border bg-background p-2"
              >
                {paymentMethods.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-sm">
              <span>Reference</span>
              <input
                value={form.reference}
                onChange={(e) =>
                  setForm({ ...form, reference: e.target.value })
                }
                className="w-full rounded-lg border bg-background p-2"
                placeholder="Optional transaction reference"
              />
            </label>

            <label className="space-y-1 text-sm sm:col-span-2">
              <span>Additional Notes</span>
              <textarea
                value={form.notes}
                onChange={(e) =>
                  setForm({ ...form, notes: e.target.value })
                }
                className="w-full rounded-lg border bg-background p-2"
                rows={3}
                placeholder="Add any extra information..."
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-primary px-5 py-2 text-primary-foreground disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Expense"}
          </button>
        </form>
      )}

      <div className="flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search expenses..."
          className="min-w-48 flex-1 rounded-lg border bg-background p-2"
        />

        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="rounded-lg border bg-background p-2"
        >
          <option value="all">All Time</option>
          <option value="today">Today</option>
          <option value="week">Last 7 Days</option>
          <option value="month">This Month</option>
        </select>
      </div>

      <div className="rounded-xl border bg-card p-5">
        <h2 className="mb-4 text-lg font-semibold">
          Spending by Category
        </h2>

        {Object.keys(categoryTotals).length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No expenses for this period.
          </p>
        ) : (
          <div className="space-y-3">
            {Object.entries(categoryTotals)
              .sort((a, b) => b[1] - a[1])
              .map(([category, amount]) => (
                <div key={category}>
                  <div className="mb-1 flex justify-between gap-3 text-sm">
                    <span>{category}</span>
                    <strong>{money(amount)}</strong>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{
                        width: `${totalExpenses ? (amount / totalExpenses) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="border-b p-5">
          <h2 className="text-lg font-semibold">Expense History</h2>
        </div>

        {loading ? (
          <p className="p-5 text-sm text-muted-foreground">
            Loading expenses...
          </p>
        ) : filteredExpenses.length === 0 ? (
          <p className="p-5 text-sm text-muted-foreground">
            No expense records found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Description</th>
                  <th className="p-3">Method</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredExpenses.map((expense) => (
                  <tr key={expense.id} className="border-t">
                    <td className="whitespace-nowrap p-3">
                      {expense.expense_date}
                    </td>
                    <td className="p-3">{expense.category}</td>
                    <td className="p-3">
                      {expense.description || "—"}
                    </td>
                    <td className="p-3">
                      {expense.payment_method || "—"}
                    </td>
                    <td className="whitespace-nowrap p-3 font-semibold">
                      {money(Number(expense.amount))}
                    </td>
                    <td className="p-3">
                      <button
                        onClick={() => deleteExpense(expense.id)}
                        className="text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
