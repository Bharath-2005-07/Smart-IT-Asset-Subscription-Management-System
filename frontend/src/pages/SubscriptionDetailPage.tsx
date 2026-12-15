import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, RefreshCw, Clock, AlertTriangle } from "lucide-react";
import { api } from "../api/client";
import type {
  BillingCycle,
  Subscription,
  SubscriptionCategory,
  SubscriptionStatus,
} from "../types";
import { formatDateIN, formatINR } from "../utils/format";
import { Badge, statusTone } from "../components/ui/Badge";
import { ErrorBanner, LoadingSkeleton } from "../components/ui/StateViews";
import { useToast } from "../components/ui/Toast";
import { useAuth } from "../context/AuthContext";

const SUB_CATEGORIES: SubscriptionCategory[] = [
  "Productivity Software",
  "Cloud Infrastructure",
  "Artificial Intelligence",
  "Developer Tools",
  "Security",
  "Domain and Hosting",
  "Communication",
  "Other",
];
const BILLING_CYCLES: BillingCycle[] = ["Monthly", "Quarterly", "Half-Yearly", "Yearly"];
const SUB_STATUSES: SubscriptionStatus[] = ["Active", "Expired", "Cancelled"];

export function SubscriptionDetailPage() {
  const { id } = useParams();
  const { showToast } = useToast();
  const { canWrite } = useAuth();

  const [sub, setSub] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [renewing, setRenewing] = useState(false);

  // Editable fields
  const [subscriptionName, setSubscriptionName] = useState("");
  const [serviceProvider, setServiceProvider] = useState("");
  const [category, setCategory] = useState<SubscriptionCategory>("Productivity Software");
  const [cost, setCost] = useState("");
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("Monthly");
  const [startDate, setStartDate] = useState("");
  const [nextRenewalDate, setNextRenewalDate] = useState("");
  const [totalLicenses, setTotalLicenses] = useState("1");
  const [usedLicenses, setUsedLicenses] = useState("0");
  const [status, setStatus] = useState<SubscriptionStatus>("Active");
  const [autoRenewal, setAutoRenewal] = useState(true);
  const [notes, setNotes] = useState("");

  const syncForm = (data: Subscription) => {
    setSubscriptionName(data.subscription_name);
    setServiceProvider(data.service_provider);
    setCategory(data.subscription_category);
    setCost(data.subscription_cost);
    setBillingCycle(data.billing_cycle);
    setStartDate(data.subscription_start_date);
    setNextRenewalDate(data.next_renewal_date);
    setTotalLicenses(String(data.total_licenses));
    setUsedLicenses(String(data.used_licenses));
    setStatus(data.subscription_status);
    setAutoRenewal(data.auto_renewal);
    setNotes(data.notes || "");
  };

  const loadSubscription = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.getSubscription(Number(id));
      setSub(data);
      syncForm(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load subscription");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadSubscription();
  }, [loadSubscription]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sub) return;

    const costNum = Number(cost);
    const totalNum = Number(totalLicenses);
    const usedNum = Number(usedLicenses);

    if (!Number.isFinite(costNum) || costNum <= 0) {
      showToast("Subscription cost must be greater than zero.", "error");
      return;
    }
    if (!Number.isInteger(totalNum) || totalNum <= 0) {
      showToast("Purchased licenses must be greater than zero.", "error");
      return;
    }
    if (!Number.isInteger(usedNum) || usedNum < 0 || usedNum > totalNum) {
      showToast("Used licenses cannot exceed purchased licenses.", "error");
      return;
    }
    if (nextRenewalDate < startDate) {
      showToast("Next renewal date cannot be earlier than start date.", "error");
      return;
    }

    setSaving(true);
    try {
      const updated = await api.updateSubscription(sub.id, {
        subscription_name: subscriptionName.trim(),
        service_provider: serviceProvider.trim(),
        subscription_category: category,
        subscription_cost: costNum,
        billing_cycle: billingCycle,
        subscription_start_date: startDate,
        next_renewal_date: nextRenewalDate,
        total_licenses: totalNum,
        used_licenses: usedNum,
        subscription_status: status,
        auto_renewal: autoRenewal,
        notes: notes.trim() || null,
      });
      setSub(updated);
      syncForm(updated);
      showToast("Subscription updated successfully.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update subscription", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleRenew = async () => {
    if (!sub) return;
    setRenewing(true);
    try {
      const updated = await api.renewSubscription(sub.id);
      setSub(updated);
      syncForm(updated);
      showToast(
        `Renewed ${updated.subscription_name}. Next renewal: ${formatDateIN(updated.next_renewal_date)}`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to renew subscription", "error");
    } finally {
      setRenewing(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorBanner message={error} onRetry={loadSubscription} />;
  if (!sub) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Link
            to="/subscriptions"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Subscriptions
          </Link>
          <div className="flex items-center gap-3 mt-2">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              {sub.subscription_name}
            </h2>
            <Badge label={sub.subscription_status} tone={statusTone(sub.subscription_status)} />
          </div>
          <p className="text-sm text-slate-500 mt-0.5">
            {sub.service_provider} • {sub.subscription_category} • {sub.billing_cycle}
          </p>
        </div>

        {canWrite && (
          <button
            type="button"
            onClick={handleRenew}
            disabled={renewing || sub.subscription_status !== "Active"}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 shadow-sm self-start sm:self-auto"
          >
            <RefreshCw className={`h-4 w-4 ${renewing ? "animate-spin" : ""}`} />
            {renewing ? "Renewing..." : "Renew Subscription"}
          </button>
        )}
      </div>

      {/* Financial Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">Monthly Equivalent</p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {formatINR(sub.monthly_equivalent_cost)}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">Annual Equivalent</p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {formatINR(sub.annual_equivalent_cost)}
          </p>
        </div>
        <div
          className={`rounded-2xl border p-4 ${
            sub.is_underutilized ? "bg-amber-50/70 border-amber-200" : "bg-white border-slate-200/80"
          }`}
        >
          <p className="text-xs font-medium text-slate-500 flex items-center gap-1">
            License Utilization
            {sub.is_underutilized && <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />}
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {Number(sub.license_utilization_pct).toFixed(0)}% ({sub.used_licenses}/
            {sub.total_licenses})
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">Est. Monthly Unused Cost</p>
          <p className="mt-1 text-xl font-bold text-rose-700">
            {formatINR(sub.estimated_monthly_unused_cost)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleSave}
          className="lg:col-span-2 rounded-2xl bg-white border border-slate-200/80 p-6 shadow-xs space-y-5"
        >
          <h3 className="text-base font-semibold text-slate-900">
            Subscription Configuration & License Usage
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Subscription Name *
              </label>
              <input
                type="text"
                required
                value={subscriptionName}
                onChange={(e) => setSubscriptionName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Service Provider *
              </label>
              <input
                type="text"
                required
                value={serviceProvider}
                onChange={(e) => setServiceProvider(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SubscriptionCategory)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                {SUB_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Billing Cycle *
              </label>
              <select
                value={billingCycle}
                onChange={(e) => setBillingCycle(e.target.value as BillingCycle)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                {BILLING_CYCLES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Subscription Cost (INR ₹) *
              </label>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status *</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as SubscriptionStatus)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                {SUB_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Start Date *
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Next Renewal Date *
              </label>
              <input
                type="date"
                required
                value={nextRenewalDate}
                onChange={(e) => setNextRenewalDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Purchased Licenses *
              </label>
              <input
                type="number"
                required
                min="1"
                step="1"
                value={totalLicenses}
                onChange={(e) => setTotalLicenses(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Used Licenses *
              </label>
              <input
                type="number"
                required
                min="0"
                step="1"
                value={usedLicenses}
                onChange={(e) => setUsedLicenses(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={autoRenewal}
              onChange={(e) => setAutoRenewal(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="font-medium">Auto-Renewal Enabled (Informational)</span>
          </label>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Notes</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          {canWrite && (
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 shadow-sm"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          )}
        </form>

        {/* Renewal History */}
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs space-y-3 h-fit">
          <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Clock className="h-4 w-4 text-slate-500" />
            Renewal History
          </h3>
          {sub.renewals.length === 0 ? (
            <p className="text-xs text-slate-500">
              No manual renewals recorded yet. Click &ldquo;Renew Subscription&rdquo; above to
              advance the renewal date by one {sub.billing_cycle.toLowerCase()} cycle.
            </p>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {sub.renewals.map((r) => (
                <div key={r.id} className="border-l-2 border-emerald-300 pl-3 py-0.5 text-xs">
                  <p className="font-semibold text-slate-800">
                    {formatDateIN(r.previous_renewal_date)} → {formatDateIN(r.new_renewal_date)}
                  </p>
                  <p className="text-slate-600 mt-0.5">
                    {r.billing_cycle} • {formatINR(r.cost_at_renewal)}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Renewed on {formatDateIN(r.renewed_at)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
