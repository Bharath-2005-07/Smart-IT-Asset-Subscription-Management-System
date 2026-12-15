import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "../App";
import { formatDateIN, formatINR } from "../utils/format";
import { ToastProvider } from "../components/ui/Toast";
import { AuthProvider } from "../context/AuthContext";
import { EmployeesPage } from "../pages/EmployeesPage";
import { AssetCreatePage } from "../pages/AssetCreatePage";
import { SubscriptionsListPage } from "../pages/SubscriptionsListPage";

function mockJsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("PayAssured Utility Formatters", () => {
  it("formats INR values using Indian numbering system", () => {
    expect(formatINR("120000.00")).toContain("1,20,000.00");
    expect(formatINR("10000")).toContain("10,000.00");
    expect(formatINR(null)).toBe("₹0.00");
  });

  it("formats ISO dates cleanly", () => {
    expect(formatDateIN("2027-01-15")).toContain("2027");
    expect(formatDateIN(null)).toBe("—");
  });
});

describe("PayAssured App Authentication & Demo Login", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("renders corporate login screen with quick demo role buttons when unauthenticated", () => {
    render(<App />);
    expect(screen.getByText(/PayAssured IT Portal/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Admin" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "IT Manager" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Viewer" })).toBeInTheDocument();
  });

  it("submits login request when Demo Admin is clicked", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        mockJsonResponse({
          access_token: "test-jwt-token",
          token_type: "bearer",
          user: {
            id: 1,
            email: "admin@payassured.local",
            full_name: "PayAssured Admin",
            role: "Admin",
            is_active: true,
          },
        })
      )
      .mockResolvedValue(mockJsonResponse({}));

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Admin" }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
      expect(String(fetchMock.mock.calls[0][0])).toContain("/auth/login");
    });
  });
});

describe("Strict RBAC UI & Page Functional Tests", () => {
  beforeEach(() => {
    localStorage.setItem("payassured_auth_token", "mock-token");
    vi.restoreAllMocks();
  });

  it("hides Add Employee and Edit buttons for Viewer role on EmployeesPage", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      if (url.includes("/auth/me")) {
        return Promise.resolve(
          mockJsonResponse({
            id: 3,
            email: "viewer@payassured.local",
            full_name: "Finance Auditor",
            role: "Viewer",
            is_active: true,
          })
        );
      }
      if (url.includes("/employees")) {
        return Promise.resolve(
          mockJsonResponse([
            {
              id: 1,
              employee_id: "EMP-1001",
              employee_name: "Aarav Sharma",
              email: "aarav@example.com",
              department: "Engineering",
              employment_status: "Active",
              assigned_assets_count: 0,
              assigned_assets: [],
              created_at: "2026-12-01T00:00:00",
              updated_at: "2026-12-01T00:00:00",
            },
          ])
        );
      }
      return Promise.resolve(mockJsonResponse({}));
    });

    render(
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter>
            <EmployeesPage />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("Aarav Sharma")).toBeInTheDocument();
    });
    expect(screen.queryByRole("button", { name: /Add Employee/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Edit/i })).not.toBeInTheDocument();
  });

  it("blocks Viewer from AssetCreatePage with Access Denied banner", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      mockJsonResponse({
        id: 3,
        email: "viewer@payassured.local",
        full_name: "Finance Auditor",
        role: "Viewer",
        is_active: true,
      })
    );

    render(
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter>
            <AssetCreatePage />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Access Denied: Viewer role/i)).toBeInTheDocument();
    });
  });

  it("highlights underutilized (<50%) subscriptions on SubscriptionsListPage", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      if (url.includes("/auth/me")) {
        return Promise.resolve(
          mockJsonResponse({
            id: 1,
            email: "admin@payassured.local",
            full_name: "PayAssured Admin",
            role: "Admin",
            is_active: true,
          })
        );
      }
      if (url.includes("/subscriptions")) {
        return Promise.resolve(
          mockJsonResponse([
            {
              id: 1,
              subscription_name: "Slack Pro",
              service_provider: "Salesforce",
              subscription_category: "Communication",
              subscription_cost: "36000.00",
              billing_cycle: "Half-Yearly",
              subscription_start_date: "2026-07-01",
              next_renewal_date: "2027-01-01",
              total_licenses: 30,
              used_licenses: 12,
              unused_licenses: 18,
              license_utilization_pct: "40.00",
              is_underutilized: true,
              monthly_equivalent_cost: "6000.00",
              annual_equivalent_cost: "72000.00",
              estimated_monthly_unused_cost: "3600.00",
              renewing_soon: true,
              subscription_status: "Active",
              auto_renewal: false,
              notes: null,
              renewals: [],
              created_at: "2026-12-01T00:00:00",
              updated_at: "2026-12-01T00:00:00",
            },
          ])
        );
      }
      return Promise.resolve(mockJsonResponse({}));
    });

    render(
      <ToastProvider>
        <AuthProvider>
          <MemoryRouter>
            <SubscriptionsListPage />
          </MemoryRouter>
        </AuthProvider>
      </ToastProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("Slack Pro")).toBeInTheDocument();
      expect(screen.getByText("40%")).toBeInTheDocument();
      expect(screen.getByTitle("Underutilized (< 50%)")).toBeInTheDocument();
    });
  });
});
