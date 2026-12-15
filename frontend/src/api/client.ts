import type {
  Asset,
  AssetCreatePayload,
  AssetUpdatePayload,
  BudgetComparison,
  DashboardExpenses,
  DashboardSummary,
  DashboardUpcoming,
  Employee,
  EmployeeCreatePayload,
  EmployeeUpdatePayload,
  RecommendationsResponse,
  ReminderTriggerResponse,
  Subscription,
  SubscriptionCreatePayload,
  SubscriptionUpdatePayload,
  TokenResponse,
  UserProfile,
} from "../types";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, "") || "http://localhost:8000";

const TOKEN_STORAGE_KEY = "payassured_auth_token";

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  code: string;
  details: unknown;

  constructor(message: string, status: number, code = "API_ERROR", details: unknown = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const token = getStoredToken();
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers || {}),
      },
    });

    const text = await res.text();
    const data = text ? JSON.parse(text) : null;

    if (!res.ok) {
      const errObj = data?.error;
      let message = errObj?.message || data?.detail || `Request failed with status ${res.status}`;
      if (Array.isArray(errObj?.details) && errObj.details.length > 0) {
        const first = errObj.details[0];
        if (first?.field && first?.message) {
          message = `${first.field}: ${first.message}`;
        }
      }
      throw new ApiError(message, res.status, errObj?.code || "HTTP_ERROR", errObj?.details);
    }

    return data as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError("Request timed out. Please check your backend connection.", 408, "TIMEOUT");
    }
    throw new ApiError(
      "Unable to reach the backend server. Ensure FastAPI is running on port 8000.",
      0,
      "NETWORK_ERROR"
    );
  } finally {
    clearTimeout(timeout);
  }
}

function buildQuery(params: Record<string, string | number | undefined | null>): string {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== "") {
      qs.set(k, String(v).trim());
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : "";
}

export const api = {
  // Employees
  listEmployees: (params?: {
    department?: string;
    employment_status?: string;
    search?: string;
  }) => request<Employee[]>(`/employees${buildQuery(params || {})}`),

  getEmployee: (id: number) => request<Employee>(`/employees/${id}`),

  createEmployee: (payload: EmployeeCreatePayload) =>
    request<Employee>("/employees", { method: "POST", body: JSON.stringify(payload) }),

  updateEmployee: (id: number, payload: EmployeeUpdatePayload) =>
    request<Employee>(`/employees/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),

  // Assets
  listAssets: (params?: {
    category?: string;
    status?: string;
    assigned_employee_id?: number | string;
    search?: string;
    sort_by?: string;
    sort_order?: string;
  }) => request<Asset[]>(`/assets${buildQuery(params || {})}`),

  getAsset: (id: number) => request<Asset>(`/assets/${id}`),

  createAsset: (payload: AssetCreatePayload) =>
    request<Asset>("/assets", { method: "POST", body: JSON.stringify(payload) }),

  updateAsset: (id: number, payload: AssetUpdatePayload) =>
    request<Asset>(`/assets/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),

  assignAsset: (id: number, employee_id: number, remarks?: string) =>
    request<Asset>(`/assets/${id}/assign`, {
      method: "POST",
      body: JSON.stringify({ employee_id, remarks: remarks || null }),
    }),

  unassignAsset: (id: number, remarks?: string) =>
    request<Asset>(`/assets/${id}/unassign`, {
      method: "POST",
      body: JSON.stringify({ remarks: remarks || null }),
    }),

  // Subscriptions
  listSubscriptions: (params?: {
    status?: string;
    category?: string;
    billing_cycle?: string;
    search?: string;
    sort_by?: string;
    sort_order?: string;
  }) => request<Subscription[]>(`/subscriptions${buildQuery(params || {})}`),

  getSubscription: (id: number) => request<Subscription>(`/subscriptions/${id}`),

  createSubscription: (payload: SubscriptionCreatePayload) =>
    request<Subscription>("/subscriptions", { method: "POST", body: JSON.stringify(payload) }),

  updateSubscription: (id: number, payload: SubscriptionUpdatePayload) =>
    request<Subscription>(`/subscriptions/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  renewSubscription: (id: number) =>
    request<Subscription>(`/subscriptions/${id}/renew`, { method: "POST" }),

  // Dashboard
  getDashboardSummary: () => request<DashboardSummary>("/dashboard/summary"),
  getDashboardExpenses: () => request<DashboardExpenses>("/dashboard/expenses"),
  getDashboardUpcoming: () => request<DashboardUpcoming>("/dashboard/upcoming-renewals"),
  getRecommendations: () => request<RecommendationsResponse>("/dashboard/recommendations"),
  sendRenewalReminders: (recipient_email?: string) =>
    request<ReminderTriggerResponse>("/dashboard/send-renewal-reminders", {
      method: "POST",
      body: JSON.stringify({ recipient_email: recipient_email || "it-ops@payassured.local" }),
    }),

  // Budget
  getBudget: () => request<BudgetComparison>("/budget"),
  updateBudget: (monthly_budget_inr: number, alert_threshold_pct: number) =>
    request<BudgetComparison>("/budget", {
      method: "PUT",
      body: JSON.stringify({ monthly_budget_inr, alert_threshold_pct }),
    }),

  // Auth
  login: (email: string, password: string) =>
    request<TokenResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  getMe: () => request<UserProfile>("/auth/me"),
};
