-- PayAssured Smart IT Asset & Subscription Management System
-- Sample Seed Data (Fictional Employees & Illustrative INR Values)

USE payassured_it_assets;

-- Clear existing data in reverse dependency order for idempotent re-seeding
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE reminder_logs;
TRUNCATE TABLE technology_budgets;
TRUNCATE TABLE users;
TRUNCATE TABLE subscription_renewals;
TRUNCATE TABLE asset_history;
TRUNCATE TABLE assets;
TRUNCATE TABLE subscriptions;
TRUNCATE TABLE employees;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Employees (6 fictional employees: 5 Active, 1 Inactive)
INSERT INTO employees (employee_id, employee_name, email, department, employment_status) VALUES
('EMP-1001', 'Aarav Sharma', 'aarav.sharma@example.com', 'Engineering', 'Active'),
('EMP-1002', 'Priya Nair', 'priya.nair@example.com', 'Finance', 'Active'),
('EMP-1003', 'Rohan Verma', 'rohan.verma@example.com', 'Product', 'Active'),
('EMP-1004', 'Sneha Iyer', 'sneha.iyer@example.com', 'Operations', 'Active'),
('EMP-1005', 'Vikram Kulkarni', 'vikram.kulkarni@example.com', 'Engineering', 'Active'),
('EMP-1006', 'Meera Deshmukh', 'meera.deshmukh@example.com', 'Human Resources', 'Inactive');

-- 2. IT Assets (12 assets across all categories, statuses, and upcoming warranties)
INSERT INTO assets (
    asset_code, asset_name, asset_category, brand, model, serial_number,
    purchase_date, purchase_price, warranty_expiry_date, asset_status, assigned_employee_id, notes
) VALUES
('AST-001', 'MacBook Pro 14 M3', 'Laptop', 'Apple', 'MacBook Pro 14"', 'SN-MBP-88421',
 DATE_SUB(CURDATE(), INTERVAL 355 DAY), 185000.00, DATE_ADD(CURDATE(), INTERVAL 10 DAY), 'Assigned', 1, 'Primary backend engineering workstation'),
('AST-002', 'ThinkPad X1 Carbon Gen 11', 'Laptop', 'Lenovo', 'X1 Carbon G11', 'SN-LNV-44120',
 DATE_SUB(CURDATE(), INTERVAL 345 DAY), 142000.00, DATE_ADD(CURDATE(), INTERVAL 20 DAY), 'Assigned', 2, 'Finance modeling laptop'),
('AST-003', 'Dell OptiPlex 7010', 'Desktop', 'Dell', 'OptiPlex 7010', 'SN-DEL-99231',
 DATE_SUB(CURDATE(), INTERVAL 200 DAY), 78000.00, DATE_ADD(CURDATE(), INTERVAL 165 DAY), 'Available', NULL, 'Ready for new engineering hire'),
('AST-004', 'iPhone 15 Pro', 'Mobile Phone', 'Apple', 'iPhone 15 Pro 256GB', 'SN-IPH-77312',
 DATE_SUB(CURDATE(), INTERVAL 180 DAY), 129900.00, DATE_ADD(CURDATE(), INTERVAL 185 DAY), 'Assigned', 3, 'Product testing & QA device'),
('AST-005', 'LG UltraFine 27 4K', 'Monitor', 'LG', '27UN850-W', 'SN-LG-55210',
 DATE_SUB(CURDATE(), INTERVAL 340 DAY), 42500.00, DATE_ADD(CURDATE(), INTERVAL 25 DAY), 'Assigned', 1, 'Dual-display setup'),
('AST-006', 'Dell UltraSharp 27', 'Monitor', 'Dell', 'U2723QE', 'SN-DEL-66104',
 DATE_SUB(CURDATE(), INTERVAL 120 DAY), 54000.00, DATE_ADD(CURDATE(), INTERVAL 245 DAY), 'Available', NULL, 'Spare 4K USB-C monitor in Pune office'),
