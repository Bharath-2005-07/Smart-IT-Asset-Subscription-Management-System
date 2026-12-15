import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { api } from "../api/client";
import type { AssetCategory } from "../types";
import { useToast } from "../components/ui/Toast";
import { useAuth } from "../context/AuthContext";
import { ErrorBanner } from "../components/ui/StateViews";

const ASSET_CATEGORIES: AssetCategory[] = [
  "Laptop",
  "Desktop",
  "Mobile Phone",
  "Monitor",
  "Networking Equipment",
  "Accessories",
  "Other",
];

export function AssetCreatePage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { canWrite } = useAuth();

  if (!canWrite) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <Link to="/assets" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
          <ArrowLeft className="h-4 w-4" />
          Back to IT Assets
        </Link>
        <ErrorBanner message="Access Denied: Viewer role has read-only permissions and cannot register IT assets." />
      </div>
    );
  }

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [assetCode, setAssetCode] = useState("");
  const [assetName, setAssetName] = useState("");
  const [assetCategory, setAssetCategory] = useState<AssetCategory>("Laptop");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [purchasePrice, setPurchasePrice] = useState("");
  const [warrantyExpiryDate, setWarrantyExpiryDate] = useState("");
  const [notes, setNotes] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const priceNum = Number(purchasePrice);
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setError("Purchase price must be greater than zero.");
      return;
    }
    const todayStr = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    if (purchaseDate > todayStr) {
      setError("Purchase date cannot be in the future.");
      return;
    }
    if (warrantyExpiryDate && purchaseDate && warrantyExpiryDate < purchaseDate) {
      setError("Warranty expiry date cannot be earlier than the purchase date.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.createAsset({
        asset_code: assetCode.trim(),
        asset_name: assetName.trim(),
        asset_category: assetCategory,
        brand: brand.trim(),
        model: model.trim(),
        serial_number: serialNumber.trim(),
        purchase_date: purchaseDate,
        purchase_price: priceNum,
        warranty_expiry_date: warrantyExpiryDate || null,
        notes: notes.trim() || null,
      });
      showToast(`Registered asset ${created.asset_code} (${created.asset_name})`);
      navigate(`/assets/${created.id}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to register asset";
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
          to="/assets"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to IT Assets
        </Link>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 mt-2">
          Register New IT Asset
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Newly registered assets default to <span className="font-semibold">Available</span> status.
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
              Asset ID *
            </label>
            <input
              type="text"
              required
              value={assetCode}
              onChange={(e) => setAssetCode(e.target.value)}
              placeholder="AST-013"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Asset Name *
            </label>
            <input
              type="text"
              required
              value={assetName}
              onChange={(e) => setAssetName(e.target.value)}
              placeholder="MacBook Pro 16 M3"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Category *
            </label>
            <select
              value={assetCategory}
              onChange={(e) => setAssetCategory(e.target.value as AssetCategory)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
            >
              {ASSET_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Brand *
            </label>
            <input
              type="text"
              required
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Apple"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Model *
            </label>
            <input
              type="text"
              required
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="MacBook Pro 16-inch"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Serial Number *
            </label>
            <input
              type="text"
              required
              value={serialNumber}
              onChange={(e) => setSerialNumber(e.target.value)}
              placeholder="SN-MBP-99412"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Purchase Date *
            </label>
            <input
              type="date"
              required
              max={new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })}
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Purchase Price (INR ₹) *
            </label>
            <input
              type="number"
              required
              min="0.01"
              step="0.01"
              value={purchasePrice}
              onChange={(e) => setPurchasePrice(e.target.value)}
              placeholder="185000.00"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Warranty Expiry Date
            </label>
            <input
              type="date"
              value={warrantyExpiryDate}
              onChange={(e) => setWarrantyExpiryDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Additional Notes
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional configuration or procurement notes..."
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Link
            to="/assets"
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 shadow-sm"
          >
            {submitting ? "Registering..." : "Register Asset"}
          </button>
        </div>
      </form>
    </div>
  );
}
