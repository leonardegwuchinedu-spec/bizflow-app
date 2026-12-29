import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "../integrations/supabase/client";
import InventoryPage from "../components/InventoryPage";
import CustomersPage from "../components/CustomersPage";
import DebtsPage from "../components/DebtsPage";
import PaymentsPage from "../components/PaymentsPage";
import ExpensesPage from "../components/ExpensesPage";
import ReportsPage from "../components/ReportsPage";
import StaffBranchesPage from "../components/StaffBranchesPage";
import AIAdvisorPage from "../components/AIAdvisorPage";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Bizflow | Business Command Center" },
      {
        name: "description",
        content: "Your business. Your numbers. Your next move.",
      },
    ],
  }),
  component: BizflowDashboard,
});

const navItems = [
  { label: "Dashboard", icon: "◫" },
  { label: "Sales", icon: "↗" },
  { label: "Inventory", icon: "▦" },
  { label: "Customers", icon: "♙" },
  { label: "Debts & reminders", icon: "◷" },
  { label: "Payments", icon: "⇄" },
  { label: "Expenses", icon: "↘" },
  { label: "Reports & analytics", icon: "▥" },
  { label: "AI business advisor", icon: "✳" },
  { label: "Staff & branches", icon: "♧" },
];

const defaultMetrics = [
  {
    label: "Today's revenue",
    value: "₦0.00",
    note: "Loading sales...",
    icon: "↗",
    color: "#45D6B0",
  },
  {
    label: "Business expenses",
    value: "₦0.00",
    note: "Loading expenses...",
    icon: "↘",
    color: "#F0B66B",
  },
  {
    label: "Outstanding debts",
    value: "₦0.00",
    note: "Loading customer balances...",
    icon: "◷",
    color: "#E99B9B",
  },
  {
    label: "Products in stock",
    value: "0",
    note: "Loading inventory...",
    icon: "▦",
    color: "#8DAEFF",
  },
];

type Product = {
  id: number;
  name: string;
  selling_price: number;
  stock_quantity: number;
  unit: string | null;
  status: string;
};

type Customer = {
  id: number;
  name: string;
  phone: string | null;
  credit_limit: number;
};

type CartItem = {
  product: Product;
  quantity: number;
};

