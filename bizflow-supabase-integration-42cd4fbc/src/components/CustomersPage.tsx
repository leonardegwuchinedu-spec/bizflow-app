
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../integrations/supabase/client";

type Customer = {
  id: number;
  name: string;
  phone: string | null;
  credit_limit: number;
};

type Props = {
  businessId: number;
  onCustomersChanged?: () => void;
};

export default function CustomersPage({
  businessId,
  onCustomersChanged,
}: Props) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [creditLimit, setCreditLimit] = useState("0");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadCustomers() {
    setLoading(true);
    setError("");

    const { data, error } = await (supabase as any)
      .from("customers")
      .select("id, name, phone, credit_limit")
      .eq("business_id", businessId)
      .order("name");

    if (error) {
      setError(error.message);
      setCustomers([]);
    } else {
      setCustomers(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    void loadCustomers();
  }, [businessId]);

  function resetForm() {
    setName("");
    setPhone("");
    setCreditLimit("0");
    setEditingId(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!name.trim()) {
      setError("Please enter the customer's name.");
      return;
    }

    const limit = Number(creditLimit);

    if (!Number.isFinite(limit) || limit < 0) {
      setError("Enter a valid credit limit.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    const customerData = {
      name: name.trim(),
      phone: phone.trim() || null,
      credit_limit: limit,
    };

    const result = editingId
      ? await (supabase as any)
          .from("customers")
          .update(customerData)
          .eq("id", editingId)
          .eq("business_id", businessId)
      : await (supabase as any)
          .from("customers")
          .insert({
            ...customerData,
            business_id: businessId,
          });

    if (result.error) {
      setError(result.error.message);
    } else {
      setSuccess(
        editingId
          ? "Customer updated successfully."
          : "Customer added successfully."
      );

      resetForm();
      await loadCustomers();
      onCustomersChanged?.();
    }

    setSaving(false);
  }

  function startEditing(customer: Customer) {
    setEditingId(customer.id);
    setName(customer.name);
    setPhone(customer.phone || "");
    setCreditLimit(String(customer.credit_limit ?? 0));
    setError("");
    setSuccess("");
  }

  const filteredCustomers = customers.filter((customer) =>
    `${customer.name} ${customer.phone || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const totalCreditLimit = customers.reduce(
    (total, customer) =>
      total + Number(customer.credit_limit || 0),
    0
  );

  const formatMoney = (amount: number) =>
    "₦" + amount.toLocaleString("en-NG", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const cardStyle = {
    background: "var(--card, #ffffff)",
    border: "1px solid var(--border, #e5e7eb)",
    borderRadius: 12,
    padding: 20,
  } as const;

  const inputStyle = {
    width: "100%",
    padding: "11px 12px",
    borderRadius: 8,
    border: "1px solid var(--border, #d1d5db)",
    background: "var(--background, #ffffff)",
    color: "var(--foreground, #111827)",
    boxSizing: "border-box" as const,
    fontSize: 14,
  };

  return (
    <div style={{ display: "grid", gap: 20 }}>
      <div>
        <h2 style={{ margin: 0 }}>Customers</h2>
        <p style={{ color: "var(--muted-foreground, #6b7280)" }}>
          Manage your customers and their credit limits.
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 14,
        }}
      >
        <div style={cardStyle}>
          <div style={{ color: "#6b7280", fontSize: 13 }}>
            Total customers
          </div>
          <h2>{customers.length}</h2>
        </div>

        <div style={cardStyle}>
          <div style={{ color: "#6b7280", fontSize: 13 }}>
            Combined credit limits
          </div>
          <h2>{formatMoney(totalCreditLimit)}</h2>
        </div>
      </div>

      <form onSubmit={handleSubmit} style={cardStyle}>
        <h3>{editingId ? "Edit customer" : "Add a customer"}</h3>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 14,
          }}
        >
          <label>
            <span>Customer name</span>
            <input
              style={inputStyle}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter customer name"
              required
            />
          </label>

          <label>
            <span>Phone number</span>
            <input
              style={inputStyle}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Enter phone number"
            />
          </label>

          <label>
            <span>Credit limit (₦)</span>
            <input
              style={inputStyle}
              type="number"
              min="0"
              step="0.01"
              value={creditLimit}
              onChange={(e) => setCreditLimit(e.target.value)}
            />
          </label>
        </div>

        <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
          <button type="submit" disabled={saving}>
            {saving
              ? "Saving..."
              : editingId
                ? "Update customer"
                : "Save customer"}
          </button>

          {editingId && (
            <button type="button" onClick={resetForm}>
              Cancel
            </button>
          )}
        </div>
      </form>

      {error && <p style={{ color: "#dc2626" }}>{error}</p>}
      {success && <p style={{ color: "#16a34a" }}>{success}</p>}

      <div style={cardStyle}>
        <h3>Customer directory</h3>

        <input
          style={inputStyle}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customers by name or phone..."
        />

        {loading ? (
          <p>Loading customers...</p>
        ) : filteredCustomers.length === 0 ? (
          <p>No customers found.</p>
        ) : (
          <div style={{ overflowX: "auto", marginTop: 16 }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th align="left">Name</th>
                  <th align="left">Phone</th>
                  <th align="left">Credit limit</th>
                  <th align="left">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.map((customer) => (
                  <tr key={customer.id}>
                    <td style={{ padding: 12 }}>{customer.name}</td>
                    <td style={{ padding: 12 }}>
                      {customer.phone || "—"}
                    </td>
                    <td style={{ padding: 12 }}>
                      {formatMoney(Number(customer.credit_limit || 0))}
                    </td>
                    <td style={{ padding: 12 }}>
                      <button
                        type="button"
                        onClick={() => startEditing(customer)}
                      >
                        Edit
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
