import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Download, Plus, Search, ArrowUpDown, Eye } from "lucide-react";
import { api } from "../api/client";
import type { Asset, Employee } from "../types";
import { exportToCsv, formatDateIN, formatINR } from "../utils/format";
import { Badge, statusTone } from "../components/ui/Badge";
import { EmptyState, ErrorBanner, LoadingSkeleton } from "../components/ui/StateViews";
import { useAuth } from "../context/AuthContext";

const ASSET_CATEGORIES = [
  "Laptop",
  "Desktop",
  "Mobile Phone",
  "Monitor",
  "Networking Equipment",
  "Accessories",
  "Other",
];

const ASSET_STATUSES = ["Available", "Assigned", "Under Maintenance", "Retired"];

export function AssetsListPage() {
  const { canWrite } = useAuth();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [assignedEmployeeId, setAssignedEmployeeId] = useState("");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"created_at" | "purchase_price" | "purchase_date">("created_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [assetsData, empData] = await Promise.all([
        api.listAssets({
          category: category || undefined,
          status: status || undefined,
          assigned_employee_id: assignedEmployeeId ? Number(assignedEmployeeId) : undefined,
          search: search || undefined,
          sort_by: sortBy,
          sort_order: sortOrder,
        }),
        api.listEmployees(),
      ]);
      setAssets(assetsData);
      setEmployees(empData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load IT assets");
    } finally {
      setLoading(false);
    }
  }, [category, status, assignedEmployeeId, search, sortBy, sortOrder]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleExportCsv = () => {
    exportToCsv(
      "payassured-it-assets.csv",
      [
        "Asset ID",
        "Asset Name",
        "Category",
        "Brand",
        "Model",
        "Serial Number",
        "Purchase Date",
        "Purchase Price (INR)",
        "Warranty Expiry",
        "Status",
        "Assigned Employee",
      ],
      assets.map((a) => [
        a.asset_code,
        a.asset_name,
        a.asset_category,
        a.brand,
        a.model,
        a.serial_number,
        a.purchase_date,
        a.purchase_price,
        a.warranty_expiry_date || "",
        a.asset_status,
        a.assigned_employee?.employee_name || "Unassigned",
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">IT Asset Inventory</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Track hardware lifecycle, warranties, and employee assignments across PayAssured.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={assets.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          {canWrite && (
            <Link
              to="/assets/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Register Asset
            </Link>
          )}
        </div>
      </div>

      {/* Filters & Sorting */}
      <div className="rounded-2xl bg-white border border-slate-200/80 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, asset ID, serial..."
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
          {ASSET_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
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
          {ASSET_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={assignedEmployeeId}
          onChange={(e) => setAssignedEmployeeId(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
          aria-label="Filter by assigned employee"
        >
          <option value="">All Employees</option>
          {employees.map((emp) => (
            <option key={emp.id} value={emp.id}>
              {emp.employee_name}
            </option>
          ))}
        </select>

        <div className="flex gap-1.5">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="flex-1 rounded-xl border border-slate-200 px-2.5 py-2 text-sm bg-white focus:border-indigo-500 focus:outline-none"
            aria-label="Sort by"
          >
            <option value="created_at">Newest</option>
            <option value="purchase_price">Price</option>
            <option value="purchase_date">Purchase Date</option>
          </select>
          <button
            type="button"
            onClick={() => setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))}
            className="rounded-xl border border-slate-200 px-2.5 py-2 text-slate-600 hover:bg-slate-50"
            title={`Sort ${sortOrder === "asc" ? "Ascending" : "Descending"}`}
            aria-label="Toggle sort direction"
          >
            <ArrowUpDown className="h-4 w-4" />
          </button>
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton rows={7} />
      ) : error ? (
        <ErrorBanner message={error} onRetry={loadData} />
      ) : assets.length === 0 ? (
        <EmptyState
          title="No IT assets match your filters"
          description="Clear your filters or register a new IT asset to get started."
          action={
            canWrite ? (
              <Link
                to="/assets/new"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                Register Asset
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
                  <th className="py-3.5 px-4">Asset ID</th>
                  <th className="py-3.5 px-4">Asset Name</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Brand</th>
                  <th className="py-3.5 px-4 text-right">Purchase Price</th>
                  <th className="py-3.5 px-4">Assigned Employee</th>
                  <th className="py-3.5 px-4">Warranty Expiry</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {assets.map((asset) => (
                  <tr key={asset.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-700">
                      {asset.asset_code}
                    </td>
                    <td className="py-3.5 px-4">
                      <Link
                        to={`/assets/${asset.id}`}
                        className="font-semibold text-slate-900 hover:text-indigo-600"
                      >
                        {asset.asset_name}
                      </Link>
                      <p className="text-xs text-slate-500">{asset.serial_number}</p>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{asset.asset_category}</td>
                    <td className="py-3.5 px-4 text-slate-700">{asset.brand}</td>
                    <td className="py-3.5 px-4 text-right font-medium text-slate-900">
                      {formatINR(asset.purchase_price)}
                    </td>
                    <td className="py-3.5 px-4">
                      {asset.assigned_employee ? (
                        <div>
                          <p className="font-medium text-slate-900">
                            {asset.assigned_employee.employee_name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {asset.assigned_employee.department}
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-slate-700">
                        {formatDateIN(asset.warranty_expiry_date)}
                      </span>
                      {asset.warranty_expiring_soon && (
                        <span className="ml-2 inline-block rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                          Expiring Soon
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge label={asset.asset_status} tone={statusTone(asset.asset_status)} />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        to={`/assets/${asset.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
