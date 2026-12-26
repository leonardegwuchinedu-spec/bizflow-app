import { useEffect, useState } from "react";
import { supabase } from "../integrations/supabase/client";

type Product = {
  id: number;
  name: string;
  category: string | null;
  selling_price: number;
  cost_price: number;
  stock_quantity: number;
  unit: string | null;
  status: string;
};

type Props = {
  businessId: number;
  onInventoryChanged?: () => void;
};

const money = (amount: number) =>
  "₦" + Number(amount || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function InventoryPage({
  businessId,
  onInventoryChanged,
}: Props) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const emptyForm = {
    name: "",
    category: "",
    selling_price: "",
    cost_price: "",
    stock_quantity: "",
    unit: "piece",
  };

  const [form, setForm] = useState(emptyForm);

  async function loadProducts() {
    setLoading(true);
    setError("");

    const { data, error: loadError } = await (supabase as any)
      .from("products")
      .select(
        "id, name, category, selling_price, cost_price, stock_quantity, unit, status"
      )
      .eq("business_id", businessId)
      .order("created_at", { ascending: false });

    if (loadError) {
      setError(loadError.message);
    } else {
      setProducts(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    void loadProducts();
  }, [businessId]);

  function updateField(field: string, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function startAdd() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  function startEdit(product: Product) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      category: product.category || "",
      selling_price: String(product.selling_price),
      cost_price: String(product.cost_price),
      stock_quantity: String(product.stock_quantity),
      unit: product.unit || "piece",
    });
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  async function saveProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.name.trim()) {
      setError("Please enter the product name.");
      return;
    }

    const sellingPrice = Number(form.selling_price);
    const costPrice = Number(form.cost_price);
    const stockQuantity = Number(form.stock_quantity);

    if (
      !Number.isFinite(sellingPrice) ||
      !Number.isFinite(costPrice) ||
      !Number.isFinite(stockQuantity) ||
      sellingPrice < 0 ||
      costPrice < 0 ||
      stockQuantity < 0
    ) {
      setError("Enter valid, non-negative prices and stock quantities.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    const productData = {
      name: form.name.trim(),
      category: form.category.trim() || null,
      selling_price: sellingPrice,
      cost_price: costPrice,
      stock_quantity: stockQuantity,
      unit: form.unit.trim() || null,
    };

    const result = editingId
      ? await (supabase as any)
          .from("products")
          .update(productData)
          .eq("id", editingId)
          .eq("business_id", businessId)
      : await (supabase as any)
          .from("products")
          .insert({
            ...productData,
            business_id: businessId,
            status: "active",
          });

    if (result.error) {
      setError(result.error.message);
    } else {
      setSuccess(
        editingId
          ? "Product updated successfully."
          : "Product added successfully."
      );
      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);
      await loadProducts();
      onInventoryChanged?.();
    }

    setSaving(false);
  }

  async function toggleStatus(product: Product) {
    const nextStatus =
      product.status === "active" ? "inactive" : "active";

    if (
      !window.confirm(
        `${nextStatus === "inactive" ? "Deactivate" : "Reactivate"} ${product.name}?`
      )
    ) {
      return;
    }

    setError("");
    setSuccess("");

    const { error: updateError } = await (supabase as any)
      .from("products")
      .update({ status: nextStatus })
      .eq("id", product.id)
      .eq("business_id", businessId);

    if (updateError) {
      setError(updateError.message);
    } else {
      setSuccess(`${product.name} is now ${nextStatus}.`);
      await loadProducts();
      onInventoryChanged?.();
    }
  }

  const filteredProducts = products.filter((product) =>
    `${product.name} ${product.category || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const activeProducts = products.filter(
    (product) => product.status === "active"
  );

  const lowStock = activeProducts.filter(
    (product) => Number(product.stock_quantity) <= 5
  );

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "12px",
    border: "1px solid #dfe5ee",
    borderRadius: 9,
    fontSize: 13,
    background: "#fff",
    color: "#17253d",
    boxSizing: "border-box",
  };

  return (
    <div>
      <style>{`
        .inv-card {
          background: #fff;
          border: 1px solid #e8edf4;
          border-radius: 15px;
          padding: 20px;
        }
        .inv-stats {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 15px;
          margin-bottom: 20px;
        }
        .inv-stat-label {
          color: #78879b;
          font-size: 12px;
        }
        .inv-stat-value {
          color: #17253d;
          font-size: 25px;
          font-weight: 800;
          margin-top: 9px;
        }
        .inv-btn {
          border: 0;
          border-radius: 9px;
          padding: 11px 15px;
          background: #2057a2;
          color: white;
          font-weight: 700;
          cursor: pointer;
        }
        .inv-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .inv-secondary {
          background: #edf2f8;
          color: #34445c;
        }
        .inv-table-wrap {
          overflow-x: auto;
        }
        .inv-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 650px;
        }
        .inv-table th {
          text-align: left;
          color: #8190a3;
          font-size: 11px;
          padding: 14px 10px;
          border-bottom: 1px solid #edf0f5;
        }
        .inv-table td {
          padding: 15px 10px;
          border-bottom: 1px solid #f0f2f6;
          font-size: 12px;
          color: #34445c;
        }
        .inv-status {
          padding: 5px 9px;
          border-radius: 20px;
          font-size: 10px;
          font-weight: 700;
        }
        .inv-active {
          background: #e5f7ef;
          color: #16794b;
        }
        .inv-inactive {
          background: #f0f1f4;
          color: #657184;
        }
        .inv-low {
          color: #bd6a19;
          font-weight: 700;
        }
        .inv-form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }
        .inv-field label {
          display: block;
          font-size: 12px;
          font-weight: 700;
          margin-bottom: 7px;
          color: #46566c;
        }
        @media (max-width: 700px) {
          .inv-stats {
            grid-template-columns: 1fr;
          }
          .inv-form-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 15,
          flexWrap: "wrap",
          marginBottom: 22,
        }}
      >
        <div>
          <div style={{ color: "#78879b", fontSize: 12 }}>
            PRODUCTS AND STOCK CONTROL
          </div>
          <h2 style={{ margin: "7px 0", fontSize: 27, color: "#17253d" }}>
            Inventory
          </h2>
          <p style={{ margin: 0, fontSize: 12, color: "#8190a3" }}>
            Manage your products, prices and available stock.
          </p>
        </div>

        <button className="inv-btn" onClick={startAdd}>
          + Add product
        </button>
      </div>

      {error && (
        <div
          style={{
            padding: 13,
            borderRadius: 9,
            marginBottom: 15,
            background: "#fff1f0",
            color: "#a33d35",
            fontSize: 12,
          }}
        >
          {error}
        </div>
      )}

      {success && (
        <div
          style={{
            padding: 13,
            borderRadius: 9,
            marginBottom: 15,
            background: "#eaf8f0",
            color: "#16794b",
            fontSize: 12,
          }}
        >
          {success}
        </div>
      )}

      <div className="inv-stats">
        <div className="inv-card">
          <div className="inv-stat-label">Total products</div>
          <div className="inv-stat-value">{products.length}</div>
        </div>

        <div className="inv-card">
          <div className="inv-stat-label">Active products</div>
          <div className="inv-stat-value">{activeProducts.length}</div>
        </div>

        <div className="inv-card">
          <div className="inv-stat-label">Low stock alerts</div>
          <div
            className="inv-stat-value"
            style={{
              color: lowStock.length ? "#bd6a19" : "#17253d",
            }}
          >
            {lowStock.length}
          </div>
        </div>
      </div>

      {lowStock.length > 0 && (
        <div
          className="inv-card"
          style={{
            marginBottom: 18,
            background: "#fffaf1",
            borderColor: "#f3dfb8",
          }}
        >
          <strong style={{ color: "#9a641c", fontSize: 13 }}>
            Low stock warning
          </strong>
          <p style={{ color: "#806b4b", fontSize: 12, marginBottom: 0 }}>
            {lowStock
              .map(
                (product) =>
                  `${product.name} (${product.stock_quantity})`
              )
              .join(", ")}
          </p>
        </div>
      )}

      {showForm && (
        <form
          className="inv-card"
          onSubmit={saveProduct}
          style={{ marginBottom: 20 }}
        >
          <h3 style={{ marginTop: 0, color: "#17253d" }}>
            {editingId ? "Edit product" : "Add a new product"}
          </h3>

          <div className="inv-form-grid">
            <div className="inv-field">
              <label>Product name *</label>
              <input
                style={inputStyle}
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
                placeholder="e.g. Cameroon pepper"
                required
              />
            </div>

            <div className="inv-field">
              <label>Category</label>
              <input
                style={inputStyle}
                value={form.category}
                onChange={(e) => updateField("category", e.target.value)}
                placeholder="e.g. Food items"
              />
            </div>

            <div className="inv-field">
              <label>Selling price (₦) *</label>
              <input
                style={inputStyle}
                type="number"
                min="0"
                step="0.01"
                value={form.selling_price}
                onChange={(e) =>
                  updateField("selling_price", e.target.value)
                }
                required
              />
            </div>

            <div className="inv-field">
              <label>Cost price (₦)</label>
              <input
                style={inputStyle}
                type="number"
                min="0"
                step="0.01"
                value={form.cost_price}
                onChange={(e) =>
                  updateField("cost_price", e.target.value)
                }
              />
            </div>

            <div className="inv-field">
              <label>Available quantity *</label>
              <input
                style={inputStyle}
                type="number"
                min="0"
                step="0.01"
                value={form.stock_quantity}
                onChange={(e) =>
                  updateField("stock_quantity", e.target.value)
                }
                required
              />
            </div>

            <div className="inv-field">
              <label>Unit</label>
              <input
                style={inputStyle}
                value={form.unit}
                onChange={(e) => updateField("unit", e.target.value)}
                placeholder="piece, bag, kg..."
              />
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
            <button className="inv-btn" type="submit" disabled={saving}>
              {saving
                ? "Saving..."
                : editingId
                  ? "Save changes"
                  : "Save product"}
            </button>

            <button
              className="inv-btn inv-secondary"
              type="button"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="inv-card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 16,
          }}
        >
          <h3 style={{ margin: 0, color: "#17253d", fontSize: 16 }}>
            Product list
          </h3>

          <input
            style={{ ...inputStyle, maxWidth: 280 }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
          />
        </div>

        {loading ? (
          <p style={{ color: "#8190a3", fontSize: 13 }}>
            Loading inventory...
          </p>
        ) : filteredProducts.length === 0 ? (
          <div style={{ textAlign: "center", padding: "35px 10px" }}>
            <div style={{ fontSize: 30 }}>▦</div>
            <strong
              style={{
                display: "block",
                marginTop: 10,
                color: "#34445c",
              }}
            >
              {search ? "No matching products" : "Your inventory is empty"}
            </strong>
            <p style={{ color: "#8190a3", fontSize: 12 }}>
              Add your first product to start managing your stock.
            </p>
          </div>
        ) : (
          <div className="inv-table-wrap">
            <table className="inv-table">
              <thead>
                <tr>
                  <th>PRODUCT</th>
                  <th>SELLING PRICE</th>
                  <th>COST PRICE</th>
                  <th>STOCK</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {filteredProducts.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <strong style={{ color: "#17253d" }}>
                        {product.name}
                      </strong>
                      <div
                        style={{
                          color: "#8b98aa",
                          fontSize: 10,
                          marginTop: 4,
                        }}
                      >
                        {product.category || "Uncategorised"}
                      </div>
                    </td>

                    <td>{money(product.selling_price)}</td>
                    <td>{money(product.cost_price)}</td>

                    <td
                      className={
                        Number(product.stock_quantity) <= 5
                          ? "inv-low"
                          : ""
                      }
                    >
                      {product.stock_quantity} {product.unit || ""}
                    </td>

                    <td>
                      <span
                        className={`inv-status ${
                          product.status === "active"
                            ? "inv-active"
                            : "inv-inactive"
                        }`}
                      >
                        {product.status}
                      </span>
                    </td>

                    <td>
                      <div
                        style={{
                          display: "flex",
                          gap: 7,
                          flexWrap: "wrap",
                        }}
                      >
                        <button
                          className="inv-btn inv-secondary"
                          onClick={() => startEdit(product)}
                        >
                          Edit
                        </button>

                        <button
                          className="inv-btn inv-secondary"
                          onClick={() => void toggleStatus(product)}
                        >
                          {product.status === "active"
                            ? "Deactivate"
                            : "Activate"}
                        </button>
                      </div>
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
