-- PayAssured Smart IT Asset & Subscription Management System
-- Relational Database Schema (MySQL 8.0+)

CREATE DATABASE IF NOT EXISTS payassured_it_assets
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE payassured_it_assets;

-- 1. Employees Table
CREATE TABLE IF NOT EXISTS employees (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    employee_id VARCHAR(50) NOT NULL,
    employee_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL,
    department VARCHAR(100) NOT NULL,
    employment_status ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_employees_employee_id UNIQUE (employee_id),
    CONSTRAINT uq_employees_email UNIQUE (email),
    INDEX idx_employees_department (department),
    INDEX idx_employees_status (employment_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. IT Assets Table
CREATE TABLE IF NOT EXISTS assets (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    asset_code VARCHAR(50) NOT NULL,
    asset_name VARCHAR(150) NOT NULL,
    asset_category ENUM(
        'Laptop',
        'Desktop',
        'Mobile Phone',
        'Monitor',
        'Networking Equipment',
        'Accessories',
        'Other'
    ) NOT NULL,
    brand VARCHAR(100) NOT NULL,
    model VARCHAR(100) NOT NULL,
    serial_number VARCHAR(120) NOT NULL,
    purchase_date DATE NOT NULL,
    purchase_price DECIMAL(12, 2) NOT NULL,
    warranty_expiry_date DATE NULL,
    asset_status ENUM('Available', 'Assigned', 'Under Maintenance', 'Retired') NOT NULL DEFAULT 'Available',
    assigned_employee_id INT UNSIGNED NULL,
    notes TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_assets_asset_code UNIQUE (asset_code),
    CONSTRAINT fk_assets_employee FOREIGN KEY (assigned_employee_id)
        REFERENCES employees(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT chk_assets_price CHECK (purchase_price > 0),
    CONSTRAINT chk_assets_warranty CHECK (warranty_expiry_date IS NULL OR warranty_expiry_date >= purchase_date),
    INDEX idx_assets_category (asset_category),
    INDEX idx_assets_status (asset_status),
    INDEX idx_assets_assigned_employee (assigned_employee_id),
    INDEX idx_assets_warranty_expiry (warranty_expiry_date),
    INDEX idx_assets_purchase_date (purchase_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Software Subscriptions Table
CREATE TABLE IF NOT EXISTS subscriptions (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    subscription_name VARCHAR(150) NOT NULL,
    service_provider VARCHAR(150) NOT NULL,
    subscription_category ENUM(
        'Productivity Software',
        'Cloud Infrastructure',
        'Artificial Intelligence',
        'Developer Tools',
        'Security',
        'Domain and Hosting',
        'Communication',
        'Other'
    ) NOT NULL,
    subscription_cost DECIMAL(12, 2) NOT NULL,
    billing_cycle ENUM('Monthly', 'Quarterly', 'Half-Yearly', 'Yearly') NOT NULL,
    subscription_start_date DATE NOT NULL,
    next_renewal_date DATE NOT NULL,
    total_licenses INT UNSIGNED NOT NULL,
    used_licenses INT UNSIGNED NOT NULL DEFAULT 0,
    subscription_status ENUM('Active', 'Expired', 'Cancelled') NOT NULL DEFAULT 'Active',
    auto_renewal BOOLEAN NOT NULL DEFAULT TRUE,
    notes TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT chk_sub_cost CHECK (subscription_cost > 0),
    CONSTRAINT chk_sub_total_licenses CHECK (total_licenses > 0),
    CONSTRAINT chk_sub_used_licenses CHECK (used_licenses <= total_licenses),
    CONSTRAINT chk_sub_renewal CHECK (next_renewal_date >= subscription_start_date),
    INDEX idx_sub_status (subscription_status),
    INDEX idx_sub_category (subscription_category),
    INDEX idx_sub_billing_cycle (billing_cycle),
    INDEX idx_sub_next_renewal (next_renewal_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Bonus Audit Table: Asset Assignment & Status History
CREATE TABLE IF NOT EXISTS asset_history (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    asset_id INT UNSIGNED NOT NULL,
    employee_id INT UNSIGNED NULL,
    action ENUM('CREATED', 'ASSIGNED', 'UNASSIGNED', 'STATUS_CHANGED', 'UPDATED') NOT NULL,
    previous_status VARCHAR(50) NULL,
    new_status VARCHAR(50) NULL,
    remarks VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_asset_history_asset FOREIGN KEY (asset_id)
        REFERENCES assets(id)
        ON DELETE CASCADE,
    CONSTRAINT fk_asset_history_employee FOREIGN KEY (employee_id)
        REFERENCES employees(id)
        ON DELETE SET NULL,
    INDEX idx_asset_history_asset_id (asset_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Bonus Audit Table: Subscription Renewal History
CREATE TABLE IF NOT EXISTS subscription_renewals (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    subscription_id INT UNSIGNED NOT NULL,
    previous_renewal_date DATE NOT NULL,
    new_renewal_date DATE NOT NULL,
    billing_cycle ENUM('Monthly', 'Quarterly', 'Half-Yearly', 'Yearly') NOT NULL,
    cost_at_renewal DECIMAL(12, 2) NOT NULL,
    renewed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_sub_renewals_subscription FOREIGN KEY (subscription_id)
        REFERENCES subscriptions(id)
        ON DELETE CASCADE,
    INDEX idx_sub_renewals_sub_id (subscription_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Bonus Security Table: Users & Role-Based Access Control
CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('Admin', 'IT Manager', 'Viewer') NOT NULL DEFAULT 'Viewer',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_users_email UNIQUE (email),
    INDEX idx_users_role (role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Bonus Finance Table: Monthly Technology Budget Configuration
CREATE TABLE IF NOT EXISTS technology_budgets (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    monthly_budget_inr DECIMAL(12, 2) NOT NULL,
    alert_threshold_pct INT UNSIGNED NOT NULL DEFAULT 85,
    updated_by VARCHAR(255) NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT chk_budget_positive CHECK (monthly_budget_inr > 0),
    CONSTRAINT chk_budget_threshold CHECK (alert_threshold_pct BETWEEN 1 AND 100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Bonus Operations Table: Renewal Reminder Logs
CREATE TABLE IF NOT EXISTS reminder_logs (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    subscription_id INT UNSIGNED NOT NULL,
    recipient_email VARCHAR(255) NOT NULL,
    days_until_renewal INT NOT NULL,
    delivery_mode ENUM('SMTP', 'DRY_RUN') NOT NULL DEFAULT 'DRY_RUN',
    sent_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_reminder_logs_sub FOREIGN KEY (subscription_id)
        REFERENCES subscriptions(id)
        ON DELETE CASCADE,
    INDEX idx_reminder_logs_sub_id (subscription_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
