
import { useEffect, useMemo, useState, FormEvent } from "react";
import { supabase } from "../integrations/supabase/client";

type Customer = {
  id: number;
  name: string | null;
  phone: string | null;
};

type Debt = {
  id: number;
  business_id: number;
  customer_id: number;
  description: string | null;
  original_amount: number;
  amount_paid: number;
  balance: number;
  due_date: string | null;
  promised_payment_date: string | null;
  status: string | null;
  collection_stage: string;
  created_at: string;
};

type Reminder = {
  id: number;
  debt_id: number;
  scheduled_for: string;
  status: string;
  channel: string | null;
  message: string | null;
  is_active: boolean;
};

type Props = {
  businessId: number;
  onDebtsChanged?: () => void;
};

const money = (value: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  }).format(value || 0);

export default function DebtsPage({
  businessId,
  onDebtsChanged,
}: Props) {
  const [debts, setDebts] = useState<Debt[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [showDebtForm, setShowDebtForm] = useState(false);
  const [selectedDebt, setSelectedDebt] = useState<Debt | null>(null);

  const [customerId, setCustomerId] = useState("");
  const [description, setDescription] = useState("");
  const [originalAmount, setOriginalAmount] = useState("");
  const [dueDate, setDueDate] = useState("");

  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [paymentReference, setPaymentReference] = useState("");

  const [reminderDate, setReminderDate] = useState("");
  const [reminderMessage, setReminderMessage] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const db = supabase as any;

      const [debtResult, customerResult] = await Promise.all([
        db.from("debts")
          .select("*")
          .eq("business_id", businessId)
          .order("created_at", { ascending: false }),

        db.from("customers")
          .select("id, name, phone")
          .eq("business_id", businessId)
          .order("name", { ascending: true }),
      ]);

      if (debtResult.error) throw debtResult.error;
      if (customerResult.error) throw customerResult.error;

      const debtRows = debtResult.data || [];
      setDebts(debtRows);
      setCustomers(customerResult.data || []);

      if (debtRows.length > 0) {
        const debtIds = debtRows.map((debt: Debt) => debt.id);

        const reminderResult = await db
          .from("debt_reminders")
          .select("*")
          .in("debt_id", debtIds)
          .order("scheduled_for", { ascending: true });

        if (reminderResult.error) throw reminderResult.error;
        setReminders(reminderResult.data || []);
      } else {
        setReminders([]);
      }
    } catch (err: any) {
      setError(err.message || "Could not load debts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [businessId]);

  const customerName = (id: number) =>
    customers.find((customer) => customer.id === id)?.name ||
    "Unknown customer";

  const totals = useMemo(() => {
    const openDebts = debts.filter(
      (debt) => Number(debt.balance) > 0
    );

    const overdueDebts = openDebts.filter(
      (debt) =>
        debt.due_date &&
        new Date(debt.due_date + "T00:00:00") < new Date(
          new Date().toDateString()
        )
    );

    return {
      total: debts.reduce(
        (sum, debt) => sum + Number(debt.original_amount || 0),
        0
      ),
      collected: debts.reduce(
        (sum, debt) => sum + Number(debt.amount_paid || 0),
        0
      ),
      outstanding: openDebts.reduce(
        (sum, debt) => sum + Number(debt.balance || 0),
        0
      ),
      overdue: overdueDebts.reduce(
        (sum, debt) => sum + Number(debt.balance || 0),
        0
      ),
      overdueCount: overdueDebts.length,
    };
  }, [debts]);

  const filteredDebts = debts.filter((debt) => {
    const name = customerName(debt.customer_id).toLowerCase();
    const descriptionText = (debt.description || "").toLowerCase();
    const matchesSearch =
      name.includes(search.toLowerCase()) ||
      descriptionText.includes(search.toLowerCase());

    const isOverdue =
      Number(debt.balance) > 0 &&
      !!debt.due_date &&
      new Date(debt.due_date + "T00:00:00") <
        new Date(new Date().toDateString());

    if (!matchesSearch) return false;
    if (filter === "open") return Number(debt.balance) > 0;
    if (filter === "paid") return Number(debt.balance) <= 0;
    if (filter === "overdue") return isOverdue;
    return true;
  });

  const resetDebtForm = () => {
    setCustomerId("");
    setDescription("");
    setOriginalAmount("");
    setDueDate("");
  };

  const createDebt = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const amount = Number(originalAmount);

    if (!customerId || !amount || amount <= 0) {
      setError("Select a customer and enter a valid debt amount.");
      return;
    }

    setSaving(true);

    try {
      const { error: insertError } = await (supabase as any)
        .from("debts")
        .insert({
          business_id: businessId,
          customer_id: Number(customerId),
          description: description.trim() || null,
          original_amount: amount,
          amount_paid: 0,
          balance: amount,
          due_date: dueDate || null,
          status: "open",
          collection_stage: "normal",
        });

      if (insertError) throw insertError;

      setSuccess("Customer debt recorded successfully.");
      setShowDebtForm(false);
      resetDebtForm();
      await loadData();
      onDebtsChanged?.();
    } catch (err: any) {
      setError(err.message || "Could not create debt.");
    } finally {
      setSaving(false);
    }
  };

  const recordPayment = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedDebt) return;

    setError("");
    setSuccess("");

    const amount = Number(paymentAmount);

    if (!amount || amount <= 0) {
      setError("Enter a valid payment amount.");
      return;
    }

    if (amount > Number(selectedDebt.balance)) {
      setError("Payment cannot be greater than the outstanding balance.");
      return;
    }

    setSaving(true);

    try {
      const { error: paymentError } = await (supabase as any)
        .from("payments")
        .insert({
          debt_id: selectedDebt.id,
          amount,
          payment_method: paymentMethod,
          reference: paymentReference.trim() || null,
        });

      if (paymentError) throw paymentError;

      setSuccess("Payment recorded successfully.");
      setSelectedDebt(null);
      setPaymentAmount("");
      setPaymentReference("");
      await loadData();
      onDebtsChanged?.();
    } catch (err: any) {
      setError(err.message || "Could not record payment.");
    } finally {
      setSaving(false);
    }
  };

  const scheduleReminder = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedDebt) return;

    setError("");
    setSuccess("");

    if (!reminderDate) {
      setError("Choose a reminder date and time.");
      return;
    }

    const scheduledDate = new Date(reminderDate);

    if (Number.isNaN(scheduledDate.getTime()) ||
        scheduledDate <= new Date()) {
      setError("Choose a future reminder date and time.");
      return;
    }

    setSaving(true);

    try {
      const { error: reminderError } = await (supabase as any)
        .from("debt_reminders")
        .insert({
          debt_id: selectedDebt.id,
          scheduled_for: scheduledDate.toISOString(),
          status: "scheduled",
          channel: "manual",
          message: reminderMessage.trim() || null,
          reminder_type: "custom",
          is_active: true,
        });

      if (reminderError) throw reminderError;

      setSuccess("Reminder scheduled successfully.");
      setReminderDate("");
      setReminderMessage("");
      await loadData();
    } catch (err: any) {
      setError(err.message || "Could not schedule reminder.");
    } finally {
      setSaving(false);
    }
  };

  const cancelReminder = async (reminderId: number) => {
    setError("");
    setSuccess("");

    const { error: updateError } = await (supabase as any)
      .from("debt_reminders")
      .update({
        status: "cancelled",
        is_active: false,
      })
      .eq("id", reminderId);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setSuccess("Reminder cancelled.");
    await loadData();
  };

  const overdue = (debt: Debt) =>
    Number(debt.balance) > 0 &&
    !!debt.due_date &&
    new Date(debt.due_date + "T00:00:00") <
      new Date(new Date().toDateString());

  const cardClass =
    "rounded-xl border border-gray-200 bg-white p-5 shadow-sm";
  const inputClass =
    "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500";
  const buttonClass =
    "rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50";

  return (
    <div className="space-y-6 text-gray-900">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Debts & Reminders</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage customer credit, collections and payment reminders.
          </p>
        </div>

        <button
          onClick={() => {
            setError("");
            setSuccess("");
            setShowDebtForm(!showDebtForm);
          }}
          className={buttonClass}
        >
          + Record customer debt
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className={cardClass}>
          <p className="text-sm text-gray-500">Total debt recorded</p>
          <p className="mt-2 text-xl font-bold">{money(totals.total)}</p>
        </div>
        <div className={cardClass}>
          <p className="text-sm text-gray-500">Payments collected</p>
          <p className="mt-2 text-xl font-bold text-green-600">
            {money(totals.collected)}
          </p>
        </div>
        <div className={cardClass}>
          <p className="text-sm text-gray-500">Outstanding balance</p>
          <p className="mt-2 text-xl font-bold text-orange-600">
            {money(totals.outstanding)}
          </p>
        </div>
        <div className={cardClass}>
          <p className="text-sm text-gray-500">Overdue debt</p>
          <p className="mt-2 text-xl font-bold text-red-600">
            {money(totals.overdue)}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            {totals.overdueCount} overdue records
          </p>
        </div>
      </div>

      {showDebtForm && (
        <form onSubmit={createDebt} className={`${cardClass} space-y-4`}>
          <h2 className="text-lg font-semibold">Record a new debt</h2>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1 text-sm">
              <span>Customer</span>
              <select
                className={inputClass}
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                required
              >
                <option value="">Select customer</option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name || "Unnamed customer"}
                    {customer.phone ? ` — ${customer.phone}` : ""}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-sm">
              <span>Debt amount (₦)</span>
              <input
                className={inputClass}
                type="number"
                min="0.01"
                step="0.01"
                value={originalAmount}
                onChange={(e) => setOriginalAmount(e.target.value)}
                required
              />
            </label>

            <label className="space-y-1 text-sm">
              <span>Description</span>
              <input
                className={inputClass}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What was purchased on credit?"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span>Due date</span>
              <input
                className={inputClass}
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            <button disabled={saving} className={buttonClass}>
              {saving ? "Saving..." : "Save debt"}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowDebtForm(false);
                resetDebtForm();
              }}
              className="rounded-lg border px-4 py-2 text-sm"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className={`${cardClass} space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Customer debt records</h2>
          <button
            onClick={loadData}
            className="rounded-lg border px-3 py-2 text-sm hover:bg-gray-50"
          >
            Refresh
          </button>
        </div>

        <div className="flex flex-wrap gap-3">
          <input
            className={`${inputClass} min-w-48 flex-1`}
            placeholder="Search customer or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            className={`${inputClass} w-auto min-w-36`}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All debts</option>
            <option value="open">Outstanding</option>
            <option value="overdue">Overdue</option>
            <option value="paid">Fully paid</option>
          </select>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-gray-500">
            Loading debt records...
          </p>
        ) : filteredDebts.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500">
            No debt records found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b text-xs uppercase text-gray-500">
                  <th className="p-3">Customer</th>
                  <th className="p-3">Original debt</th>
                  <th className="p-3">Paid</th>
                  <th className="p-3">Balance</th>
                  <th className="p-3">Due date</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredDebts.map((debt) => (
                  <tr key={debt.id} className="border-b last:border-0">
                    <td className="p-3">
                      <p className="font-medium">
                        {customerName(debt.customer_id)}
                      </p>
                      <p className="text-xs text-gray-500">
                        {debt.description || "Customer credit"}
                      </p>
                    </td>
                    <td className="p-3">{money(Number(debt.original_amount))}</td>
                    <td className="p-3 text-green-700">
                      {money(Number(debt.amount_paid))}
                    </td>
                    <td className="p-3 font-semibold">
                      {money(Number(debt.balance))}
                    </td>
                    <td className="p-3">
                      {debt.due_date || "Not set"}
                    </td>
                    <td className="p-3">
                      <span className={`rounded-full px-2 py-1 text-xs ${
                        Number(debt.balance) <= 0
                          ? "bg-green-100 text-green-700"
                          : overdue(debt)
                          ? "bg-red-100 text-red-700"
                          : "bg-orange-100 text-orange-700"
                      }`}>
                        {Number(debt.balance) <= 0
                          ? "Paid"
                          : overdue(debt)
                          ? "Overdue"
                          : "Outstanding"}
                      </span>
                    </td>
                    <td className="p-3">
                      <button
                        onClick={() => {
                          setSelectedDebt(debt);
                          setError("");
                          setSuccess("");
                        }}
                        className="rounded-lg border px-3 py-1.5 text-xs hover:bg-gray-50"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedDebt && (
        <div className={`${cardClass} space-y-5`}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">
                Manage debt — {customerName(selectedDebt.customer_id)}
              </h2>
              <p className="text-sm text-gray-500">
                Outstanding: {money(Number(selectedDebt.balance))}
              </p>
            </div>
            <button
              onClick={() => setSelectedDebt(null)}
              className="rounded-lg border px-3 py-1.5 text-sm"
            >
              Close
            </button>
          </div>

          {Number(selectedDebt.balance) > 0 && (
            <>
              <form onSubmit={recordPayment} className="space-y-3">
                <h3 className="font-semibold">Record a payment</h3>
                <div className="grid gap-3 md:grid-cols-3">
                  <input
                    className={inputClass}
                    type="number"
                    min="0.01"
                    step="0.01"
                    max={selectedDebt.balance}
                    placeholder="Payment amount"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    required
                  />
                  <select
                    className={inputClass}
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  >
                    <option value="cash">Cash</option>
                    <option value="transfer">Bank transfer</option>
                    <option value="pos">POS</option>
                    <option value="other">Other</option>
                  </select>
                  <input
                    className={inputClass}
                    placeholder="Payment reference (optional)"
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                  />
                </div>
                <button disabled={saving} className={buttonClass}>
                  {saving ? "Recording..." : "Record payment"}
                </button>
              </form>

              <div className="border-t pt-4">
                <form onSubmit={scheduleReminder} className="space-y-3">
                  <h3 className="font-semibold">Schedule a reminder</h3>
                  <div className="grid gap-3 md:grid-cols-2">
                    <input
                      className={inputClass}
                      type="datetime-local"
                      value={reminderDate}
                      onChange={(e) => setReminderDate(e.target.value)}
                      required
                    />
                    <input
                      className={inputClass}
                      placeholder="Reminder message (optional)"
                      value={reminderMessage}
                      onChange={(e) => setReminderMessage(e.target.value)}
                    />
                  </div>
                  <button disabled={saving} className="rounded-lg border border-blue-600 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50">
                    Schedule reminder
                  </button>
                </form>
              </div>
            </>
          )}

          <div className="border-t pt-4">
            <h3 className="mb-3 font-semibold">Scheduled reminders</h3>
            {reminders.filter((reminder) =>
              reminder.debt_id === selectedDebt.id
            ).length === 0 ? (
              <p className="text-sm text-gray-500">
                No reminders recorded for this debt.
              </p>
            ) : (
              <div className="space-y-2">
                {reminders
                  .filter((reminder) =>
                    reminder.debt_id === selectedDebt.id
                  )
                  .map((reminder) => (
                    <div
                      key={reminder.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-gray-50 p-3"
                    >
                      <div>
                        <p className="text-sm font-medium">
                          {new Date(reminder.scheduled_for).toLocaleString()}
                        </p>
                        <p className="text-xs text-gray-500">
                          {reminder.message || "Payment reminder"} · {reminder.status}
                        </p>
                      </div>
                      {reminder.is_active && (
                        <button
                          onClick={() => cancelReminder(reminder.id)}
                          className="text-xs font-medium text-red-600 hover:underline"
                        >
                          Cancel reminder
                        </button>
                      )}
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
