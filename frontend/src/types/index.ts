export type EmploymentStatus = "Active" | "Inactive";

export type AssetCategory =
  | "Laptop"
  | "Desktop"
  | "Mobile Phone"
  | "Monitor"
  | "Networking Equipment"
  | "Accessories"
  | "Other";

export type AssetStatus =
  | "Available"
  | "Assigned"
  | "Under Maintenance"
  | "Retired";

export type SubscriptionCategory =
  | "Productivity Software"
  | "Cloud Infrastructure"
  | "Artificial Intelligence"
  | "Developer Tools"
  | "Security"
  | "Domain and Hosting"
  | "Communication"
  | "Other";

export type BillingCycle = "Monthly" | "Quarterly" | "Half-Yearly" | "Yearly";

export type SubscriptionStatus = "Active" | "Expired" | "Cancelled";

export interface AssignedAssetSummary {
  id: number;
  asset_code: string;
  asset_name: string;
  asset_category: AssetCategory;
  brand: string;
  asset_status: AssetStatus;
}

export interface Employee {
  id: number;
  employee_id: string;
  employee_name: string;
  email: string;
  department: string;
  employment_status: EmploymentStatus;
  assigned_assets_count: number;
  assigned_assets: AssignedAssetSummary[];
  created_at: string;
  updated_at: string;
}

export interface EmployeeCreatePayload {
  employee_id: string;
  employee_name: string;
  email: string;
  department: string;
  employment_status: EmploymentStatus;
}

export type EmployeeUpdatePayload = Partial<EmployeeCreatePayload>;

export interface EmployeeBrief {
  id: number;
  employee_id: string;
  employee_name: string;
  email: string;
  department: string;
  employment_status: EmploymentStatus;
}

export interface AssetHistoryItem {
  id: number;
  action: string;
  previous_status: string | null;
  new_status: string | null;
  employee_id: number | null;
  employee_name: string | null;
  remarks: string | null;
  created_at: string;
}

export interface Asset {
  id: number;
  asset_code: string;
  asset_name: string;
  asset_category: AssetCategory;
  brand: string;
  model: string;
  serial_number: string;
  purchase_date: string;
  purchase_price: string;
  warranty_expiry_date: string | null;
  asset_status: AssetStatus;
  assigned_employee_id: number | null;
  assigned_employee: EmployeeBrief | null;
  notes: string | null;
  warranty_expiring_soon: boolean;
  history: AssetHistoryItem[];
  created_at: string;
  updated_at: string;
}

export interface AssetCreatePayload {
  asset_code: string;
  asset_name: string;
  asset_category: AssetCategory;
  brand: string;
  model: string;
  serial_number: string;
  purchase_date: string;
  purchase_price: number;
  warranty_expiry_date: string | null;
  notes: string | null;
}

export interface AssetUpdatePayload {
  asset_code?: string;
  asset_name?: string;
  asset_category?: AssetCategory;
  brand?: string;
  model?: string;
  serial_number?: string;
  purchase_date?: string;
  purchase_price?: number;
  warranty_expiry_date?: string | null;
  asset_status?: AssetStatus;
  notes?: string | null;
}

export interface SubscriptionRenewalItem {
  id: number;
  previous_renewal_date: string;
  new_renewal_date: string;
  billing_cycle: BillingCycle;
  cost_at_renewal: string;
  renewed_at: string;
}

export interface Subscription {
  id: number;
  subscription_name: string;
  service_provider: string;
  subscription_category: SubscriptionCategory;
  subscription_cost: string;
  billing_cycle: BillingCycle;
  subscription_start_date: string;
  next_renewal_date: string;
  total_licenses: number;
  used_licenses: number;
  unused_licenses: number;
  license_utilization_pct: string;
  is_underutilized: boolean;
  monthly_equivalent_cost: string;
  annual_equivalent_cost: string;
  estimated_monthly_unused_cost: string;
  renewing_soon: boolean;
  subscription_status: SubscriptionStatus;
  auto_renewal: boolean;
  notes: string | null;
  renewals: SubscriptionRenewalItem[];
  created_at: string;
  updated_at: string;
}

