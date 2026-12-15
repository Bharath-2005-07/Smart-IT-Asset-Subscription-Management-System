import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { api } from "../api/client";
import type { BillingCycle, SubscriptionCategory, SubscriptionStatus } from "../types";
import { useToast } from "../components/ui/Toast";
import { useAuth } from "../context/AuthContext";
import { ErrorBanner } from "../components/ui/StateViews";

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

export function SubscriptionCreatePage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { canWrite } = useAuth();

  if (!canWrite) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <Link to="/subscriptions" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
          <ArrowLeft className="h-4 w-4" />
          Back to Subscriptions
        </Link>
        <ErrorBanner message="Access Denied: Viewer role has read-only permissions and cannot create subscriptions." />
      </div>
    );
  }

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [subscriptionName, setSubscriptionName] = useState("");
  const [serviceProvider, setServiceProvider] = useState("");
  const [category, setCategory] = useState<SubscriptionCategory>("Productivity Software");
  const [cost, setCost] = useState("");
  const [billingCycle, setBillingCycle] = useState<BillingCycle>("Monthly");
  const [startDate, setStartDate] = useState("");
  const [nextRenewalDate, setNextRenewalDate] = useState("");
  const [totalLicenses, setTotalLicenses] = useState("10");
  const [usedLicenses, setUsedLicenses] = useState("0");
  const [status, setStatus] = useState<SubscriptionStatus>("Active");
  const [autoRenewal, setAutoRenewal] = useState(true);
  const [notes, setNotes] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const costNum = Number(cost);
    const totalNum = Number(totalLicenses);
    const usedNum = Number(usedLicenses);

    if (!Number.isFinite(costNum) || costNum <= 0) {
      setError("Subscription cost must be greater than zero.");
      return;
    }
    if (!Number.isInteger(totalNum) || totalNum <= 0) {
      setError("Number of licenses must be a positive whole number.");
      return;
    }
    if (!Number.isInteger(usedNum) || usedNum < 0 || usedNum > totalNum) {
      setError("Used licenses cannot be negative or exceed purchased licenses.");
      return;
    }
    if (nextRenewalDate < startDate) {
      setError("Next renewal date cannot be earlier than the subscription start date.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.createSubscription({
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
      showToast(`Created subscription ${created.subscription_name}`);
      navigate(`/subscriptions/${created.id}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to create subscription";
      setError(msg);
      showToast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <Link
          to="/subscriptions"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Subscriptions
        </Link>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 mt-2">
          Register Software Subscription
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Track recurring SaaS, cloud, API, or domain expenses in INR.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-xs space-y-5"
      >
        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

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
              placeholder="Linear Workspace"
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
              placeholder="Linear"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Category *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as SubscriptionCategory)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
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
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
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
              placeholder="15000.00"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Status *
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as SubscriptionStatus)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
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
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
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
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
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
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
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
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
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
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Additional Notes
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional contract or billing notes..."
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Link
            to="/subscriptions"
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 shadow-sm"
          >
            {submitting ? "Creating..." : "Create Subscription"}
          </button>
        </div>
      </form>
    </div>
  );
}
