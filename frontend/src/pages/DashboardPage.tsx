import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
  Legend,
} from "recharts";
import {
  Laptop,
  UserCheck,
  PackageCheck,
  Wrench,
  IndianRupee,
  CreditCard,
  CalendarClock,
  ShieldAlert,
  Users,
  TrendingDown,
  ArrowUpRight,
  Sparkles,
  MailCheck,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { api } from "../api/client";
import type {
  BudgetComparison,
  DashboardExpenses,
  DashboardSummary,
  DashboardUpcoming,
  RecommendationsResponse,
  ReminderTriggerResponse,
} from "../types";
import { formatDateIN, formatINR } from "../utils/format";
import { Badge, statusTone } from "../components/ui/Badge";
import { EmptyState, ErrorBanner, LoadingSkeleton } from "../components/ui/StateViews";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../components/ui/Toast";

const CHART_COLORS = ["#4f46e5", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#64748b"];

export function DashboardPage() {
  const { canWrite, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [expenses, setExpenses] = useState<DashboardExpenses | null>(null);
  const [upcoming, setUpcoming] = useState<DashboardUpcoming | null>(null);
  const [budget, setBudget] = useState<BudgetComparison | null>(null);
  const [recommendations, setRecommendations] = useState<RecommendationsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [budgetInput, setBudgetInput] = useState("");
  const [thresholdInput, setThresholdInput] = useState("85");
  const [savingBudget, setSavingBudget] = useState(false);

  const [sendingReminders, setSendingReminders] = useState(false);
  const [reminderResult, setReminderResult] = useState<ReminderTriggerResponse | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sumData, expData, upcData, budgetData, recData] = await Promise.all([
        api.getDashboardSummary(),
        api.getDashboardExpenses(),
        api.getDashboardUpcoming(),
        api.getBudget(),
        api.getRecommendations(),
      ]);
      setSummary(sumData);
      setExpenses(expData);
      setUpcoming(upcData);
      setBudget(budgetData);
      setRecommendations(recData);
      setBudgetInput(budgetData.monthly_budget_inr);
      setThresholdInput(String(budgetData.alert_threshold_pct));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(budgetInput);
    const thr = Number(thresholdInput);
    if (!Number.isFinite(amt) || amt <= 0) {
      showToast("Monthly budget must be greater than zero.", "error");
      return;
    }
    setSavingBudget(true);
    try {
      const updated = await api.updateBudget(amt, thr);
      setBudget(updated);
      setBudgetModalOpen(false);
      showToast("Monthly technology budget updated.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update budget", "error");
    } finally {
      setSavingBudget(false);
    }
  };

  const handleSendReminders = async () => {
    setSendingReminders(true);
    try {
      const res = await api.sendRenewalReminders();
      setReminderResult(res);
      showToast(`Processed ${res.reminders_processed} renewal reminder(s) (${res.delivery_mode}).`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to process reminders", "error");
    } finally {
      setSendingReminders(false);
    }
  };

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (loading) return <LoadingSkeleton rows={8} />;
  if (error) return <ErrorBanner message={error} onRetry={loadDashboard} />;
  if (!summary || !expenses || !upcoming) return null;

  const kpis = [
    {
      label: "Total IT Assets",
      value: summary.total_it_assets,
      icon: Laptop,
      accent: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Assigned Assets",
      value: summary.assigned_assets,
      icon: UserCheck,
      accent: "bg-blue-50 text-blue-600",
    },
    {
      label: "Available Assets",
      value: summary.available_assets,
      icon: PackageCheck,
      accent: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Under Maintenance",
      value: summary.under_maintenance_assets,
      icon: Wrench,
      accent: "bg-amber-50 text-amber-600",
    },
    {
      label: "Total Asset Value",
      value: formatINR(summary.total_it_asset_purchase_value, true),
      icon: IndianRupee,
      accent: "bg-violet-50 text-violet-600",
    },
    {
      label: "Active Subscriptions",
      value: summary.active_software_subscriptions,
      icon: CreditCard,
      accent: "bg-cyan-50 text-cyan-600",
    },
    {
      label: "Monthly Sub Spend",
      value: formatINR(summary.estimated_monthly_subscription_expenses),
      icon: IndianRupee,
      accent: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Annual Sub Spend",
      value: formatINR(summary.estimated_annual_subscription_expenses, true),
      icon: IndianRupee,
      accent: "bg-slate-100 text-slate-700",
    },
    {
      label: "Renewals ≤ 30 Days",
      value: summary.subscriptions_renewing_within_30_days,
      icon: CalendarClock,
      accent: "bg-amber-50 text-amber-600",
    },
    {
      label: "Warranties ≤ 30 Days",
      value: summary.assets_with_warranty_expiring_within_30_days,
      icon: ShieldAlert,
      accent: "bg-rose-50 text-rose-600",
    },
    {
      label: "Unused Licenses",
      value: summary.total_unused_software_licenses,
      icon: Users,
      accent: "bg-orange-50 text-orange-600",
    },
    {
      label: "Monthly Unused Cost",
      value: formatINR(summary.estimated_monthly_unused_license_cost),
      icon: TrendingDown,
      accent: "bg-rose-50 text-rose-600",
    },
  ];

  const categoryChartData = expenses.expenses_by_category.map((c) => ({
    name: c.category,
    monthly: Number(c.monthly_cost),
  }));

  const assetStatusData = expenses.assets_by_status.map((a) => ({
    name: a.label,
    value: a.count,
  }));

  const providerChartData = expenses.expenses_by_provider.slice(0, 6).map((p) => ({
    name: p.provider,
    monthly: Number(p.monthly_cost),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Technology Management Dashboard
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Consolidated IT asset inventory, recurring SaaS spend, and upcoming renewals as of{" "}
            <span className="font-medium text-slate-700">{formatDateIN(summary.as_of_date_ist)}</span> (IST).
          </p>
        </div>
        {canWrite && (
          <div className="flex items-center gap-2.5">
            <Link
              to="/assets/new"
              className="rounded-xl bg-white border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              + Register Asset
            </Link>
            <Link
              to="/subscriptions/new"
              className="rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors shadow-sm"
            >
              + Add Subscription
            </Link>
          </div>
        )}
      </div>

      {/* 12 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-xs hover:shadow-sm transition-shadow"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{kpi.label}</span>
                <div className={`h-8 w-8 rounded-xl flex items-center justify-center ${kpi.accent}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">{kpi.value}</p>
            </div>
          );
        })}
      </div>

      {/* Budget vs Expense & Cost Optimization Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {budget && (
          <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Monthly Tech Budget vs Actual Spend
                </h3>
                <p className="text-xs text-slate-500">
                  Alert threshold at {budget.alert_threshold_pct}% of monthly cap
                </p>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setBudgetModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Configure
                </button>
              )}
            </div>

            <div className="flex items-baseline justify-between">
              <div>
                <span className="text-2xl font-bold text-slate-900">
                  {formatINR(budget.current_monthly_spend_inr)}
                </span>
                <span className="text-xs text-slate-500 ml-1.5">
                  / {formatINR(budget.monthly_budget_inr)}
                </span>
              </div>
              <Badge
                label={
                  budget.over_budget
                    ? "Over Budget"
                    : budget.near_threshold
                    ? "Near Threshold"
                    : `${Number(budget.budget_utilization_pct).toFixed(1)}% Used`
                }
                tone={budget.over_budget ? "rose" : budget.near_threshold ? "amber" : "emerald"}
              />
            </div>

            <div className="h-3 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  budget.over_budget
                    ? "bg-rose-500"
                    : budget.near_threshold
                    ? "bg-amber-500"
                    : "bg-indigo-600"
                }`}
                style={{ width: `${Math.min(100, Number(budget.budget_utilization_pct))}%` }}
              />
            </div>

            <p className="text-xs text-slate-600">
              Remaining Monthly Headroom:{" "}
              <span
                className={`font-semibold ${
                  Number(budget.variance_inr) < 0 ? "text-rose-600" : "text-emerald-700"
                }`}
              >
                {formatINR(budget.variance_inr)}
              </span>
            </p>
          </div>
        )}

        {recommendations && (
          <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4.5 w-4.5 text-indigo-600" />
                <h3 className="text-base font-semibold text-slate-900">
                  Cost Optimization Recommendations
                </h3>
              </div>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                Save {formatINR(recommendations.total_potential_monthly_savings_inr)}/mo
              </span>
            </div>

            {recommendations.recommendations.length === 0 ? (
              <p className="text-xs text-slate-500">
                All active subscriptions have healthy license utilization (≥ 50%).
              </p>
            ) : (
              <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                {recommendations.recommendations.map((rec) => (
                  <Link
                    key={rec.subscription_id}
                    to={`/subscriptions/${rec.subscription_id}`}
                    className="block rounded-xl border border-amber-200/80 bg-amber-50/40 p-3 hover:bg-amber-50 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {rec.subscription_name}
                      </span>
                      <Badge
                        label={`${rec.priority} • Save ${formatINR(rec.estimated_monthly_savings_inr)}/mo`}
                        tone={rec.priority === "HIGH" ? "rose" : "amber"}
                      />
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{rec.recommended_action}</p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
          <h3 className="text-base font-semibold text-slate-900">
            Monthly Subscription Spend by Category
          </h3>
          <p className="text-xs text-slate-500 mb-4">Active subscriptions only (INR / month)</p>
          {categoryChartData.length === 0 ? (
            <EmptyState title="No active subscriptions" description="Add active subscriptions to see category spend." />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChartData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-18} textAnchor="end" height={55} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                  <Tooltip formatter={(val: number) => formatINR(val)} />
                  <Bar dataKey="monthly" name="Monthly Spend" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
          <h3 className="text-base font-semibold text-slate-900">IT Asset Distribution by Status</h3>
          <p className="text-xs text-slate-500 mb-4">Current inventory breakdown</p>
          {assetStatusData.length === 0 ? (
            <EmptyState title="No IT assets" description="Register IT assets to view status distribution." />
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={assetStatusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={95}
                    paddingAngle={3}
                  >
                    {assetStatusData.map((entry, idx) => (
                      <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
          <h3 className="text-base font-semibold text-slate-900">
            Top Monthly Spend by Service Provider
          </h3>
          <p className="text-xs text-slate-500 mb-4">Active SaaS & Cloud vendors</p>
          {providerChartData.length === 0 ? (
            <EmptyState title="No provider spend" description="No active vendor subscriptions found." />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={providerChartData} layout="vertical" margin={{ top: 5, right: 20, left: 30, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={110} />
                  <Tooltip formatter={(val: number) => formatINR(val)} />
                  <Bar dataKey="monthly" name="Monthly Spend" fill="#0ea5e9" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
          <h3 className="text-base font-semibold text-slate-900">Software License Utilization</h3>
          <p className="text-xs text-slate-500 mb-4">Subscriptions below 50% are highlighted in amber</p>
          {expenses.license_utilization.length === 0 ? (
            <EmptyState title="No license data" description="No active subscriptions to measure." />
          ) : (
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {expenses.license_utilization.map((item) => {
                const pct = Number(item.utilization_pct);
                return (
                  <Link
                    key={item.id}
                    to={`/subscriptions/${item.id}`}
                    className={`block rounded-xl border p-3 transition-colors ${
                      item.is_underutilized
                        ? "border-amber-200 bg-amber-50/60 hover:bg-amber-50"
                        : "border-slate-200/80 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-slate-900">{item.subscription_name}</span>
                      <span
                        className={`font-semibold ${
                          item.is_underutilized ? "text-amber-700" : "text-emerald-700"
                        }`}
                      >
                        {pct.toFixed(0)}% ({item.used_licenses}/{item.total_licenses})
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          item.is_underutilized ? "bg-amber-500" : "bg-emerald-500"
                        }`}
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Upcoming Renewals & Warranty Expiry Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Upcoming Subscription Renewals (≤ 30 Days)
              </h3>
              <p className="text-xs text-slate-500">Active subscriptions renewing soon</p>
            </div>
            <div className="flex items-center gap-2">
              {canWrite && (
                <button
                  type="button"
                  disabled={sendingReminders}
                  onClick={handleSendReminders}
                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-60"
                >
                  <MailCheck className="h-3.5 w-3.5" />
                  {sendingReminders ? "Sending..." : "Send Reminders"}
                </button>
              )}
              <Link
                to="/subscriptions"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
              >
                View all <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
          {upcoming.upcoming_renewals.length === 0 ? (
            <EmptyState
              title="No upcoming renewals"
              description="No active subscriptions are due for renewal within the next 30 days."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 pr-3">Subscription</th>
                    <th className="py-2.5 px-3">Renewal Date</th>
                    <th className="py-2.5 px-3 text-right">Cost</th>
                    <th className="py-2.5 pl-3 text-right">Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {upcoming.upcoming_renewals.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/80">
                      <td className="py-3 pr-3">
                        <Link
                          to={`/subscriptions/${r.id}`}
                          className="font-semibold text-slate-900 hover:text-indigo-600"
                        >
                          {r.subscription_name}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {r.service_provider} • {r.billing_cycle}
                        </p>
                      </td>
                      <td className="py-3 px-3 text-slate-700">{formatDateIN(r.next_renewal_date)}</td>
                      <td className="py-3 px-3 text-right font-medium text-slate-900">
                        {formatINR(r.subscription_cost)}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <Badge
                          label={r.days_remaining === 0 ? "Today" : `${r.days_remaining}d`}
                          tone={r.days_remaining <= 7 ? "rose" : "amber"}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Asset Warranties Expiring (≤ 30 Days)
              </h3>
              <p className="text-xs text-slate-500">Non-retired assets needing attention</p>
            </div>
            <Link
              to="/assets"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {upcoming.expiring_warranties.length === 0 ? (
            <EmptyState
              title="No expiring warranties"
              description="No non-retired assets have warranties expiring within the next 30 days."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 pr-3">Asset</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Expiry</th>
                    <th className="py-2.5 pl-3 text-right">Left</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {upcoming.expiring_warranties.map((w) => (
                    <tr key={w.id} className="hover:bg-slate-50/80">
                      <td className="py-3 pr-3">
                        <Link
                          to={`/assets/${w.id}`}
                          className="font-semibold text-slate-900 hover:text-indigo-600"
                        >
                          {w.asset_name}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {w.asset_code} • {w.assigned_employee_name || "Unassigned"}
                        </p>
                      </td>
                      <td className="py-3 px-3">
                        <Badge label={w.asset_status} tone={statusTone(w.asset_status)} />
                      </td>
                      <td className="py-3 px-3 text-slate-700">
                        {formatDateIN(w.warranty_expiry_date)}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <Badge
                          label={w.days_remaining === 0 ? "Today" : `${w.days_remaining}d`}
                          tone={w.days_remaining <= 10 ? "rose" : "amber"}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Budget Config Modal */}
      {budgetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">Configure Monthly Tech Budget</h3>
              <button
                type="button"
                onClick={() => setBudgetModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveBudget} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Monthly Budget (INR ₹) *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.01"
                  value={budgetInput}
                  onChange={(e) => setBudgetInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Alert Threshold (%) *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  max="100"
                  value={thresholdInput}
                  onChange={(e) => setThresholdInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setBudgetModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingBudget}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {savingBudget ? "Saving..." : "Save Budget"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reminder Preview Modal */}
      {reminderResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Renewal Reminders Processed</h3>
                <p className="text-xs text-slate-500">
                  Mode: {reminderResult.delivery_mode} • Recipient: {reminderResult.recipient_email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReminderResult(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {reminderResult.items.length === 0 ? (
              <p className="text-sm text-slate-600">No subscriptions renewing within 30 days.</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {reminderResult.items.map((item) => (
                  <div
                    key={item.subscription_id}
                    className="rounded-xl border border-slate-200 p-3 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{item.subscription_name}</p>
                      <p className="text-slate-500">
                        Renews {formatDateIN(item.next_renewal_date)} ({item.days_until_renewal}d)
                      </p>
                    </div>
                    <span className="font-semibold text-slate-900">
                      {formatINR(item.subscription_cost)}
                    </span>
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