export interface SubscriptionCreatePayload {
  subscription_name: string;
  service_provider: string;
  subscription_category: SubscriptionCategory;
  subscription_cost: number;
  billing_cycle: BillingCycle;
  subscription_start_date: string;
  next_renewal_date: string;
  total_licenses: number;
  used_licenses: number;
  subscription_status: SubscriptionStatus;
  auto_renewal: boolean;
  notes: string | null;
}

export type SubscriptionUpdatePayload = Partial<SubscriptionCreatePayload>;

export interface DashboardSummary {
  as_of_date_ist: string;
  total_it_assets: number;
  assigned_assets: number;
  available_assets: number;
  under_maintenance_assets: number;
  retired_assets: number;
  total_it_asset_purchase_value: string;
  active_software_subscriptions: number;
  estimated_monthly_subscription_expenses: string;
  estimated_annual_subscription_expenses: string;
  subscriptions_renewing_within_30_days: number;
  assets_with_warranty_expiring_within_30_days: number;
  total_unused_software_licenses: number;
  estimated_monthly_unused_license_cost: string;
}

export interface CategoryExpenseItem {
  category: string;
  monthly_cost: string;
  annual_cost: string;
  subscription_count: number;
}

export interface ProviderExpenseItem {
  provider: string;
  monthly_cost: string;
  annual_cost: string;
  subscription_count: number;
}

export interface AssetDistributionItem {
  label: string;
  count: number;
  total_value: string;
}

export interface LicenseUtilizationItem {
  id: number;
  subscription_name: string;
  service_provider: string;
  total_licenses: number;
  used_licenses: number;
  unused_licenses: number;
  utilization_pct: string;
  is_underutilized: boolean;
  estimated_monthly_unused_cost: string;
}

export interface DashboardExpenses {
  expenses_by_category: CategoryExpenseItem[];
  expenses_by_provider: ProviderExpenseItem[];
  assets_by_category: AssetDistributionItem[];
  assets_by_status: AssetDistributionItem[];
  license_utilization: LicenseUtilizationItem[];
}

export interface UpcomingRenewalItem {
  id: number;
  subscription_name: string;
  service_provider: string;
  subscription_category: string;
  billing_cycle: BillingCycle;
  subscription_cost: string;
  monthly_equivalent_cost: string;
  next_renewal_date: string;
  days_remaining: number;
  auto_renewal: boolean;
}

export interface ExpiringWarrantyItem {
  id: number;
  asset_code: string;
  asset_name: string;
  asset_category: string;
  brand: string;
  asset_status: string;
  assigned_employee_name: string | null;
  warranty_expiry_date: string;
  days_remaining: number;
}

export interface DashboardUpcoming {
  as_of_date_ist: string;
  upcoming_renewals: UpcomingRenewalItem[];
  expiring_warranties: ExpiringWarrantyItem[];
}

export type UserRole = "Admin" | "IT Manager" | "Viewer";

export interface UserProfile {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: UserProfile;
}

export interface BudgetComparison {
  monthly_budget_inr: string;
  alert_threshold_pct: number;
  current_monthly_spend_inr: string;
  variance_inr: string;
  budget_utilization_pct: string;
  near_threshold: boolean;
  over_budget: boolean;
  updated_by: string | null;
  updated_at: string | null;
}

export interface OptimizationRecommendation {
  subscription_id: number;
  subscription_name: string;
  service_provider: string;
  priority: "HIGH" | "MEDIUM";
  reason: string;
  recommended_action: string;
  utilization_pct: string;
  unused_licenses: number;
  estimated_monthly_savings_inr: string;
  estimated_annual_savings_inr: string;
}

export interface RecommendationsResponse {
  total_potential_monthly_savings_inr: string;
  total_potential_annual_savings_inr: string;
  recommendations: OptimizationRecommendation[];
}

export interface ReminderItem {
  subscription_id: number;
  subscription_name: string;
  service_provider: string;
  next_renewal_date: string;
  days_until_renewal: number;
  subscription_cost: string;
  delivery_mode: "SMTP" | "DRY_RUN";
}

export interface ReminderTriggerResponse {
  delivery_mode: "SMTP" | "DRY_RUN";
  recipient_email: string;
  reminders_processed: number;
  items: ReminderItem[];
}
