import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { ArrowLeft, QrCode, UserCheck, UserMinus, Clock, X } from "lucide-react";
import { api } from "../api/client";
import type { Asset, AssetCategory, AssetStatus, Employee } from "../types";
import { formatDateIN, formatINR } from "../utils/format";
import { Badge, statusTone } from "../components/ui/Badge";
import { ErrorBanner, LoadingSkeleton } from "../components/ui/StateViews";
import { useToast } from "../components/ui/Toast";
import { useAuth } from "../context/AuthContext";

const ASSET_CATEGORIES: AssetCategory[] = [
  "Laptop",
  "Desktop",
  "Mobile Phone",
  "Monitor",
  "Networking Equipment",
  "Accessories",
  "Other",
];

export function AssetDetailPage() {
  const { id } = useParams();
  const { showToast } = useToast();
  const { canWrite } = useAuth();

  const [asset, setAsset] = useState<Asset | null>(null);
  const [activeEmployees, setActiveEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState("");
  const [assignRemarks, setAssignRemarks] = useState("");
  const [showQr, setShowQr] = useState(false);

  // Editable form state
  const [assetName, setAssetName] = useState("");
  const [assetCategory, setAssetCategory] = useState<AssetCategory>("Laptop");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [purchasePrice, setPurchasePrice] = useState("");
  const [warrantyExpiryDate, setWarrantyExpiryDate] = useState("");
  const [assetStatus, setAssetStatus] = useState<AssetStatus>("Available");
  const [notes, setNotes] = useState("");

  const loadAsset = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [assetData, empData] = await Promise.all([
        api.getAsset(Number(id)),
        api.listEmployees({ employment_status: "Active" }),
      ]);
      setAsset(assetData);
      setActiveEmployees(empData);

      setAssetName(assetData.asset_name);
      setAssetCategory(assetData.asset_category);
      setBrand(assetData.brand);
      setModel(assetData.model);
      setSerialNumber(assetData.serial_number);
      setPurchaseDate(assetData.purchase_date);
      setPurchasePrice(assetData.purchase_price);
      setWarrantyExpiryDate(assetData.warranty_expiry_date || "");
      setAssetStatus(assetData.asset_status);
      setNotes(assetData.notes || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load asset details");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadAsset();
  }, [loadAsset]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!asset) return;

    const priceNum = Number(purchasePrice);
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      showToast("Purchase price must be greater than zero.", "error");
      return;
    }
    const todayStr = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    if (purchaseDate > todayStr) {
      showToast("Purchase date cannot be in the future.", "error");
      return;
    }
    if (warrantyExpiryDate && purchaseDate && warrantyExpiryDate < purchaseDate) {
      showToast("Warranty expiry date cannot be earlier than purchase date.", "error");
      return;
    }

    setSaving(true);
    try {
      const updated = await api.updateAsset(asset.id, {
        asset_name: assetName.trim(),
        asset_category: assetCategory,
        brand: brand.trim(),
        model: model.trim(),
        serial_number: serialNumber.trim(),
        purchase_date: purchaseDate,
        purchase_price: priceNum,
        warranty_expiry_date: warrantyExpiryDate || null,
        asset_status: asset.assigned_employee_id ? undefined : assetStatus,
        notes: notes.trim() || null,
      });
      setAsset(updated);
      showToast("Asset details updated successfully.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update asset", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!asset || !selectedEmpId) return;
    setAssigning(true);
    try {
      const updated = await api.assignAsset(asset.id, Number(selectedEmpId), assignRemarks);
      setAsset(updated);
      setAssetStatus(updated.asset_status);
      setSelectedEmpId("");
      setAssignRemarks("");
      showToast(`Assigned ${updated.asset_code} to ${updated.assigned_employee?.employee_name}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to assign asset", "error");
    } finally {
      setAssigning(false);
    }
  };

  const handleUnassign = async () => {
    if (!asset) return;
    setAssigning(true);
    try {
      const updated = await api.unassignAsset(asset.id);
      setAsset(updated);
      setAssetStatus(updated.asset_status);
      showToast(`Unassigned ${updated.asset_code}; status returned to Available.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to unassign asset", "error");
    } finally {
      setAssigning(false);
    }
  };

  if (loading) return <LoadingSkeleton rows={6} />;
  if (error) return <ErrorBanner message={error} onRetry={loadAsset} />;
  if (!asset) return null;

  const canAssign = asset.asset_status === "Available";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Link
            to="/assets"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to IT Assets
          </Link>
          <div className="flex items-center gap-3 mt-2">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              {asset.asset_name}
            </h2>
            <Badge label={asset.asset_status} tone={statusTone(asset.asset_status)} />
          </div>
          <p className="text-sm text-slate-500 mt-0.5">
            {asset.asset_code} • {asset.brand} {asset.model} • Serial: {asset.serial_number}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowQr(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 self-start sm:self-auto"
        >
          <QrCode className="h-4 w-4 text-indigo-600" />
          Asset QR Tag
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 cols: Edit Asset Form */}
        <form
          onSubmit={handleUpdate}
          className="lg:col-span-2 rounded-2xl bg-white border border-slate-200/80 p-6 shadow-xs space-y-5"
        >
          <h3 className="text-base font-semibold text-slate-900">Asset Specifications & Status</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Asset Name *
              </label>
              <input
                type="text"
                required
                value={assetName}
                onChange={(e) => setAssetName(e.target.value)}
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Brand *</label>
              <input
                type="text"
                required
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Model *</label>
              <input
                type="text"
                required
                value={model}
                onChange={(e) => setModel(e.target.value)}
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
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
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

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Asset Status
              </label>
              <select
                value={assetStatus}
                disabled={Boolean(asset.assigned_employee_id)}
                onChange={(e) => setAssetStatus(e.target.value as AssetStatus)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white disabled:bg-slate-100 disabled:text-slate-500"
              >
                <option value="Available">Available</option>
                {asset.assigned_employee_id && <option value="Assigned">Assigned</option>}
                <option value="Under Maintenance">Under Maintenance</option>
                <option value="Retired">Retired</option>
              </select>
              {asset.assigned_employee_id && (
                <p className="text-[11px] text-slate-500 mt-1">
                  Unassign the asset first to change its status.
                </p>
              )}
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
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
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

        {/* Right col: Assignment & History */}
        <div className="space-y-6">
          <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs space-y-4">
            <h3 className="text-base font-semibold text-slate-900">Employee Assignment</h3>

            {asset.assigned_employee ? (
              <div className="rounded-xl bg-indigo-50/70 border border-indigo-200 p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <UserCheck className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {asset.assigned_employee.employee_name}
                    </p>
                    <p className="text-xs text-slate-600">
                      {asset.assigned_employee.employee_id} • {asset.assigned_employee.department}
                    </p>
                    <p className="text-xs text-slate-500">{asset.assigned_employee.email}</p>
                  </div>
                </div>
                {canWrite && (
                  <button
                    type="button"
                    disabled={assigning}
                    onClick={handleUnassign}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-white border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60"
                  >
                    <UserMinus className="h-4 w-4" />
                    {assigning ? "Unassigning..." : "Unassign Asset"}
                  </button>
                )}
              </div>
            ) : !canWrite ? (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-600">
                Read-only view (Viewer role). Sign in as Admin or IT Manager to assign assets.
              </div>
            ) : canAssign ? (
              <form onSubmit={handleAssign} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Assign to Active Employee
                  </label>
                  <select
                    required
                    value={selectedEmpId}
                    onChange={(e) => setSelectedEmpId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="">Select active employee...</option>
                    {activeEmployees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.employee_name} ({emp.department})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Remarks (Optional)
                  </label>
                  <input
                    type="text"
                    value={assignRemarks}
                    onChange={(e) => setAssignRemarks(e.target.value)}
                    placeholder="e.g., Issued for onboarding"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={assigning || !selectedEmpId}
                  className="w-full rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {assigning ? "Assigning..." : "Assign Asset"}
                </button>
              </form>
            ) : (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-800">
                Assets with status <span className="font-semibold">{asset.asset_status}</span> cannot
                be assigned to employees.
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs space-y-3">
            <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Clock className="h-4 w-4 text-slate-500" />
              Asset History
            </h3>
            {asset.history.length === 0 ? (
              <p className="text-xs text-slate-500">No history events recorded yet.</p>
            ) : (
              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {asset.history.map((h) => (
                  <div key={h.id} className="border-l-2 border-indigo-200 pl-3 py-0.5 text-xs">
                    <p className="font-semibold text-slate-800">{h.action}</p>
                    {h.remarks && <p className="text-slate-600 mt-0.5">{h.remarks}</p>}
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {formatDateIN(h.created_at)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* QR Tag Modal */}
      {showQr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">Asset QR Tag</h3>
              <button
                type="button"
                onClick={() => setShowQr(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="inline-block rounded-2xl border border-slate-200 bg-white p-4">
              <QRCodeSVG
                value={JSON.stringify({
                  asset_code: asset.asset_code,
                  name: asset.asset_name,
                  serial: asset.serial_number,
                  price_inr: formatINR(asset.purchase_price),
                })}
                size={180}
              />
            </div>
            <p className="mt-3 text-sm font-bold text-slate-900">{asset.asset_code}</p>
            <p className="text-xs text-slate-500">
              {asset.asset_name} • {asset.serial_number}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
