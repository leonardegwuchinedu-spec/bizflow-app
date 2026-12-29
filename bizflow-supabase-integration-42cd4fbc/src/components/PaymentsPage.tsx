
import { useEffect, useMemo, useState } from "react";
import { supabase } from "../integrations/supabase/client";

type Debt = {
  id: number;
  business_id: number;
  customer_id: number;
  description: string | null;
};

type Customer = {
  id: number;
  name: string | null;
};

type Payment = {
  id: number;
  debt_id: number | null;
  amount: number | null;
  payment_method: string | null;
  reference: string | null;
  notes: string | null;
  created_at: string;
};

type Props = {
  businessId: number;
  onPaymentsChanged?: () => void;
};

const money = (value: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  }).format(value || 0);

export default function PaymentsPage({
  businessId,
}: Props) {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState("all");
  const [period, setPeriod] = useState("all");

  const loadPayments = async () => {
    setLoading(true);
    setError("");

    try {
      const db = supabase as any;

      const [debtResult, customerResult] = await Promise.all([
        db.from("debts")
          .select("id, business_id, customer_id, description")
          .eq("business_id", businessId),

        db.from("customers")
          .select("id, name")
          .eq("business_id", businessId),
      ]);

      if (debtResult.error) throw debtResult.error;
      if (customerResult.error) throw customerResult.error;

      const debtRows = debtResult.data || [];
      setDebts(debtRows);
      setCustomers(customerResult.data || []);

      if (debtRows.length === 0) {
        setPayments([]);
        return;
      }

      const debtIds = debtRows.map((debt: Debt) => debt.id);

      const paymentResult = await db
        .from("payments")
        .select("*")
        .in("debt_id", debtIds)
        .order("created_at", { ascending: false });

      if (paymentResult.error) throw paymentResult.error;

      setPayments(paymentResult.data || []);
    } catch (err: any) {
      setError(err.message || "Could not load payment records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayments();
  }, [businessId]);

  const getDebt = (debtId: number | null) =>
    debts.find((debt) => debt.id === debtId);

  const getCustomerName = (debtId: number | null) => {
    const debt = getDebt(debtId);
    if (!debt) return "Unknown customer";

    return customers.find(
      (customer) => customer.id === debt.customer_id
    )?.name || "Unknown customer";
  };

  const filteredPayments = useMemo(() => {
    const now = new Date();

    return payments.filter((payment) => {
      const customer = getCustomerName(payment.debt_id).toLowerCase();
      const reference = (payment.reference || "").toLowerCase();
      const matchesSearch =
        customer.includes(search.toLowerCase()) ||
        reference.includes(search.toLowerCase());

      const matchesMethod =
        methodFilter === "all" ||
        payment.payment_method === methodFilter;

      const paymentDate = new Date(payment.created_at);
      let matchesPeriod = true;

      if (period === "today") {
        matchesPeriod =
          paymentDate.toDateString() === now.toDateString();
      } else if (period === "week") {
        const start = new Date(now);
        start.setDate(now.getDate() - 7);
        matchesPeriod = paymentDate >= start;
      } else if (period === "month") {
        matchesPeriod =
          paymentDate.getMonth() === now.getMonth() &&
          paymentDate.getFullYear() === now.getFullYear();
      }

      return matchesSearch && matchesMethod && matchesPeriod;
    });
  }, [payments, debts, customers, search, methodFilter, period]);

  const totalCollected = filteredPayments.reduce(
    (sum, payment) => sum + Number(payment.amount || 0),
    0
  );

  const totalTransactions = filteredPayments.length;

  const methodTotals = filteredPayments.reduce(
    (result, payment) => {
      const method = payment.payment_method || "other";
      result[method] = (result[method] || 0) +
        Number(payment.amount || 0);
      return result;
    },
    {} as Record<string, number>
  );

  const cardClass =
    "rounded-xl border border-gray-200 bg-white p-5 shadow-sm";

  const inputClass =
    "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500";

  const methodLabel = (method: string | null) => {
    const labels: Record<string, string> = {
      cash: "Cash",
      transfer: "Bank transfer",
      pos: "POS",
      other: "Other",
    };

    return labels[method || "other"] || method || "Other";
  };

  return (
    <div className="space-y-6 text-gray-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Payments</h1>
          <p className="mt-1 text-sm text-gray-500">
            Monitor customer payments and collection history.
          </p>
        </div>

        <button
          onClick={loadPayments}
          className="rounded-lg border px-4 py-2 text-sm hover:bg-gray-50"
        >
          Refresh payments
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className={cardClass}>
          <p className="text-sm text-gray-500">
            Amount collected
          </p>
          <p className="mt-2 text-2xl font-bold text-green-600">
            {money(totalCollected)}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Based on the selected filters
          </p>
        </div>

        <div className={cardClass}>
          <p className="text-sm text-gray-500">
            Number of transactions
          </p>
          <p className="mt-2 text-2xl font-bold">
            {totalTransactions}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Recorded customer payments
          </p>
        </div>
      </div>

      <div className={`${cardClass} space-y-4`}>
        <h2 className="text-lg font-semibold">
          Payment breakdown
        </h2>

        {Object.keys(methodTotals).length === 0 ? (
          <p className="text-sm text-gray-500">
            No payment breakdown available for this period.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Object.entries(methodTotals).map(([method, amount]) => (
              <div key={method} className="rounded-lg bg-gray-50 p-4">
                <p className="text-sm text-gray-500">
                  {methodLabel(method)}
                </p>
                <p className="mt-1 font-semibold">
                  {money(amount)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className={`${cardClass} space-y-4`}>
        <h2 className="text-lg font-semibold">
          Payment history
        </h2>

        <div className="grid gap-3 md:grid-cols-3">
          <input
            className={inputClass}
            placeholder="Search customer or reference..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            className={inputClass}
            value={methodFilter}
            onChange={(event) => setMethodFilter(event.target.value)}
          >
            <option value="all">All payment methods</option>
            <option value="cash">Cash</option>
            <option value="transfer">Bank transfer</option>
            <option value="pos">POS</option>
            <option value="other">Other</option>
          </select>

          <select
            className={inputClass}
            value={period}
            onChange={(event) => setPeriod(event.target.value)}
          >
            <option value="all">All time</option>
            <option value="today">Today</option>
            <option value="week">Last 7 days</option>
            <option value="month">This month</option>
          </select>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-gray-500">
            Loading payments...
          </p>
        ) : filteredPayments.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500">
            No payments found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead>
                <tr className="border-b text-xs uppercase text-gray-500">
                  <th className="p-3">Customer</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Method</th>
                  <th className="p-3">Reference</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Notes</th>
                </tr>
              </thead>

              <tbody>
                {filteredPayments.map((payment) => (
                  <tr
                    key={payment.id}
                    className="border-b last:border-0"
                  >
                    <td className="p-3 font-medium">
                      {getCustomerName(payment.debt_id)}
                    </td>

                    <td className="p-3 font-semibold text-green-700">
                      {money(Number(payment.amount || 0))}
                    </td>

                    <td className="p-3">
                      {methodLabel(payment.payment_method)}
                    </td>

                    <td className="p-3">
                      {payment.reference || "—"}
                    </td>

                    <td className="p-3">
                      {new Date(payment.created_at).toLocaleString()}
                    </td>

                    <td className="p-3">
                      {payment.notes || "—"}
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
