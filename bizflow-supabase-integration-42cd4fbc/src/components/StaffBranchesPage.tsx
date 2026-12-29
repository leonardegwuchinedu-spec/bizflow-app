
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";

interface Props {
  businessId: number | string;
}

interface Branch {
  id: number;
  branch_name: string;
  branch_code: string | null;
  phone: string | null;
  address: string | null;
  status: string;
  is_main: boolean;
  notes: string | null;
}

interface Staff {
  id: number;
  full_name: string;
  role: string | null;
  branch_id: number | null;
}

export default function StaffBranchesPage({ businessId }: Props) {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<"staff" | "branches">("staff");
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    branch_name: "",
    branch_code: "",
    phone: "",
    address: "",
    notes: "",
    is_main: false,
  });

  async function loadData() {
    setLoading(true);
    setError("");

    const [branchResult, staffResult] = await Promise.all([
      (supabase as any)
        .from("business_branches")
        .select("id, branch_name, branch_code, phone, address, status, is_main, notes")
        .eq("business_id", businessId)
        .order("created_at", { ascending: true }),

      (supabase as any)
        .from("staff")
        .select("id, full_name, role, branch_id")
        .eq("business_id", businessId)
        .order("full_name", { ascending: true }),
    ]);

    if (branchResult.error) {
      setError(branchResult.error.message);
    } else {
      setBranches(branchResult.data || []);
    }

    if (staffResult.error) {
      setError((previous) =>
        previous
          ? previous + " | " + staffResult.error.message
          : staffResult.error.message
      );
    } else {
      setStaff(staffResult.data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    if (businessId) loadData();
  }, [businessId]);

  async function addBranch(e: FormEvent) {
    e.preventDefault();

    if (!form.branch_name.trim()) {
      setError("Please enter a branch name.");
      return;
    }

    setSaving(true);
    setError("");

    const { error } = await (supabase as any)
      .from("business_branches")
      .insert({
        business_id: businessId,
        branch_name: form.branch_name.trim(),
        branch_code: form.branch_code.trim() || null,
        phone: form.phone.trim() || null,
        address: form.address.trim() || null,
        notes: form.notes.trim() || null,
        is_main: form.is_main,
        status: "active",
      });

    setSaving(false);

    if (error) {
      setError(error.message);
      return;
    }

    setForm({
      branch_name: "",
      branch_code: "",
      phone: "",
      address: "",
      notes: "",
      is_main: false,
    });

    setShowForm(false);
    await loadData();
  }

  async function changeBranchStatus(branch: Branch) {
    const newStatus =
      branch.status === "active" ? "inactive" : "active";

    const { error } = await (supabase as any)
      .from("business_branches")
      .update({ status: newStatus })
      .eq("id", branch.id)
      .eq("business_id", businessId);

    if (error) {
      setError(error.message);
      return;
    }

    await loadData();
  }

  const getBranchName = (branchId: number | null) => {
    if (!branchId) return "Not assigned";

    return (
      branches.find((branch) => branch.id === branchId)?.branch_name ||
      "Unknown branch"
    );
  };

  const activeBranches = branches.filter(
    (branch) => branch.status === "active"
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Staff & Branches</h1>
          <p className="text-sm text-muted-foreground">
            Manage your business team and business locations.
          </p>
        </div>

        <button
          onClick={() => {
            setActiveTab("branches");
            setShowForm(!showForm);
          }}
          className="rounded-lg bg-primary px-4 py-2 text-primary-foreground"
        >
          {showForm ? "Close Form" : "+ Add Branch"}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">Total Staff</p>
          <p className="mt-2 text-2xl font-bold">{staff.length}</p>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">Total Branches</p>
          <p className="mt-2 text-2xl font-bold">{branches.length}</p>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <p className="text-sm text-muted-foreground">Active Branches</p>
          <p className="mt-2 text-2xl font-bold">{activeBranches}</p>
        </div>
      </div>

      <div className="flex gap-2 border-b">
        <button
          onClick={() => {
            setActiveTab("staff");
            setShowForm(false);
          }}
          className={`px-4 py-3 text-sm font-medium ${
            activeTab === "staff"
              ? "border-b-2 border-primary text-primary"
              : "text-muted-foreground"
          }`}
        >
          Staff Directory
        </button>

        <button
          onClick={() => setActiveTab("branches")}
          className={`px-4 py-3 text-sm font-medium ${
            activeTab === "branches"
              ? "border-b-2 border-primary text-primary"
              : "text-muted-foreground"
          }`}
        >
          Business Branches
        </button>
      </div>

      {activeTab === "branches" && showForm && (
        <form
          onSubmit={addBranch}
          className="space-y-4 rounded-xl border bg-card p-5"
        >
          <h2 className="text-lg font-semibold">Create New Branch</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1 text-sm">
              <span>Branch Name *</span>
              <input
                required
                value={form.branch_name}
                onChange={(e) =>
                  setForm({ ...form, branch_name: e.target.value })
                }
                className="w-full rounded-lg border bg-background p-2"
                placeholder="Enter branch name"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span>Branch Code</span>
              <input
                value={form.branch_code}
                onChange={(e) =>
                  setForm({ ...form, branch_code: e.target.value })
                }
                className="w-full rounded-lg border bg-background p-2"
                placeholder="e.g. BR001"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span>Phone Number</span>
              <input
                value={form.phone}
                onChange={(e) =>
                  setForm({ ...form, phone: e.target.value })
                }
                className="w-full rounded-lg border bg-background p-2"
                placeholder="Branch phone number"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span>Address</span>
              <input
                value={form.address}
                onChange={(e) =>
                  setForm({ ...form, address: e.target.value })
                }
                className="w-full rounded-lg border bg-background p-2"
                placeholder="Branch address"
              />
            </label>

            <label className="space-y-1 text-sm sm:col-span-2">
              <span>Notes</span>
              <textarea
                value={form.notes}
                onChange={(e) =>
                  setForm({ ...form, notes: e.target.value })
                }
                className="w-full rounded-lg border bg-background p-2"
                rows={3}
                placeholder="Additional branch information"
              />
            </label>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.is_main}
              onChange={(e) =>
                setForm({ ...form, is_main: e.target.checked })
              }
            />
            Mark as main branch
          </label>

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-primary px-5 py-2 text-primary-foreground disabled:opacity-50"
          >
            {saving ? "Creating..." : "Create Branch"}
          </button>
        </form>
      )}

      {loading ? (
        <div className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
          Loading staff and branches...
        </div>
      ) : activeTab === "staff" ? (
        <div className="overflow-hidden rounded-xl border bg-card">
          <div className="border-b p-5">
            <h2 className="text-lg font-semibold">Staff Directory</h2>
            <p className="text-sm text-muted-foreground">
              Staff records belonging to this business.
            </p>
          </div>

          {staff.length === 0 ? (
            <p className="p-5 text-sm text-muted-foreground">
              No staff records found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="p-3">Staff Name</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">Branch</th>
                  </tr>
                </thead>
                <tbody>
                  {staff.map((person) => (
                    <tr key={person.id} className="border-t">
                      <td className="p-3 font-medium">
                        {person.full_name}
                      </td>
                      <td className="p-3">
                        {person.role || "Not specified"}
                      </td>
                      <td className="p-3">
                        {getBranchName(person.branch_id)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {branches.length === 0 ? (
            <div className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
              No branches have been created yet.
            </div>
          ) : (
            branches.map((branch) => (
              <div
                key={branch.id}
                className="rounded-xl border bg-card p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">
                        {branch.branch_name}
                      </h3>

                      {branch.is_main && (
                        <span className="rounded-full bg-primary/10 px-2 py-1 text-xs text-primary">
                          Main Branch
                        </span>
                      )}

                      <span
                        className={`rounded-full px-2 py-1 text-xs ${
                          branch.status === "active"
                            ? "bg-green-100 text-green-700"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {branch.status}
                      </span>
                    </div>

                    <p className="mt-1 text-sm text-muted-foreground">
                      {branch.branch_code || "No branch code"}
                    </p>
                  </div>

                  <button
                    onClick={() => changeBranchStatus(branch)}
                    className="rounded-lg border px-3 py-2 text-sm hover:bg-muted"
                  >
                    {branch.status === "active"
                      ? "Deactivate"
                      : "Activate"}
                  </button>
                </div>

                <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                  <p>
                    <span className="text-muted-foreground">Phone: </span>
                    {branch.phone || "Not provided"}
                  </p>

                  <p>
                    <span className="text-muted-foreground">Address: </span>
                    {branch.address || "Not provided"}
                  </p>

                  <p>
                    <span className="text-muted-foreground">Staff: </span>
                    {staff.filter(
                      (person) => person.branch_id === branch.id
                    ).length}
                  </p>
                </div>

                {branch.notes && (
                  <p className="mt-3 border-t pt-3 text-sm text-muted-foreground">
                    {branch.notes}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
