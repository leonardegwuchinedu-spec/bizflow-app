
import { useState } from "react";
import {
  BarChart3,
  TrendingUp,
  ShoppingCart,
  Wallet,
  Package,
  Users,
  CalendarDays,
} from "lucide-react";

interface ReportsPageProps {
  businessId?: string;
}

const reportSections = [
  {
    title: "Sales Report",
    description: "Review sales performance, transactions, and revenue.",
    icon: ShoppingCart,
  },
  {
    title: "Profit & Expenses",
    description: "Understand business expenses and profitability.",
    icon: Wallet,
  },
  {
    title: "Inventory Report",
    description: "Monitor stock levels and product movement.",
    icon: Package,
  },
  {
    title: "Customer Report",
    description: "Understand customer activity and buying patterns.",
    icon: Users,
  },
];

export default function ReportsPage({ businessId }: ReportsPageProps) {
  const [period, setPeriod] = useState("This month");

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Reports & Analytics
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Understand your business performance and make better decisions.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2">
          <CalendarDays size={18} className="text-gray-500" />
          <select
            value={period}
            onChange={(event) => setPeriod(event.target.value)}
            className="bg-transparent text-sm font-medium text-gray-700 outline-none"
          >
            <option>This week</option>
            <option>This month</option>
            <option>Last month</option>
            <option>Last 3 months</option>
            <option>This year</option>
          </select>
        </div>
      </div>

      <div className="rounded-2xl bg-gradient-to-r from-blue-700 to-indigo-700 p-6 text-white">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-white/15 p-3">
            <BarChart3 size={28} />
          </div>
          <div>
            <h2 className="text-xl font-bold">Business Performance</h2>
            <p className="mt-1 text-sm text-blue-100">
              Your business overview for {period.toLowerCase()}.
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2 text-sm text-blue-100">
          <TrendingUp size={18} />
          <span>
            Your business insights will appear here when the reports are connected.
          </span>
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-semibold text-gray-900">
          Business Reports
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {reportSections.map((report) => {
            const Icon = report.icon;

            return (
              <div
                key={report.title}
                className="rounded-xl border border-gray-200 bg-white p-5"
              >
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-blue-50 p-3 text-blue-700">
                    <Icon size={22} />
                  </div>

                  <div>
                    <h3 className="font-semibold text-gray-900">
                      {report.title}
                    </h3>
                    <p className="mt-1 text-sm leading-5 text-gray-500">
                      {report.description}
                    </p>
                  </div>
                </div>

                <div className="mt-5 rounded-lg bg-gray-50 p-3">
                  <p className="text-xs text-gray-500">
                    Report data will be displayed after integration.
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl border border-dashed border-gray-300 bg-white p-6 text-center">
        <BarChart3 size={30} className="mx-auto text-gray-400" />
        <h3 className="mt-3 font-semibold text-gray-900">
          Detailed Business Analytics
        </h3>
        <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-gray-500">
          Sales trends, profit analysis, expense breakdowns, inventory
          performance, and customer insights will be connected here.
          Reports will use your actual business records rather than sample figures.
        </p>
      </div>
    </div>
  );
}
