import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Download, Plus, Search, Eye, AlertTriangle } from "lucide-react";
import { api } from "../api/client";
import type { Subscription } from "../types";
import { exportToCsv, formatDateIN, formatINR } from "../utils/format";
import { Badge, statusTone } from "../components/ui/Badge";
import { EmptyState, ErrorBanner, LoadingSkeleton } from "../components/ui/StateViews";
import { useAuth } from "../context/AuthContext";

const SUB_CATEGORIES = [
  "Productivity Software",
  "Cloud Infrastructure",
  "Artificial Intelligence",
  "Developer Tools",
  "Security",
  "Domain and Hosting",
  "Communication",
  "Other",
];

const BILLING_CYCLES = ["Monthly", "Quarterly", "Half-Yearly", "Yearly"];
const SUB_STATUSES = ["Active", "Expired", "Cancelled"];

export function SubscriptionsListPage() {
  const { canWrite } = useAuth();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [billingCycle, setBillingCycle] = useState("");
  const [search, setSearch] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.listSubscriptions({
        category: category || undefined,
        status: status || undefined,
        billing_cycle: billingCycle || undefined,
        search: search || undefined,
      });
      setSubscriptions(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load subscriptions");
    } finally {
      setLoading(false);
    }
  }, [category, status, billingCycle, search]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleExportCsv = () => {
    exportToCsv(
      "payassured-subscriptions.csv",
      [
        "Subscription Name",
        "Service Provider",
        "Category",
        "Cost (INR)",
        "Billing Cycle",
        "Monthly Equivalent (INR)",
        "Annual Equivalent (INR)",
        "Next Renewal Date",
        "Used Licenses",
        "Total Licenses",
        "Utilization (%)",
        "Status",
        "Auto-Renewal",
      ],
      subscriptions.map((s) => [
        s.subscription_name,
        s.service_provider,
        s.subscription_category,
        s.subscription_cost,
        s.billing_cycle,
        s.monthly_equivalent_cost,
        s.annual_equivalent_cost,
        s.next_renewal_date,
        s.used_licenses,
        s.total_licenses,
        s.license_utilization_pct,
        s.subscription_status,
        s.auto_renewal ? "Yes" : "No",
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Software Subscriptions
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Monitor SaaS & cloud spend, upcoming renewals, and underutilized licenses (&lt; 50%).
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={subscriptions.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          {canWrite && (
            <Link
              to="/subscriptions/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Add Subscription
            </Link>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white border border-slate-200/80 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search subscription or provider..."
            className="w-full rounded-xl border border-slate-200 pl-10 pr-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
          aria-label="Filter by category"
        >
          <option value="">All Categories</option>
          {SUB_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={billingCycle}
          onChange={(e) => setBillingCycle(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
          aria-label="Filter by billing cycle"
        >
          <option value="">All Billing Cycles</option>
          {BILLING_CYCLES.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
          aria-label="Filter by status"
        >
          <option value="">All Statuses</option>
          {SUB_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSkeleton rows={6} />
      ) : error ? (
        <ErrorBanner message={error} onRetry={loadData} />
      ) : subscriptions.length === 0 ? (
        <EmptyState
          title="No subscriptions found"
          description="Adjust your filters or add a new software subscription."
          action={
            canWrite ? (
              <Link
                to="/subscriptions/new"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                Add Subscription
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50/80 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4">Subscription</th>
                  <th className="py-3.5 px-4">Service Provider</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4 text-right">Cost</th>
                  <th className="py-3.5 px-4">Billing Cycle</th>
                  <th className="py-3.5 px-4">Next Renewal</th>
                  <th className="py-3.5 px-4">License Utilization</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subscriptions.map((sub) => {
                  const pct = Number(sub.license_utilization_pct);
                  return (
                    <tr
                      key={sub.id}
                      className={`hover:bg-slate-50/70 ${
                        sub.is_underutilized && sub.subscription_status === "Active"
                          ? "bg-amber-50/40"
                          : ""
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <Link
                          to={`/subscriptions/${sub.id}`}
                          className="font-semibold text-slate-900 hover:text-indigo-600"
                        >
                          {sub.subscription_name}
                        </Link>
                        {sub.renewing_soon && (
                          <span className="ml-2 inline-block rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                            Renewing Soon
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">{sub.service_provider}</td>
                      <td className="py-3.5 px-4 text-slate-700">{sub.subscription_category}</td>
                      <td className="py-3.5 px-4 text-right">
                        <p className="font-semibold text-slate-900">
                          {formatINR(sub.subscription_cost)}
                        </p>
                        {sub.subscription_status === "Active" && (
                          <p className="text-[11px] text-slate-500">
                            {formatINR(sub.monthly_equivalent_cost)}/mo
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">{sub.billing_cycle}</td>
                      <td className="py-3.5 px-4 text-slate-700">
                        {formatDateIN(sub.next_renewal_date)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`font-semibold ${
                              sub.is_underutilized ? "text-amber-700" : "text-slate-800"
                            }`}
                          >
                            {pct.toFixed(0)}%
                          </span>
                          <span className="text-xs text-slate-500">
                            ({sub.used_licenses}/{sub.total_licenses})
                          </span>
                          {sub.is_underutilized && (
                            <span title="Underutilized (< 50%)">
                              <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge
                          label={sub.subscription_status}
                          tone={statusTone(sub.subscription_status)}
                        />
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Link
                          to={`/subscriptions/${sub.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Details
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