('AST-007', 'Cisco Meraki MX68', 'Networking Equipment', 'Cisco', 'Meraki MX68', 'SN-CSC-33019',
 DATE_SUB(CURDATE(), INTERVAL 400 DAY), 95000.00, DATE_ADD(CURDATE(), INTERVAL 330 DAY), 'Assigned', 4, 'Managed by Operations IT team'),
('AST-008', 'MacBook Air M2', 'Laptop', 'Apple', 'MacBook Air 13"', 'SN-MBA-11298',
 DATE_SUB(CURDATE(), INTERVAL 500 DAY), 114900.00, DATE_ADD(CURDATE(), INTERVAL 90 DAY), 'Under Maintenance', NULL, 'Battery replacement in progress'),
('AST-009', 'Logitech MX Master 3S', 'Accessories', 'Logitech', 'MX Master 3S', 'SN-LOG-22901',
 DATE_SUB(CURDATE(), INTERVAL 90 DAY), 9495.00, DATE_ADD(CURDATE(), INTERVAL 275 DAY), 'Assigned', 5, 'Ergonomic mouse'),
('AST-010', 'YubiKey 5C NFC', 'Other', 'Yubico', '5C NFC', 'SN-YBK-90112',
 DATE_SUB(CURDATE(), INTERVAL 60 DAY), 5500.00, DATE_ADD(CURDATE(), INTERVAL 305 DAY), 'Available', NULL, 'Hardware MFA security key'),
('AST-011', 'HP EliteBook 840 G7', 'Laptop', 'HP', 'EliteBook 840', 'SN-HP-10045',
 DATE_SUB(CURDATE(), INTERVAL 1100 DAY), 88000.00, DATE_SUB(CURDATE(), INTERVAL 5 DAY), 'Retired', NULL, 'Decommissioned after 3-year lifecycle'),
('AST-012', 'Samsung Galaxy S24', 'Mobile Phone', 'Samsung', 'Galaxy S24 128GB', 'SN-SAM-64321',
 DATE_SUB(CURDATE(), INTERVAL 45 DAY), 74999.00, DATE_ADD(CURDATE(), INTERVAL 320 DAY), 'Available', NULL, 'Android QA test device');

-- 3. Software Subscriptions (9 subscriptions across all cycles, statuses, upcoming renewals, and <50% utilization)
INSERT INTO subscriptions (
    subscription_name, service_provider, subscription_category, subscription_cost, billing_cycle,
    subscription_start_date, next_renewal_date, total_licenses, used_licenses,
    subscription_status, auto_renewal, notes
) VALUES
('Google Workspace Business', 'Google', 'Productivity Software', 18000.00, 'Monthly',
 DATE_SUB(CURDATE(), INTERVAL 6 MONTH), DATE_ADD(CURDATE(), INTERVAL 6 DAY), 25, 22,
 'Active', TRUE, 'Corporate email, Drive, and Meet'),
('GitHub Enterprise', 'GitHub', 'Developer Tools', 72000.00, 'Yearly',
 DATE_SUB(CURDATE(), INTERVAL 11 MONTH), DATE_ADD(CURDATE(), INTERVAL 14 DAY), 20, 16,
 'Active', TRUE, 'Source control and CI/CD runners'),
('AWS Cloud Production', 'Amazon Web Services', 'Cloud Infrastructure', 135000.00, 'Quarterly',
 DATE_SUB(CURDATE(), INTERVAL 2 MONTH), DATE_ADD(CURDATE(), INTERVAL 22 DAY), 10, 8,
 'Active', TRUE, 'Production VPC, RDS, and ECS workloads'),
('OpenAI API Team', 'OpenAI', 'Artificial Intelligence', 24000.00, 'Monthly',
 DATE_SUB(CURDATE(), INTERVAL 4 MONTH), DATE_ADD(CURDATE(), INTERVAL 40 DAY), 15, 5,
 'Active', TRUE, 'Underutilized seats — review allocation'),