function money(amount: number) {
  return "₦" + amount.toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function BizflowDashboard() {
  const [active, setActive] = useState("Dashboard");
  const [period, setPeriod] = useState("7 days");
  const [userEmail, setUserEmail] = useState("");
  const [authChecking, setAuthChecking] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [dashboardMetrics, setDashboardMetrics] =
    useState(defaultMetrics);
  const [businessName, setBusinessName] = useState("My Business");
  const [businessId, setBusinessId] = useState<number | null>(null);
  const [dataError, setDataError] = useState("");
  const [dataLoading, setDataLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [posLoading, setPosLoading] = useState(false);
  const [posSaving, setPosSaving] = useState(false);
  const [posError, setPosError] = useState("");
  const [posSuccess, setPosSuccess] = useState("");
  const [searchProduct, setSearchProduct] = useState("");

  async function loadDashboard(userId: string) {
    setDataLoading(true);
    setDataError("");

    try {
      const { data: business, error: businessError } = await (
        supabase as any
      )
        .from("businesses")
        .select("id, business_name")
        .eq("owner_id", userId)
        .maybeSingle();

      if (businessError) {
        throw new Error(
          "Could not find your business: " + businessError.message
        );
      }

      if (!business) {
        throw new Error(
          "No business is linked to this account. Please check your business record."
        );
      }

      setBusinessId(Number(business.id));
      setBusinessName(business.business_name || "My Business");

      const id = business.id;
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const todayDate = today.toISOString().slice(0, 10);
      const tomorrowDate = tomorrow.toISOString().slice(0, 10);

      const [
        salesResult,
        expensesResult,
        debtsResult,
        productsResult,
      ] = await Promise.all([
        (supabase as any)
          .from("sales")
          .select("total_amount")
          .eq("business_id", id)
          .gte("created_at", today.toISOString())
          .lt("created_at", tomorrow.toISOString()),

        (supabase as any)
          .from("expenses")
          .select("amount")
          .eq("business_id", id)
          .gte("expense_date", todayDate)
          .lt("expense_date", tomorrowDate),

        (supabase as any)
          .from("debts")
          .select("balance")
          .eq("business_id", id)
          .gt("balance", 0),

        (supabase as any)
          .from("products")
          .select("id")
          .eq("business_id", id)
          .gt("stock_quantity", 0),
      ]);

      const results = [
        salesResult,
        expensesResult,
        debtsResult,
        productsResult,
      ];

      const errors = results.filter((result) => result.error);

      if (errors.length > 0) {
        throw new Error(
          errors.map((result) => result.error.message).join(" | ")
        );
      }

      const total = (rows: any[], field: string) =>
        rows.reduce(
          (sum, row) => sum + Number(row[field] || 0),
          0
        );

      setDashboardMetrics([
        {
          ...defaultMetrics[0],
          value: money(total(salesResult.data || [], "total_amount")),
          note: "Recorded sales today",
        },
        {
          ...defaultMetrics[1],
          value: money(total(expensesResult.data || [], "amount")),
          note: "Expenses recorded today",
        },
        {
          ...defaultMetrics[2],
          value: money(total(debtsResult.data || [], "balance")),
          note: "Unpaid customer balances",
        },
        {
          ...defaultMetrics[3],
          value: String((productsResult.data || []).length),
          note: "Products with available stock",
        },
      ]);
    } catch (error: any) {
      console.error("Bizflow dashboard error:", error);
      setDataError(
        error?.message || "Unable to load your business information."
      );
    } finally {
      setDataLoading(false);
    }
  }

  async function loadPosData() {
    if (!businessId) return;

    setPosLoading(true);
    setPosError("");

    try {
      const [productsResult, customersResult] = await Promise.all([
        (supabase as any)
          .from("products")
          .select("id, name, selling_price, stock_quantity, unit, status")
          .eq("business_id", businessId)
          .eq("status", "active")
          .gt("stock_quantity", 0)
          .order("name"),

        (supabase as any)
          .from("customers")
          .select("id, name, phone, credit_limit")
          .eq("business_id", businessId)
          .order("name"),
      ]);

      if (productsResult.error) {
        throw new Error(productsResult.error.message);
      }

      if (customersResult.error) {
        throw new Error(customersResult.error.message);
      }

      setProducts(productsResult.data || []);
      setCustomers(customersResult.data || []);
    } catch (error: any) {
      console.error("POS loading error:", error);
      setPosError(error?.message || "Could not load POS data.");
    } finally {
      setPosLoading(false);
    }
  }

  useEffect(() => {
    let mounted = true;

    async function checkSession() {
      const { data, error } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error || !data.session) {
        window.location.replace("/login");
        return;
      }

      setUserEmail(data.session.user.email ?? "");
      setAuthChecking(false);
      void loadDashboard(data.session.user.id);
    }

    void checkSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;

      if (!session) {
        window.location.replace("/login");
        return;
      }

      setUserEmail(session.user.email ?? "");
      setAuthChecking(false);
      void loadDashboard(session.user.id);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (active === "Sales" && businessId) {
      void loadPosData();
    }
  }, [active, businessId]);

  async function handleLogout() {
    setLoggingOut(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      setLoggingOut(false);
      alert("Unable to log out. Please try again.");
      return;
    }

    window.location.replace("/login");
  }

  function addToCart(product: Product) {
    setPosError("");
    setPosSuccess("");

    setCart((current) => {
      const existing = current.find(
        (item) => item.product.id === product.id
      );

      if (existing) {
        if (existing.quantity >= Number(product.stock_quantity)) {
          setPosError("You cannot sell more than the available stock.");
          return current;
        }

        return current.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...current, { product, quantity: 1 }];
    });
  }

  function changeQuantity(productId: number, amount: number) {
    setPosError("");
    setPosSuccess("");

    setCart((current) =>
      current
        .map((item) => {
          if (item.product.id !== productId) return item;

          const nextQuantity = item.quantity + amount;

          if (nextQuantity > Number(item.product.stock_quantity)) {
            setPosError("You cannot sell more than the available stock.");
            return item;
          }

          return { ...item, quantity: nextQuantity };
        })
        .filter((item) => item.quantity > 0)
    );
  }

  const cartTotal = cart.reduce(
    (sum, item) =>
      sum +
      Number(item.product.selling_price) * item.quantity,
    0
  );

  async function recordSale() {
    if (!businessId) {
      setPosError("Your business could not be identified.");
      return;
    }

    if (cart.length === 0) {
      setPosError("Add at least one product to the cart.");
      return;
    }

    setPosSaving(true);
    setPosError("");
    setPosSuccess("");

    try {
      const items = cart.map((item) => ({
        product_id: item.product.id,
        quantity: item.quantity,
      }));

      const customerId = selectedCustomerId
        ? Number(selectedCustomerId)
        : null;

      const { data: saleId, error } = await (supabase as any).rpc(
        "create_business_sale",
        {
          p_business_id: businessId,
          p_customer_id: customerId,
          p_items: items,
          p_amount_paid: cartTotal,
          p_payment_method: paymentMethod,
        }
      );

      if (error) {
        throw new Error(error.message);
      }

      setPosSuccess(
        `Sale #${saleId} recorded successfully. Total: ${money(cartTotal)}`
      );

      setCart([]);
      setSelectedCustomerId("");
      setSearchProduct("");

      await loadPosData();
      await loadDashboardForCurrentUser();
    } catch (error: any) {
      console.error("Sale recording error:", error);
      setPosError(
        error?.message || "The sale could not be recorded."
      );
    } finally {
      setPosSaving(false);
    }
  }

  async function loadDashboardForCurrentUser() {
    const { data } = await supabase.auth.getSession();

    if (data.session) {
      await loadDashboard(data.session.user.id);
    }
  }

  if (authChecking) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#f5f7fb",
          color: "#17253d",
          fontFamily: "Arial, sans-serif",
        }}
      >
        Checking your Bizflow account...
      </div>
    );
  }

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(searchProduct.toLowerCase())
  );

  return (
    <div className="bf-app">
      <style>{`*{box-sizing:border-box;}.bf-app{min-height:100vh;background:#f5f7fb;color:#17253d;font-family:Inter,Arial,sans-serif;}.bf-layout{display:flex;min-height:100vh;}.bf-sidebar{width:252px;flex-shrink:0;background:#101e33;color:#d6dfec;padding:25px 15px;display:flex;flex-direction:column;}.bf-brand{display:flex;align-items:center;gap:11px;padding:0 9px 32px;}.bf-logo{width:43px;height:43px;border-radius:14px;display:grid;place-items:center;background:linear-gradient(140deg,#69e4c3,#198fbc);color:#10243a;font-size:23px;font-weight:900;}.bf-brand-name{color:#fff;font-size:23px;font-weight:800;}.bf-brand-sub{color:#92a3bb;font-size:11px;margin-top:3px;}.bf-nav-title{font-size:10px;letter-spacing:1.6px;color:#71839d;padding:0 12px;margin:8px 0 12px;}.bf-nav{width:100%;display:flex;align-items:center;gap:13px;border:0;background:transparent;color:#b8c6d9;padding:12px 13px;border-radius:10px;text-align:left;font-size:13px;cursor:pointer;margin:3px 0;}.bf-nav:hover{background:#ffffff0c;color:#fff;}.bf-nav.active{background:linear-gradient(100deg,#2457a6,#214477);color:#fff;box-shadow:inset 3px 0 #61e0bd;}.bf-nav-icon{width:21px;text-align:center;font-size:18px;}.bf-sidebar-bottom{margin-top:auto;padding:17px 12px 0;}.bf-plan{border:1px solid #30415a;background:#172a43;padding:15px;border-radius:13px;}.bf-plan strong{display:block;color:#fff;font-size:12px;margin-bottom:7px;}.bf-plan p{color:#9bacc1;font-size:11px;line-height:1.6;margin:0;}.bf-main{flex:1;min-width:0;}.bf-topbar{min-height:72px;display:flex;align-items:center;justify-content:space-between;gap:15px;padding:12px 30px;background:#fff;border-bottom:1px solid #e8edf4;}.bf-search{max-width:480px;width:100%;padding:11px 14px;border:1px solid #e5eaf2;background:#f9fafc;border-radius:10px;color:#71819a;font-size:12px;}.bf-user{display:flex;align-items:center;gap:10px;min-width:0;}.bf-avatar{width:38px;height:38px;display:grid;place-items:center;border-radius:50%;background:#d9eee9;color:#1c6659;font-size:12px;font-weight:800;flex-shrink:0;}.bf-user-name{font-size:12px;font-weight:750;}.bf-user-sub{font-size:10px;color:#7e8ca1;margin-top:3px;}.bf-logout{border:1px solid #e6eaf0;background:#fff;color:#b33b3b;border-radius:9px;padding:10px 13px;font-size:12px;font-weight:700;cursor:pointer;}.bf-content{max-width:1600px;margin:auto;padding:31px 34px 45px;}.bf-heading{display:flex;justify-content:space-between;align-items:flex-end;gap:20px;margin-bottom:25px;}.bf-eyebrow{color:#71819a;font-size:12px;margin-bottom:8px;}.bf-title{margin:0;color:#14243b;font-size:32px;letter-spacing:-1.1px;font-weight:800;}.bf-subtitle{color:#7a899e;font-size:12px;margin-top:9px;}.bf-date{border:1px solid #e5eaf1;border-radius:11px;background:#fff;padding:12px 15px;color:#44556e;font-size:11px;}.bf-section-label{color:#8b98aa;font-size:10px;font-weight:800;letter-spacing:1.5px;margin:25px 0 13px;}.bf-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:15px;}.bf-card{background:#fff;border:1px solid #e8edf4;border-radius:15px;box-shadow:0 3px 12px #20395805;}.bf-metric{padding:19px;min-width:0;}.bf-metric-top{display:flex;justify-content:space-between;align-items:center;gap:8px;}.bf-metric-icon{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;font-size:19px;}.bf-metric-label{font-size:11px;color:#71819a;font-weight:600;}.bf-metric-value{font-size:25px;font-weight:800;letter-spacing:-.8px;margin:19px 0 7px;color:#17263d;}.bf-metric-note{font-size:10px;color:#8a98aa;}.bf-middle{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(300px,1fr);gap:16px;margin-top:17px;}.bf-panel{padding:22px;min-width:0;}.bf-panel-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;}.bf-panel-title{font-size:15px;font-weight:800;margin:0;color:#192940;}.bf-panel-sub{font-size:11px;color:#8996a8;margin-top:6px;}.bf-select{width:100%;border:1px solid #e6ebf2;background:#fff;color:#4d5e75;border-radius:9px;padding:11px;font-size:12px;}.bf-chart{height:165px;display:flex;align-items:flex-end;gap:12px;padding:18px 3px 0;}.bf-chart-col{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:9px;}.bf-bar{width:min(30px,80%);height:4px;background:linear-gradient(180deg,#51d4b5,#2a8fba);border-radius:6px;opacity:.65;}.bf-chart-label{color:#8a98aa;font-size:10px;}.bf-chart-note{border-top:1px solid #edf0f5;margin-top:15px;padding-top:13px;color:#98a3b2;font-size:10px;}.bf-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px;margin-top:19px;}.bf-action{border:1px solid #e7edf5;background:#fbfcfe;border-radius:11px;padding:14px 12px;display:flex;align-items:center;gap:11px;text-align:left;cursor:pointer;color:#1c2b42;}.bf-action-icon{flex-shrink:0;width:35px;height:35px;display:grid;place-items:center;border-radius:10px;background:#e1f5ef;color:#13856d;font-size:18px;}.bf-action strong{display:block;font-size:11px;}.bf-action small{display:block;color:#8a97a8;font-size:10px;margin-top:5px;}.bf-bottom{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:17px;}.bf-empty{text-align:center;padding:28px 10px 13px;color:#8b98aa;font-size:11px;}.bf-empty-symbol{font-size:24px;color:#b7c3d3;margin-bottom:8px;}.bf-empty strong{display:block;color:#52647c;font-size:12px;margin-bottom:6px;}.bf-link{border:0;background:transparent;color:#2673c8;cursor:pointer;font-size:11px;font-weight:700;}.bf-footer{text-align:center;padding:27px 0 0;color:#a0aaba;font-size:10px;}.pos-grid{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(300px,.85fr);gap:18px;align-items:start;}.pos-panel{background:#fff;border:1px solid #e8edf4;border-radius:15px;padding:20px;min-width:0;}.pos-panel h2{margin:0 0 7px;font-size:16px;}.pos-muted{color:#8290a3;font-size:11px;margin-bottom:17px;}.pos-search{width:100%;padding:12px;border:1px solid #e2e8f0;border-radius:9px;margin-bottom:14px;font-size:13px;}.pos-products{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px;}.pos-product{border:1px solid #e5eaf1;border-radius:11px;background:#fbfcfe;padding:14px;text-align:left;cursor:pointer;color:#17253d;}.pos-product:hover{border-color:#35b99b;background:#f3fbf8;}.pos-product strong{display:block;font-size:13px;margin-bottom:8px;}.pos-product span{display:block;font-size:12px;color:#198b70;font-weight:800;}.pos-product small{display:block;color:#8996a8;margin-top:7px;font-size:10px;}.pos-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:13px 0;border-bottom:1px solid #edf0f4;}.pos-row-name{font-size:12px;font-weight:750;}.pos-row-sub{font-size:10px;color:#8996a8;margin-top:5px;}.pos-quantity{display:flex;align-items:center;gap:9px;}.pos-quantity button{width:27px;height:27px;border:1px solid #e0e6ee;border-radius:7px;background:#fff;cursor:pointer;}.pos-total{display:flex;justify-content:space-between;align-items:center;margin:20px 0;font-size:13px;font-weight:800;}.pos-total strong{font-size:22px;color:#16896f;}.pos-submit{width:100%;padding:14px;border:0;border-radius:10px;background:#147e68;color:#fff;font-weight:800;cursor:pointer;}.pos-submit:disabled{opacity:.5;cursor:not-allowed;}.pos-message{padding:12px;border-radius:9px;font-size:12px;margin-bottom:14px;line-height:1.5;}.pos-error{background:#fff0ef;color:#a33d35;border:1px solid #f1d0cc;}.pos-success{background:#eaf8f2;color:#176e55;border:1px solid #c8eadb;}.pos-empty{text-align:center;padding:25px 8px;color:#8996a8;font-size:12px;}@media(max-width:1100px){.bf-sidebar{width:215px;}.bf-content{padding:25px 22px;}.bf-topbar{padding:12px 18px;}.bf-metrics{grid-template-columns:repeat(2,minmax(0,1fr));}}@media(max-width:850px){.pos-grid{grid-template-columns:1fr;}}@media(max-width:760px){.bf-layout{display:block;}.bf-sidebar{width:100%;padding:13px;}.bf-brand{padding-bottom:12px;}.bf-nav-title,.bf-sidebar-bottom{display:none;}.bf-nav{display:inline-flex;width:auto;padding:9px 10px;margin:2px;font-size:11px;}.bf-nav-icon{display:none;}.bf-topbar{padding:10px;flex-wrap:wrap;}.bf-search{max-width:100%;}.bf-content{padding:22px 13px;}.bf-heading{align-items:flex-start;flex-direction:column;}.bf-middle,.bf-bottom{grid-template-columns:1fr;}.bf-metrics{gap:9px;}.bf-metric{padding:13px;}.bf-metric-value{font-size:20px;}.bf-panel{padding:16px;}.pos-products{grid-template-columns:1fr 1fr;}}`}</style>      <div className="bf-layout">
        <aside className="bf-sidebar">
          <div className="bf-brand">
            <div className="bf-logo">B</div>
            <div>
              <div className="bf-brand-name">bizflow</div>
              <div className="bf-brand-sub">BUSINESS COMMAND CENTER</div>
            </div>
          </div>

          <div className="bf-nav-title">WORKSPACE</div>

          <nav>
            {navItems.map((item) => (
              <button
                key={item.label}
                className={`bf-nav ${active === item.label ? "active" : ""}`}
                onClick={() => setActive(item.label)}
              >
                <span className="bf-nav-icon">{item.icon}</span>
                {item.label}
              </button>
            ))}
          </nav>

          <div className="bf-sidebar-bottom">
            <div className="bf-plan">
              <strong>✦ Built for better business</strong>
              <p>
                See the numbers clearly. Make decisions confidently. Keep
                everything in flow.
              </p>
            </div>
          </div>
        </aside>

        <main className="bf-main">
          <header className="bf-topbar">
            <div className="bf-search">
              ⌕ &nbsp; Search products, customers, transactions...
            </div>

            <div className="bf-user">
              <div className="bf-avatar">BF</div>
              <div>
                <div className="bf-user-name">{businessName}</div>
                <div className="bf-user-sub">{userEmail}</div>
              </div>

              <button
                className="bf-logout"
                onClick={handleLogout}
                disabled={loggingOut}
              >
                {loggingOut ? "Logging out..." : "Log Out"}
              </button>
            </div>
          </header>

          <div className="bf-content">
            <section className="bf-heading">
              <div>
                <div className="bf-eyebrow">
                  {active === "Sales"
                    ? "POINT OF SALE"
                    : "YOUR BUSINESS AT A GLANCE"}
                </div>

                <h1 className="bf-title">
                  {active === "Dashboard"
                    ? "Your business. In control."
                    : active === "Sales"
                    ? "Record a sale"
                    : active}
                </h1>

                <div className="bf-subtitle">
                  {active === "Sales"
                    ? "Select products, build your cart and record a payment."
                    : "Welcome to Bizflow. Your next smart business decision starts here."}
                </div>
              </div>

              <div className="bf-date">◷ &nbsp; BUSINESS OVERVIEW</div>
            </section>

            {active === "Sales" ? (
              <>
                <div
                  className="pos-message"
                  style={{
                    background: "#fff9e9",
                    color: "#87631d",
                    border: "1px solid #f0e2b9",
                  }}
                >
                  Paid sales only for now. Credit sales will be enabled after
                  credit-limit protection is added.
                </div>

                {posError && (
                  <div className="pos-message pos-error">{posError}</div>
                )}

                {posSuccess && (
                  <div className="pos-message pos-success">{posSuccess}</div>
                )}

                <section className="pos-grid">
                  <div className="pos-panel">
                    <h2>Choose products</h2>
                    <div className="pos-muted">
                      Select a product to add it to this sale.
                    </div>

                    <input
                      className="pos-search"
                      placeholder="Search products..."
                      value={searchProduct}
                      onChange={(event) =>
                        setSearchProduct(event.target.value)
                      }
                    />

                    {posLoading ? (
                      <div className="pos-empty">
                        Loading your products...
                      </div>
                    ) : filteredProducts.length === 0 ? (
                      <div className="pos-empty">
                        No available products found. Add products to your
                        inventory first.
                      </div>
                    ) : (
                      <div className="pos-products">
                        {filteredProducts.map((product) => (
                          <button
                            className="pos-product"
                            key={product.id}
                            onClick={() => addToCart(product)}
                          >
                            <strong>{product.name}</strong>
                            <span>
                              {money(Number(product.selling_price))}
                            </span>
                            <small>
                              Stock: {product.stock_quantity}{" "}
                              {product.unit || ""}
                            </small>
                            <small>+ Add to sale</small>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pos-panel">
                    <h2>Current sale</h2>
                    <div className="pos-muted">
                      Review the items before recording payment.
                    </div>

                    {cart.length === 0 ? (
                      <div className="pos-empty">
                        Your cart is empty. Select a product to begin.
                      </div>
                    ) : (
                      cart.map((item) => (
                        <div className="pos-row" key={item.product.id}>
                          <div>
                            <div className="pos-row-name">
                              {item.product.name}
                            </div>
                            <div className="pos-row-sub">
                              {money(Number(item.product.selling_price))} each
                            </div>
                            <div className="pos-row-sub">
                              {money(
                                Number(item.product.selling_price) *
                                  item.quantity
                              )}
                            </div>
                          </div>

                          <div className="pos-quantity">
                            <button
                              onClick={() =>
                                changeQuantity(item.product.id, -1)
                              }
                              aria-label="Decrease quantity"
                            >
                              −
                            </button>

                            <strong>{item.quantity}</strong>

                            <button
                              onClick={() =>
                                changeQuantity(item.product.id, 1)
                              }
                              aria-label="Increase quantity"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      ))
                    )}

                    <div style={{ marginTop: 20 }}>
                      <label
                        style={{
                          display: "block",
                          fontSize: 11,
                          fontWeight: 700,
                          marginBottom: 8,
                        }}
                      >
                        Customer (optional)
                      </label>

                      <select
                        className="bf-select"
                        value={selectedCustomerId}
                        onChange={(event) =>
                          setSelectedCustomerId(event.target.value)
                        }
                      >
                        <option value="">Walk-in customer</option>

                        {customers.map((customer) => (
                          <option key={customer.id} value={customer.id}>
                            {customer.name}
                            {customer.phone ? ` — ${customer.phone}` : ""}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div style={{ marginTop: 15 }}>
                      <label
                        style={{
                          display: "block",
                          fontSize: 11,
                          fontWeight: 700,
                          marginBottom: 8,
                        }}
                      >
                        Payment method
                      </label>

                      <select
                        className="bf-select"
                        value={paymentMethod}
                        onChange={(event) =>
                          setPaymentMethod(event.target.value)
                        }
                      >
                        <option value="cash">Cash</option>
                        <option value="transfer">Bank transfer</option>
                        <option value="pos">POS</option>
                      </select>
                    </div>

                    <div className="pos-total">
                      <span>Total to pay</span>
                      <strong>{money(cartTotal)}</strong>
                    </div>

                    <button
                      className="pos-submit"
                      onClick={recordSale}
                      disabled={posSaving || cart.length === 0}
                    >
                      {posSaving ? "Recording sale..." : "Record paid sale"}
                    </button>
                  </div>
                </section>
              </>
            ) : active === "Inventory" && businessId ? (
              <InventoryPage
                businessId={businessId}
                onInventoryChanged={loadDashboardForCurrentUser}
              />
            ) : active === "Customers" && businessId ? (
              <CustomersPage
                businessId={businessId}
                onCustomersChanged={loadDashboardForCurrentUser}
              />
            ) : active === "Debts & reminders" && businessId ? (
              <DebtsPage
                businessId={businessId}
                onDebtsChanged={loadDashboardForCurrentUser}
              />
            ) : active === "Payments" && businessId ? (
              <PaymentsPage businessId={businessId} />
            ) : active === "Expenses" && businessId ? (
              <ExpensesPage businessId={businessId} />
            ) : active === "Reports & analytics" && businessId ? (
              <ReportsPage businessId={String(businessId)} />
            ) : active === "AI business advisor" && businessId ? (
              <AIAdvisorPage businessId={String(businessId)} />
            ) : active === "Staff & branches" && businessId ? (
              <StaffBranchesPage businessId={businessId} />
            ) : active === "Dashboard" ? (
              <>
                <div className="bf-section-label">BUSINESS PERFORMANCE</div>

                {dataError && (
                  <div
                    style={{
                      background: "#fff1f0",
                      border: "1px solid #f2ceca",
                      color: "#a33d35",
                      borderRadius: 10,
                      padding: 14,
                      fontSize: 12,
                      marginBottom: 16,
                    }}
                  >
                    <strong>Dashboard notice:</strong> {dataError}
                  </div>
                )}

                <section className="bf-metrics">
                  {dashboardMetrics.map((metric) => (
                    <div className="bf-card bf-metric" key={metric.label}>
                      <div className="bf-metric-top">
                        <span className="bf-metric-label">
                          {metric.label}
                        </span>

                        <span
                          className="bf-metric-icon"
                          style={{
                            background: `${metric.color}20`,
                            color: metric.color,
                          }}
                        >
                          {metric.icon}
                        </span>
                      </div>

                      <div className="bf-metric-value">
                        {dataLoading ? "..." : metric.value}
                      </div>

                      <div className="bf-metric-note">{metric.note}</div>
                    </div>
                  ))}
                </section>                <section className="bf-middle">
                  <div className="bf-card bf-panel">
                    <div className="bf-panel-head">
                      <div>
                        <h2 className="bf-panel-title">Revenue overview</h2>
                        <div className="bf-panel-sub">
                          Your business performance at a glance
                        </div>
                      </div>

                      <select
                        className="bf-select"
                        style={{ width: "auto" }}
                        value={period}
                        onChange={(event) => setPeriod(event.target.value)}
                      >
                        <option>7 days</option>
                        <option>30 days</option>
                        <option>90 days</option>
                      </select>
                    </div>

                    <div className="bf-chart">
                      {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
                        (day) => (
                          <div className="bf-chart-col" key={day}>
                            <div className="bf-bar" />
                            <span className="bf-chart-label">{day}</span>
                          </div>
                        )
                      )}
                    </div>

                    <div className="bf-chart-note">
                      Revenue chart will become active when sales history is
                      connected.
                    </div>
                  </div>

                  <div className="bf-card bf-panel">
                    <div className="bf-panel-head">
                      <div>
                        <h2 className="bf-panel-title">Quick actions</h2>
                        <div className="bf-panel-sub">
                          Get important business tasks done faster.
                        </div>
                      </div>
                    </div>

                    <div className="bf-actions">
                      {[
                        {
                          icon: "+",
                          title: "Record a sale",
                          subtitle: "Add a new transaction",
                          target: "Sales",
                        },
                        {
                          icon: "▦",
                          title: "Add a product",
                          subtitle: "Update your inventory",
                          target: "Inventory",
                        },
                        {
                          icon: "♙",
                          title: "Add a customer",
                          subtitle: "Save customer details",
                          target: "Customers",
                        },
                        {
                          icon: "◷",
                          title: "Record a debt",
                          subtitle: "Track money owed",
                          target: "Debts & reminders",
                        },
                      ].map((action) => (
                        <button
                          className="bf-action"
                          key={action.title}
                          onClick={() => setActive(action.target)}
                        >
                          <span className="bf-action-icon">
                            {action.icon}
                          </span>
                          <span>
                            <strong>{action.title}</strong>
                            <small>{action.subtitle}</small>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </section>

                <section className="bf-bottom">
                  <div className="bf-card bf-panel">
                    <div className="bf-panel-head">
                      <div>
                        <h2 className="bf-panel-title">
                          Recent transactions
                        </h2>
                        <div className="bf-panel-sub">
                          Keep track of money moving through your business.
                        </div>
                      </div>

                      <button
                        className="bf-link"
                        onClick={() => setActive("Sales")}
                      >
                        Record a sale
                      </button>
                    </div>

                    <div className="bf-empty">
                      <div className="bf-empty-symbol">↔</div>
                      <strong>Your sales workspace is ready</strong>
                      Record a sale to begin.
                    </div>
                  </div>

                  <div className="bf-card bf-panel">
                    <div className="bf-panel-head">
                      <div>
                        <h2 className="bf-panel-title">
                          Business reminders
                        </h2>
                        <div className="bf-panel-sub">
                          Stay on top of important business activities.
                        </div>
                      </div>

                      <button
                        className="bf-link"
                        onClick={() => setActive("Debts & reminders")}
                      >
                        View reminders
                      </button>
                    </div>

                    <div className="bf-empty">
                      <div className="bf-empty-symbol">◷</div>
                      <strong>No reminders to display yet</strong>
                      Your upcoming reminders will appear here.
                    </div>
                  </div>
                </section>
              </>
            ) : (
              <div className="bf-card bf-panel">
                <h2 className="bf-panel-title">{active}</h2>
                <div className="bf-empty">
                  <div className="bf-empty-symbol">✳</div>
                  <strong>This workspace is coming next.</strong>
                  We are building Bizflow one connected feature at a time.
                </div>
              </div>
            )}

            <div className="bf-footer">
              Bizflow © 2026. Your business. Your numbers. Your next move.
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}