('Slack Pro', 'Salesforce', 'Communication', 36000.00, 'Half-Yearly',
 DATE_SUB(CURDATE(), INTERVAL 5 MONTH), DATE_ADD(CURDATE(), INTERVAL 28 DAY), 30, 12,
 'Active', FALSE, '40% utilization — candidate for seat downgrade'),
('Cloudflare Business', 'Cloudflare', 'Security', 48000.00, 'Yearly',
 DATE_SUB(CURDATE(), INTERVAL 3 MONTH), DATE_ADD(CURDATE(), INTERVAL 270 DAY), 5, 5,
 'Active', TRUE, 'WAF, DNS, and Zero Trust tunnels'),
('GoDaddy Domains Portfolio', 'GoDaddy', 'Domain and Hosting', 18000.00, 'Yearly',
 DATE_SUB(CURDATE(), INTERVAL 8 MONTH), DATE_ADD(CURDATE(), INTERVAL 120 DAY), 12, 10,
 'Active', TRUE, 'Corporate and product domain renewals'),
('Jira Software Standard', 'Atlassian', 'Other', 15000.00, 'Monthly',
 DATE_SUB(CURDATE(), INTERVAL 10 MONTH), DATE_SUB(CURDATE(), INTERVAL 15 DAY), 20, 8,
 'Cancelled', FALSE, 'Migrated to Linear — excluded from active spend'),
('Zoom Workplace Pro', 'Zoom', 'Communication', 22000.00, 'Quarterly',
 DATE_SUB(CURDATE(), INTERVAL 9 MONTH), DATE_SUB(CURDATE(), INTERVAL 3 DAY), 15, 6,
 'Expired', FALSE, 'Replaced by Google Meet — excluded from active spend');

-- 4. Initial Asset History Entries
INSERT INTO asset_history (asset_id, employee_id, action, previous_status, new_status, remarks) VALUES
(1, 1, 'ASSIGNED', 'Available', 'Assigned', 'Initial seed assignment to Aarav Sharma'),
(2, 2, 'ASSIGNED', 'Available', 'Assigned', 'Initial seed assignment to Priya Nair'),
(4, 3, 'ASSIGNED', 'Available', 'Assigned', 'Initial seed assignment to Rohan Verma'),
(5, 1, 'ASSIGNED', 'Available', 'Assigned', 'Initial seed assignment to Aarav Sharma'),
(7, 4, 'ASSIGNED', 'Available', 'Assigned', 'Initial seed assignment to Sneha Iyer'),
(9, 5, 'ASSIGNED', 'Available', 'Assigned', 'Initial seed assignment to Vikram Kulkarni');

-- 5. Demo RBAC Users (Passwords: Admin@123, Manager@123, Viewer@123)
INSERT INTO users (email, full_name, password_hash, role, is_active) VALUES
('admin@payassured.local', 'PayAssured Admin', '$2b$12$1Xv3FUmFS9ZrOXoq8G3JU..CFgJuZIlPh8AvkRpyFJKB6RjiWe3Ea', 'Admin', TRUE),
('manager@payassured.local', 'IT Operations Manager', '$2b$12$QKlq03L62CfnDLEjzRsGb.6FrvLYAI.mEEO93QN4uJUrNZmlWTWFO', 'IT Manager', TRUE),
('viewer@payassured.local', 'Finance Auditor', '$2b$12$IqSIt5c5EX9tH9LfqSPUp.2pVuolCW.rzxsbzoyvUkDxtX5y8LY9q', 'Viewer', TRUE);

-- 6. Default Monthly Technology Budget
INSERT INTO technology_budgets (monthly_budget_inr, alert_threshold_pct, updated_by) VALUES
(125000.00, 85, 'admin@payassured.local');
