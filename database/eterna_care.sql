-- ============================================================================
-- EternaCare — Complete phpMyAdmin-Importable MySQL Database Dump
-- Includes 27 Normalized 3NF Tables + Demonstration Seed Records (All 5 Actors)
-- Import directly in XAMPP phpMyAdmin or run: node database/apply-db.mjs
-- ============================================================================

-- ============================================================================
-- EternaCare — Funeral Service and Memorial Management System
-- Migration 001: Normalized 3NF Relational Schema (27 Tables, MySQL / MariaDB)
-- Organization: MCC Funeral Corporation — Menzi, Mati City, Davao Oriental
-- ============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS `eterna_care`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `eterna_care`;

DROP TABLE IF EXISTS `audit_logs`;
DROP TABLE IF EXISTS `webhook_events`;
DROP TABLE IF EXISTS `notification_attempts`;
DROP TABLE IF EXISTS `notifications`;
DROP TABLE IF EXISTS `documents`;
DROP TABLE IF EXISTS `supplier_deliveries`;
DROP TABLE IF EXISTS `purchase_order_items`;
DROP TABLE IF EXISTS `purchase_orders`;
DROP TABLE IF EXISTS `suppliers`;
DROP TABLE IF EXISTS `stock_adjustments`;
DROP TABLE IF EXISTS `product_reservations`;
DROP TABLE IF EXISTS `inventory`;
DROP TABLE IF EXISTS `memorial_products`;
DROP TABLE IF EXISTS `official_receipts`;
DROP TABLE IF EXISTS `payments`;
DROP TABLE IF EXISTS `pre_need_installments`;
DROP TABLE IF EXISTS `pre_need_contracts`;
DROP TABLE IF EXISTS `funeral_case_milestones`;
DROP TABLE IF EXISTS `funeral_cases`;
DROP TABLE IF EXISTS `staff_members`;
DROP TABLE IF EXISTS `chapel_facilities`;
DROP TABLE IF EXISTS `funeral_packages`;
DROP TABLE IF EXISTS `customer_inquiries`;
DROP TABLE IF EXISTS `customers`;
DROP TABLE IF EXISTS `user_sessions`;
DROP TABLE IF EXISTS `users`;
DROP TABLE IF EXISTS `roles`;

-- 1. ROLES & PERMISSIONS
CREATE TABLE `roles` (
  `role_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `actor_code` VARCHAR(12) NOT NULL,
  `role_name` VARCHAR(80) NOT NULL,
  `description` VARCHAR(255) NOT NULL,
  `permissions_json` LONGTEXT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`role_id`),
  UNIQUE KEY `uk_roles_actor_code` (`actor_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. USERS & AUTHENTICATION
CREATE TABLE `users` (
  `user_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `role_id` INT UNSIGNED NOT NULL,
  `full_name` VARCHAR(140) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `mobile_no` VARCHAR(32) DEFAULT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `failed_login_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `locked_until` DATETIME DEFAULT NULL,
  `last_login_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `uk_users_email` (`email`),
  KEY `idx_users_role_id` (`role_id`),
  CONSTRAINT `fk_users_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`role_id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. USER SESSIONS (HttpOnly Session Store)
CREATE TABLE `user_sessions` (
  `session_id` CHAR(64) NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `ip_address` VARCHAR(45) DEFAULT NULL,
  `user_agent` VARCHAR(255) DEFAULT NULL,
  `expires_at` DATETIME NOT NULL,
  `revoked_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`session_id`),
  KEY `idx_sessions_user_id` (`user_id`),
  KEY `idx_sessions_expires_at` (`expires_at`),
  CONSTRAINT `fk_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. CUSTOMERS & FAMILY PROFILES (Module A)
CREATE TABLE `customers` (
  `customer_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED DEFAULT NULL,
  `full_name` VARCHAR(150) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `mobile_no` VARCHAR(32) NOT NULL,
  `address_barangay` VARCHAR(160) NOT NULL DEFAULT 'Menzi',
  `city_municipality` VARCHAR(120) NOT NULL DEFAULT 'Mati City, Davao Oriental',
  `dpa_consent_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_by` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`customer_id`),
  UNIQUE KEY `uk_customers_user_id` (`user_id`),
  KEY `idx_customers_email` (`email`),
  CONSTRAINT `fk_customers_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_customers_creator` FOREIGN KEY (`created_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. FUNERAL SERVICE PACKAGES
CREATE TABLE `funeral_packages` (
  `package_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `package_code` VARCHAR(40) NOT NULL,
  `package_name` VARCHAR(140) NOT NULL,
  `service_tier` ENUM('STANDARD','HERITAGE','EXECUTIVE') NOT NULL,
  `base_price` DECIMAL(12,2) NOT NULL,
  `highlights_json` LONGTEXT NOT NULL,
  `inclusions_json` LONGTEXT NOT NULL,
  `image_path` VARCHAR(255) NOT NULL,
  `badge_label` VARCHAR(60) DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`package_id`),
  UNIQUE KEY `uk_packages_code` (`package_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. CHAPEL FACILITIES (Standardized 4 Mati Chapels)
CREATE TABLE `chapel_facilities` (
  `chapel_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `chapel_code` VARCHAR(32) NOT NULL,
  `chapel_name` VARCHAR(140) NOT NULL,
  `capacity` INT UNSIGNED NOT NULL,
  `daily_rate` DECIMAL(12,2) NOT NULL,
  `status` ENUM('AVAILABLE','RESERVED','OCCUPIED','MAINTENANCE') NOT NULL DEFAULT 'AVAILABLE',
  `description` VARCHAR(255) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`chapel_id`),
  UNIQUE KEY `uk_chapels_code` (`chapel_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. STAFF, EMBALMERS & DRIVERS
CREATE TABLE `staff_members` (
  `staff_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED DEFAULT NULL,
  `staff_code` VARCHAR(32) NOT NULL,
  `full_name` VARCHAR(140) NOT NULL,
  `specialty_role` ENUM('FUNERAL_DIRECTOR','LICENSED_EMBALMER','CEREMONIAL_DRIVER','INTAKE_CSR','CASHIER','INVENTORY_CLERK') NOT NULL,
  `license_no` VARCHAR(64) NOT NULL,
  `mobile_no` VARCHAR(32) DEFAULT NULL,
  `availability_status` ENUM('AVAILABLE','ON_DUTY','ASSIGNED','OFF_DUTY') NOT NULL DEFAULT 'AVAILABLE',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`staff_id`),
  UNIQUE KEY `uk_staff_code` (`staff_code`),
  KEY `idx_staff_specialty` (`specialty_role`),
  CONSTRAINT `fk_staff_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. FUNERAL CASES (Module B)
CREATE TABLE `funeral_cases` (
  `case_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `case_number` VARCHAR(40) NOT NULL,
  `customer_id` INT UNSIGNED NOT NULL,
  `package_id` INT UNSIGNED NOT NULL,
  `chapel_id` INT UNSIGNED DEFAULT NULL,
  `director_staff_id` INT UNSIGNED DEFAULT NULL,
  `embalmer_staff_id` INT UNSIGNED DEFAULT NULL,
  `driver_staff_id` INT UNSIGNED DEFAULT NULL,
  `deceased_full_name` VARCHAR(150) NOT NULL,
  `date_of_birth` DATE DEFAULT NULL,
  `date_of_death` DATE DEFAULT NULL,
  `death_cert_ref` VARCHAR(80) DEFAULT NULL,
  `pd856_verified` TINYINT(1) NOT NULL DEFAULT 0,
  `pd856_verified_at` DATETIME DEFAULT NULL,
  `current_stage` ENUM('INTAKE','EMBALMING','CHAPEL_VIEWING','INTERMENT','COMPLETED') NOT NULL DEFAULT 'INTAKE',
  `viewing_start` DATETIME DEFAULT NULL,
  `viewing_end` DATETIME DEFAULT NULL,
  `interment_datetime` DATETIME DEFAULT NULL,
  `total_contract_amount` DECIMAL(12,2) NOT NULL,
  `notes` TEXT DEFAULT NULL,
  `created_by` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`case_id`),
  UNIQUE KEY `uk_cases_number` (`case_number`),
  KEY `idx_cases_customer` (`customer_id`),
  KEY `idx_cases_chapel_window` (`chapel_id`, `viewing_start`, `viewing_end`),
  KEY `idx_cases_stage` (`current_stage`),
  CONSTRAINT `fk_cases_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`customer_id`),
  CONSTRAINT `fk_cases_package` FOREIGN KEY (`package_id`) REFERENCES `funeral_packages` (`package_id`),
  CONSTRAINT `fk_cases_chapel` FOREIGN KEY (`chapel_id`) REFERENCES `chapel_facilities` (`chapel_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_cases_director` FOREIGN KEY (`director_staff_id`) REFERENCES `staff_members` (`staff_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_cases_embalmer` FOREIGN KEY (`embalmer_staff_id`) REFERENCES `staff_members` (`staff_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_cases_driver` FOREIGN KEY (`driver_staff_id`) REFERENCES `staff_members` (`staff_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. CUSTOMER INQUIRIES (Module A -> B Conversion)
CREATE TABLE `customer_inquiries` (
  `inquiry_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `customer_id` INT UNSIGNED DEFAULT NULL,
  `contact_name` VARCHAR(150) NOT NULL,
  `contact_phone` VARCHAR(32) NOT NULL,
  `contact_email` VARCHAR(160) DEFAULT NULL,
  `inquiry_type` ENUM('IMMEDIATE_AT_NEED','PACKAGE_QUOTE','PRE_NEED_INQUIRY','GENERAL') NOT NULL DEFAULT 'IMMEDIATE_AT_NEED',
  `preferred_package_id` INT UNSIGNED DEFAULT NULL,
  `preferred_chapel_name` VARCHAR(140) DEFAULT NULL,
  `estimated_amount` DECIMAL(12,2) DEFAULT NULL,
  `notes` TEXT DEFAULT NULL,
  `status` ENUM('NEW','CONTACTED','CONVERTED','CLOSED') NOT NULL DEFAULT 'NEW',
  `converted_case_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`inquiry_id`),
  KEY `idx_inquiries_status` (`status`),
  KEY `idx_inquiries_customer` (`customer_id`),
  CONSTRAINT `fk_inquiries_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`customer_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_inquiries_package` FOREIGN KEY (`preferred_package_id`) REFERENCES `funeral_packages` (`package_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_inquiries_case` FOREIGN KEY (`converted_case_id`) REFERENCES `funeral_cases` (`case_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. FUNERAL CASE MILESTONES (5-Stage Stepper)
CREATE TABLE `funeral_case_milestones` (
  `milestone_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `case_id` INT UNSIGNED NOT NULL,
  `step_order` TINYINT UNSIGNED NOT NULL,
  `stage_code` ENUM('INTAKE','EMBALMING','CHAPEL_VIEWING','INTERMENT','COMPLETED') NOT NULL,
  `stage_title` VARCHAR(120) NOT NULL,
  `status` ENUM('DONE','ACTIVE','UPCOMING') NOT NULL DEFAULT 'UPCOMING',
  `completed_at` DATETIME DEFAULT NULL,
  `updated_by` INT UNSIGNED DEFAULT NULL,
  PRIMARY KEY (`milestone_id`),
  UNIQUE KEY `uk_case_milestone_step` (`case_id`, `step_order`),
  CONSTRAINT `fk_milestones_case` FOREIGN KEY (`case_id`) REFERENCES `funeral_cases` (`case_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. DOCUMENTS (Uploaded Pre-Need Agreements & Attachments)
CREATE TABLE `documents` (
  `document_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `owner_type` ENUM('PRE_NEED_CONTRACT','FUNERAL_CASE','CUSTOMER') NOT NULL,
  `owner_id` INT UNSIGNED NOT NULL,
  `original_filename` VARCHAR(220) NOT NULL,
  `stored_filename` VARCHAR(220) NOT NULL,
  `mime_type` VARCHAR(100) NOT NULL,
  `size_bytes` INT UNSIGNED NOT NULL,
  `storage_provider` ENUM('local','firebase') NOT NULL DEFAULT 'local',
  `uploaded_by` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`document_id`),
  UNIQUE KEY `uk_documents_stored` (`stored_filename`),
  KEY `idx_documents_owner` (`owner_type`, `owner_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. PRE-NEED CONTRACTS (Module C — R.A. 9829 Administrative Records)
CREATE TABLE `pre_need_contracts` (
  `contract_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `contract_number` VARCHAR(60) NOT NULL,
  `customer_id` INT UNSIGNED NOT NULL,
  `package_id` INT UNSIGNED NOT NULL,
  `authorized_issuer` VARCHAR(160) NOT NULL DEFAULT 'Eternal Plans Philippines (IC-Authorized)',
  `plan_title` VARCHAR(160) NOT NULL,
  `term_months` INT UNSIGNED NOT NULL DEFAULT 36,
  `contract_price` DECIMAL(12,2) NOT NULL,
  `downpayment_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `total_paid` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `remaining_balance` DECIMAL(12,2) NOT NULL,
  `enrollment_date` DATE NOT NULL,
  `maturity_date` DATE NOT NULL,
  `reminders_enabled` TINYINT(1) NOT NULL DEFAULT 1,
  `agreement_document_id` INT UNSIGNED DEFAULT NULL,
  `status` ENUM('ACTIVE','COMPLETED','CANCELLED') NOT NULL DEFAULT 'ACTIVE',
  `created_by` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`contract_id`),
  UNIQUE KEY `uk_pre_need_contract_number` (`contract_number`),
  KEY `idx_pre_need_customer` (`customer_id`),
  CONSTRAINT `fk_pre_need_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`customer_id`),
  CONSTRAINT `fk_pre_need_package` FOREIGN KEY (`package_id`) REFERENCES `funeral_packages` (`package_id`),
  CONSTRAINT `fk_pre_need_document` FOREIGN KEY (`agreement_document_id`) REFERENCES `documents` (`document_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. PRE-NEED INSTALLMENTS (36-Month Schedule)
CREATE TABLE `pre_need_installments` (
  `installment_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `contract_id` INT UNSIGNED NOT NULL,
  `installment_no` INT UNSIGNED NOT NULL,
  `label` VARCHAR(60) NOT NULL,
  `due_date` DATE NOT NULL,
  `amount_due` DECIMAL(12,2) NOT NULL,
  `amount_paid` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `status` ENUM('PAID','DUE_SOON','OVERDUE','UPCOMING') NOT NULL DEFAULT 'UPCOMING',
  `paid_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`installment_id`),
  UNIQUE KEY `uk_contract_installment_no` (`contract_id`, `installment_no`),
  KEY `idx_installments_due_status` (`due_date`, `status`),
  CONSTRAINT `fk_installments_contract` FOREIGN KEY (`contract_id`) REFERENCES `pre_need_contracts` (`contract_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. PAYMENTS (Module E)
CREATE TABLE `payments` (
  `payment_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `idempotency_key` VARCHAR(96) NOT NULL,
  `customer_id` INT UNSIGNED NOT NULL,
  `case_id` INT UNSIGNED DEFAULT NULL,
  `contract_id` INT UNSIGNED DEFAULT NULL,
  `installment_id` INT UNSIGNED DEFAULT NULL,
  `payer_name` VARCHAR(150) NOT NULL,
  `particulars` VARCHAR(220) NOT NULL,
  `payment_channel` ENUM('CASH','CHECK','QR_PH','GCASH','MAYA','CARD') NOT NULL,
  `amount` DECIMAL(12,2) NOT NULL,
  `external_ref` VARCHAR(96) DEFAULT NULL,
  `hmac_verified` TINYINT(1) NOT NULL DEFAULT 0,
  `xero_sync_status` ENUM('PENDING','SYNCED') NOT NULL DEFAULT 'PENDING',
  `xero_journal_id` VARCHAR(60) DEFAULT NULL,
  `verification_status` ENUM('VERIFIED','PENDING_REVIEW','VOIDED') NOT NULL DEFAULT 'VERIFIED',
  `recorded_by` INT UNSIGNED DEFAULT NULL,
  `paid_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`payment_id`),
  UNIQUE KEY `uk_payments_idempotency` (`idempotency_key`),
  UNIQUE KEY `uk_payments_installment_once` (`installment_id`),
  KEY `idx_payments_customer` (`customer_id`),
  KEY `idx_payments_paid_at` (`paid_at`),
  CONSTRAINT `fk_payments_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`customer_id`),
  CONSTRAINT `fk_payments_case` FOREIGN KEY (`case_id`) REFERENCES `funeral_cases` (`case_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_payments_contract` FOREIGN KEY (`contract_id`) REFERENCES `pre_need_contracts` (`contract_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_payments_installment` FOREIGN KEY (`installment_id`) REFERENCES `pre_need_installments` (`installment_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. OFFICIAL RECEIPTS (80mm & Digital ORs)
CREATE TABLE `official_receipts` (
  `receipt_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `receipt_number` VARCHAR(40) NOT NULL,
  `payment_id` INT UNSIGNED NOT NULL,
  `customer_id` INT UNSIGNED NOT NULL,
  `issued_to` VARCHAR(150) NOT NULL,
  `particulars` VARCHAR(220) NOT NULL,
  `reference_code` VARCHAR(60) NOT NULL,
  `amount` DECIMAL(12,2) NOT NULL,
  `payment_channel` ENUM('CASH','CHECK','QR_PH','GCASH','MAYA','CARD') NOT NULL,
  `external_ref` VARCHAR(96) DEFAULT NULL,
  `balance_after` DECIMAL(12,2) DEFAULT NULL,
  `cashier_name` VARCHAR(120) NOT NULL DEFAULT 'Rosario Mendoza',
  `issued_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`receipt_id`),
  UNIQUE KEY `uk_receipts_number` (`receipt_number`),
  UNIQUE KEY `uk_receipts_payment` (`payment_id`),
  CONSTRAINT `fk_receipts_payment` FOREIGN KEY (`payment_id`) REFERENCES `payments` (`payment_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_receipts_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`customer_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. MEMORIAL PRODUCTS (Module D)
CREATE TABLE `memorial_products` (
  `product_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `sku` VARCHAR(40) NOT NULL,
  `product_name` VARCHAR(150) NOT NULL,
  `category` ENUM('Caskets','Urns','Gravestones & Plaques') NOT NULL,
  `material` ENUM('Hardwood','Metal','Marble','Granite') NOT NULL,
  `material_detail` VARCHAR(80) NOT NULL,
  `dimensions` VARCHAR(80) NOT NULL,
  `unit_price` DECIMAL(12,2) NOT NULL,
  `engraving_available` TINYINT(1) NOT NULL DEFAULT 1,
  `image_path` VARCHAR(255) NOT NULL,
  `description` TEXT NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`product_id`),
  UNIQUE KEY `uk_products_sku` (`sku`),
  KEY `idx_products_category` (`category`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 17. INVENTORY (Module F — Atomic Stock Locks)
CREATE TABLE `inventory` (
  `inventory_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id` INT UNSIGNED NOT NULL,
  `qty_on_hand` INT NOT NULL DEFAULT 0,
  `qty_reserved` INT NOT NULL DEFAULT 0,
  `reorder_threshold` INT NOT NULL DEFAULT 2,
  `warehouse_bin` VARCHAR(40) NOT NULL DEFAULT 'MENZI-A1',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`inventory_id`),
  UNIQUE KEY `uk_inventory_product` (`product_id`),
  CONSTRAINT `fk_inventory_product` FOREIGN KEY (`product_id`) REFERENCES `memorial_products` (`product_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 18. PRODUCT RESERVATIONS (TC-08 Last-Unit Conflict Protection)
CREATE TABLE `product_reservations` (
  `reservation_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `reservation_code` VARCHAR(40) NOT NULL,
  `product_id` INT UNSIGNED NOT NULL,
  `customer_id` INT UNSIGNED NOT NULL,
  `case_id` INT UNSIGNED DEFAULT NULL,
  `contract_id` INT UNSIGNED DEFAULT NULL,
  `quantity` INT UNSIGNED NOT NULL DEFAULT 1,
  `reserved_price` DECIMAL(12,2) NOT NULL,
  `inscription_notes` VARCHAR(255) DEFAULT NULL,
  `status` ENUM('ACTIVE_HOLD','CONFIRMED','RELEASED','FULFILLED') NOT NULL DEFAULT 'ACTIVE_HOLD',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`reservation_id`),
  UNIQUE KEY `uk_reservation_code` (`reservation_code`),
  KEY `idx_reservations_customer` (`customer_id`),
  KEY `idx_reservations_case` (`case_id`),
  CONSTRAINT `fk_reservations_product` FOREIGN KEY (`product_id`) REFERENCES `memorial_products` (`product_id`),
  CONSTRAINT `fk_reservations_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`customer_id`),
  CONSTRAINT `fk_reservations_case` FOREIGN KEY (`case_id`) REFERENCES `funeral_cases` (`case_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_reservations_contract` FOREIGN KEY (`contract_id`) REFERENCES `pre_need_contracts` (`contract_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 19. STOCK ADJUSTMENTS & MOVEMENT HISTORY (TC-09 Reason-Coded)
CREATE TABLE `stock_adjustments` (
  `adjustment_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id` INT UNSIGNED NOT NULL,
  `previous_qty` INT NOT NULL,
  `adjustment_qty` INT NOT NULL,
  `new_qty` INT NOT NULL,
  `movement_type` ENUM('STOCK_IN','STOCK_OUT','MANUAL_ADJUSTMENT','RESERVATION_HOLD','DELIVERY_RECEIPT') NOT NULL,
  `reason_code` ENUM('Transit Damage','Spoilage','Recount','Inventory Correction','Lost or Missing Item','Supplier Delivery','Customer Reservation','Other') NOT NULL,
  `notes` VARCHAR(255) DEFAULT NULL,
  `adjusted_by` INT UNSIGNED DEFAULT NULL,
  `adjusted_by_name` VARCHAR(140) NOT NULL DEFAULT 'System',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`adjustment_id`),
  KEY `idx_adjustments_product` (`product_id`),
  KEY `idx_adjustments_created` (`created_at`),
  CONSTRAINT `fk_adjustments_product` FOREIGN KEY (`product_id`) REFERENCES `memorial_products` (`product_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 20. SUPPLIERS (Module G)
CREATE TABLE `suppliers` (
  `supplier_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `supplier_code` VARCHAR(32) NOT NULL,
  `supplier_name` VARCHAR(160) NOT NULL,
  `contact_person` VARCHAR(120) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `phone` VARCHAR(40) NOT NULL,
  `address` VARCHAR(220) NOT NULL,
  `integration_mode` ENUM('Supplier Web Portal','Structured CSV Import','Secure Email PO') NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`supplier_id`),
  UNIQUE KEY `uk_suppliers_code` (`supplier_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 21. PURCHASE ORDERS
CREATE TABLE `purchase_orders` (
  `po_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `po_number` VARCHAR(40) NOT NULL,
  `supplier_id` INT UNSIGNED NOT NULL,
  `order_date` DATE NOT NULL,
  `expected_delivery` DATE NOT NULL,
  `total_cost` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `approval_status` ENUM('PENDING_APPROVAL','APPROVED','ON_HOLD','REJECTED') NOT NULL DEFAULT 'PENDING_APPROVAL',
  `delivery_status` ENUM('AWAITING_APPROVAL','SENT','PARTIAL','DELIVERED') NOT NULL DEFAULT 'AWAITING_APPROVAL',
  `approved_by` INT UNSIGNED DEFAULT NULL,
  `created_by` INT UNSIGNED DEFAULT NULL,
  `notes` VARCHAR(255) DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`po_id`),
  UNIQUE KEY `uk_po_number` (`po_number`),
  KEY `idx_po_supplier` (`supplier_id`),
  CONSTRAINT `fk_po_supplier` FOREIGN KEY (`supplier_id`) REFERENCES `suppliers` (`supplier_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 22. PURCHASE ORDER ITEMS
CREATE TABLE `purchase_order_items` (
  `po_item_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `po_id` INT UNSIGNED NOT NULL,
  `product_id` INT UNSIGNED DEFAULT NULL,
  `sku` VARCHAR(40) NOT NULL,
  `item_description` VARCHAR(200) NOT NULL,
  `ordered_qty` INT UNSIGNED NOT NULL,
  `received_qty` INT UNSIGNED NOT NULL DEFAULT 0,
  `unit_cost` DECIMAL(12,2) NOT NULL,
  `line_total` DECIMAL(12,2) NOT NULL,
  PRIMARY KEY (`po_item_id`),
  KEY `idx_po_items_po` (`po_id`),
  CONSTRAINT `fk_po_items_po` FOREIGN KEY (`po_id`) REFERENCES `purchase_orders` (`po_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_po_items_product` FOREIGN KEY (`product_id`) REFERENCES `memorial_products` (`product_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 23. SUPPLIER DELIVERIES (TC-10 Partial & Full Deliveries)
CREATE TABLE `supplier_deliveries` (
  `delivery_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `po_id` INT UNSIGNED NOT NULL,
  `po_item_id` INT UNSIGNED NOT NULL,
  `received_qty` INT UNSIGNED NOT NULL,
  `delivery_reference` VARCHAR(80) NOT NULL,
  `received_by` INT UNSIGNED DEFAULT NULL,
  `received_by_name` VARCHAR(140) NOT NULL DEFAULT 'Inventory Desk',
  `notes` VARCHAR(255) DEFAULT NULL,
  `delivered_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`delivery_id`),
  KEY `idx_deliveries_po` (`po_id`),
  CONSTRAINT `fk_deliveries_po` FOREIGN KEY (`po_id`) REFERENCES `purchase_orders` (`po_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_deliveries_po_item` FOREIGN KEY (`po_item_id`) REFERENCES `purchase_order_items` (`po_item_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 24. NOTIFICATIONS (Module H — Persistent Outbox & Family Drawer)
CREATE TABLE `notifications` (
  `notification_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `customer_id` INT UNSIGNED DEFAULT NULL,
  `recipient_address` VARCHAR(160) NOT NULL,
  `channel` ENUM('SMS','EMAIL','IN_APP') NOT NULL,
  `template_type` ENUM('BOOKING_CONFIRMATION','DIGITAL_RECEIPT','T5_REMINDER','ORDER_UPDATE','PERMIT_CLEARED','SYSTEM_ALERT') NOT NULL,
  `subject` VARCHAR(180) NOT NULL,
  `message_body` TEXT NOT NULL,
  `related_entity_type` VARCHAR(60) DEFAULT NULL,
  `related_entity_ref` VARCHAR(80) DEFAULT NULL,
  `delivery_status` ENUM('QUEUED','SENT_SIMULATED','RETRYING','FAILED') NOT NULL DEFAULT 'QUEUED',
  `attempt_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `max_attempts` INT UNSIGNED NOT NULL DEFAULT 4,
  `next_retry_at` DATETIME DEFAULT NULL,
  `last_http_code` INT DEFAULT NULL,
  `dedupe_key` VARCHAR(120) DEFAULT NULL,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `sent_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`notification_id`),
  UNIQUE KEY `uk_notifications_dedupe` (`dedupe_key`),
  KEY `idx_notifications_customer` (`customer_id`),
  KEY `idx_notifications_status` (`delivery_status`, `next_retry_at`),
  CONSTRAINT `fk_notifications_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`customer_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 25. NOTIFICATION ATTEMPTS & RETRIES (TC-10 HTTP 503 Exponential Backoff)
CREATE TABLE `notification_attempts` (
  `attempt_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `notification_id` INT UNSIGNED NOT NULL,
  `attempt_number` INT UNSIGNED NOT NULL,
  `simulated_provider` VARCHAR(60) NOT NULL,
  `http_status` INT NOT NULL,
  `response_summary` VARCHAR(255) NOT NULL,
  `backoff_seconds` INT UNSIGNED NOT NULL DEFAULT 0,
  `attempted_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`attempt_id`),
  KEY `idx_attempts_notification` (`notification_id`),
  CONSTRAINT `fk_attempts_notification` FOREIGN KEY (`notification_id`) REFERENCES `notifications` (`notification_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 26. WEBHOOK EVENTS (TC-07 HMAC Signature Validation Log)
CREATE TABLE `webhook_events` (
  `webhook_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `provider` VARCHAR(40) NOT NULL DEFAULT 'paymongo_v2',
  `event_type` VARCHAR(80) NOT NULL,
  `external_event_id` VARCHAR(96) NOT NULL,
  `signature_header` VARCHAR(255) NOT NULL,
  `hmac_valid` TINYINT(1) NOT NULL,
  `http_status_returned` INT NOT NULL,
  `payload_json` LONGTEXT NOT NULL,
  `ip_address` VARCHAR(45) NOT NULL DEFAULT '127.0.0.1',
  `received_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`webhook_id`),
  KEY `idx_webhooks_received` (`received_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 27. AUDIT LOGS (R.A. 10173 Immutable Trail)
CREATE TABLE `audit_logs` (
  `log_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED DEFAULT NULL,
  `actor_name` VARCHAR(140) NOT NULL,
  `actor_code` VARCHAR(16) NOT NULL,
  `action_code` VARCHAR(80) NOT NULL,
  `entity_table` VARCHAR(64) NOT NULL,
  `entity_ref` VARCHAR(96) NOT NULL,
  `details_json` LONGTEXT DEFAULT NULL,
  `ip_address` VARCHAR(45) NOT NULL DEFAULT '127.0.0.1',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`log_id`),
  KEY `idx_audit_created` (`created_at`),
  KEY `idx_audit_action` (`action_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;


-- ============================================================================
-- EternaCare — Seed 001: Consistent Demonstration Dataset (All 5 Actors)
-- Default Demo Password for all 6 user accounts: EternaCare@2026
-- Bcrypt Cost-12 Hash: $2b$12$YZ72xa/wkPej.AVnqBJUE.dT9hzmMmLUk7Mk84RMtEtvwGrbi3AMm
-- ============================================================================

USE `eterna_care`;

-- 1. ROLES (ACT-01 to ACT-05)
INSERT INTO `roles` (`role_id`, `actor_code`, `role_name`, `description`, `permissions_json`) VALUES
(1, 'ACT-01', 'Customer / Family Representative', 'External bereaved family & pre-need planholder self-service portal', '["portal:read","portal:profile","portal:inquiries","portal:reservations","portal:payments","portal:documents","portal:notifications"]'),
(2, 'ACT-02', 'Funeral Operations Staff', 'CSR, Funeral Director & Mortuary Coordination workspace', '["customers:read","customers:write","inquiries:read","inquiries:convert","cases:read","cases:write","staff:assign","chapels:schedule","preneed:enroll","notifications:send"]'),
(3, 'ACT-03', 'Accountant & Cashier', 'Walk-in POS, Official Receipts, Installment Verification, Receivables & Financial Reports', '["payments:read","payments:write","payments:verify","receipts:read","receipts:print","preneed:read","reports:sales","reports:aging"]'),
(4, 'ACT-04', 'Inventory & Procurement Lead', 'Memorial Products, Stock Adjustments, Suppliers, Purchase Orders & Partial Deliveries', '["products:read","products:write","inventory:read","inventory:adjust","reservations:manage","suppliers:read","suppliers:write","po:create","po:approve","deliveries:record","reports:inventory"]'),
(5, 'ACT-05', 'Administration & Integration Console', 'System Governance, RBAC Users/Roles, Audit Trail, Notification Retry Queue & Webhook Security', '["admin:all","users:manage","roles:manage","audit:read","integrations:test","notifications:manage","reports:all","po:approve"]');

-- 2. USERS (Password: EternaCare@2026)
INSERT INTO `users` (`user_id`, `role_id`, `full_name`, `email`, `mobile_no`, `password_hash`, `is_active`, `last_login_at`) VALUES
(1, 5, 'Clarissa Lim', 'gm@mccfuneral.ph', '+63 917 800 1001', '$2b$12$YZ72xa/wkPej.AVnqBJUE.dT9hzmMmLUk7Mk84RMtEtvwGrbi3AMm', 1, '2026-12-30 08:15:00'),
(2, 2, 'Arturo Villaruel', 'director@mccfuneral.ph', '+63 917 800 1002', '$2b$12$YZ72xa/wkPej.AVnqBJUE.dT9hzmMmLUk7Mk84RMtEtvwGrbi3AMm', 1, '2026-12-30 08:30:00'),
(3, 2, 'Lorna Morales', 'intake@mccfuneral.ph', '+63 917 800 1003', '$2b$12$YZ72xa/wkPej.AVnqBJUE.dT9hzmMmLUk7Mk84RMtEtvwGrbi3AMm', 1, '2026-12-30 07:50:00'),
(4, 3, 'Rosario Mendoza', 'cashier@mccfuneral.ph', '+63 917 800 1004', '$2b$12$YZ72xa/wkPej.AVnqBJUE.dT9hzmMmLUk7Mk84RMtEtvwGrbi3AMm', 1, '2026-12-30 08:40:00'),
(5, 4, 'Dante Navarro', 'inventory@mccfuneral.ph', '+63 917 800 1005', '$2b$12$YZ72xa/wkPej.AVnqBJUE.dT9hzmMmLUk7Mk84RMtEtvwGrbi3AMm', 1, '2026-12-30 08:05:00'),
(6, 1, 'Maria Santos', 'maria.santos@example.com', '+63 917 555 0142', '$2b$12$YZ72xa/wkPej.AVnqBJUE.dT9hzmMmLUk7Mk84RMtEtvwGrbi3AMm', 1, '2026-12-30 09:00:00');

-- 3. CUSTOMERS (Consistent across all actors)
INSERT INTO `customers` (`customer_id`, `user_id`, `full_name`, `email`, `mobile_no`, `address_barangay`, `city_municipality`, `dpa_consent_at`, `created_by`) VALUES
(1, 6, 'Maria Santos', 'maria.santos@example.com', '+63 917 555 0142', 'Brgy. Menzi', 'Mati City, Davao Oriental', '2026-12-28 15:12:00', 2),
(2, NULL, 'Carlos Dizon', 'carlos.dizon@example.com', '+63 918 402 8810', 'Brgy. Central', 'Mati City, Davao Oriental', '2026-12-27 11:20:00', 2),
(3, NULL, 'Teresa Villanueva', 'teresa.villanueva@example.com', '+63 915 721 3309', 'Brgy. Dahican', 'Mati City, Davao Oriental', '2026-12-29 09:45:00', 3),
(4, NULL, 'Daniel Reyes', 'daniel.reyes@example.com', '+63 917 889 1945', 'Brgy. Matiao', 'Mati City, Davao Oriental', '2026-12-28 13:05:00', 3),
(5, NULL, 'Julieta Flores', 'julieta.flores@example.com', '+63 919 340 6120', 'Brgy. Sainz', 'Mati City, Davao Oriental', '2026-05-03 10:00:00', 3);

-- 4. FUNERAL PACKAGES
INSERT INTO `funeral_packages` (`package_id`, `package_code`, `package_name`, `service_tier`, `base_price`, `highlights_json`, `inclusions_json`, `image_path`, `badge_label`, `is_active`) VALUES
(1, 'standard-dignity', 'Standard Dignity Package', 'STANDARD', 45000.00,
 '["Preparation of the deceased","Standard casket","3-day home or chapel setup"]',
 '["Professional embalming & dignified preparation by DOH-licensed embalmer","Standard white metal or wood-finish casket with pleated lining","3-day home wake equipment or standard chapel viewing setup","Basic floral stand, candle holders, and guest registry book","Hearse transport within Mati City and interment coordination","P.D. 856 permit verification & R.A. 10173 family privacy record"]',
 '/images/gallery-chapel.png', NULL, 1),
(2, 'heritage-memorial', 'Heritage Memorial Package', 'HERITAGE', 85000.00,
 '["Chapel A/B viewing","Mahogany casket","Floral tributes and hearse"]',
 '["4-day private viewing in Chapel A or Chapel B at Menzi Complex","Classic Mahogany Hardwood Casket (CSK-MAH-01) with custom nameplate","Fresh white lily & chrysanthemum floral tributes and vigil candles","Dedicated funeral director, licensed embalmer, and ceremonial hearse","Automated Semaphore SMS & SendGrid updates for family members","Installment & PayMongo online settlement support with 80mm OR"]',
 '/images/catalog/classic-mahogany-casket.jpg', 'Most Chosen', 1),
(3, 'memorial-executive', 'Memorial Executive Package', 'EXECUTIVE', 145000.00,
 '["Premier chapel","Metal or hardwood casket","Full escort and memorial keepsakes"]',
 '["5-day exclusive booking of the Premier Executive Sanctuary Chapel","Choice of Narra Heritage Hardwood or Pearl-White Steel Casket","Full curated sanctuary floral architecture and tribute candle table","Dedicated ceremonial escort team, family van, and full interment liturgy","Engraved granite lawn marker or ceramic keepsake urn included","Priority 24/7 concierge desk & complete digital memorial archive"]',
 '/images/catalog/premier-executive-chapel.jpg', NULL, 1);

-- 5. CHAPEL FACILITIES (Standardized 4 Chapels)
INSERT INTO `chapel_facilities` (`chapel_id`, `chapel_code`, `chapel_name`, `capacity`, `daily_rate`, `status`, `description`) VALUES
(1, 'CHAP-A', 'Chapel A (Menzi East)', 110, 6500.00, 'OCCUPIED', 'East sanctuary hall with private family lounge and floral alcove'),
(2, 'CHAP-B', 'Chapel B (Menzi West)', 110, 6500.00, 'RESERVED', 'West sanctuary hall with warm acoustic wood paneling'),
(3, 'CHAP-C', 'Chapel C (Garden Wing)', 120, 6500.00, 'AVAILABLE', 'Sunlit garden-facing chapel open immediately for 3–5 day viewing'),
(4, 'CHAP-PREM', 'Premier Executive Sanctuary', 180, 12000.00, 'RESERVED', 'Flagship double-height executive chapel with full livestream audio/video');

-- 6. STAFF MEMBERS (Directors, DOH Embalmers, Ceremonial Drivers, CSRs)
INSERT INTO `staff_members` (`staff_id`, `user_id`, `staff_code`, `full_name`, `specialty_role`, `license_no`, `mobile_no`, `availability_status`) VALUES
(1, 2, 'STF-01', 'Arturo Villaruel', 'FUNERAL_DIRECTOR', 'MCC-FD-104', '+63 917 800 1002', 'ASSIGNED'),
(2, 3, 'STF-02', 'Lorna Morales', 'FUNERAL_DIRECTOR', 'MCC-FD-118', '+63 917 800 1003', 'ON_DUTY'),
(3, NULL, 'STF-03', 'Ramon Bautista', 'LICENSED_EMBALMER', 'DOH-EMB-0412', '+63 917 800 1011', 'ASSIGNED'),
(4, NULL, 'STF-04', 'Joel Catacutan', 'LICENSED_EMBALMER', 'DOH-EMB-0589', '+63 917 800 1012', 'AVAILABLE'),
(5, NULL, 'STF-05', 'Ernesto Padillo', 'CEREMONIAL_DRIVER', 'LTO-PRO-8821', '+63 917 800 1021', 'ASSIGNED'),
(6, NULL, 'STF-06', 'Miguel Sarmiento', 'CEREMONIAL_DRIVER', 'LTO-PRO-8845', '+63 917 800 1022', 'AVAILABLE');

-- 7. FUNERAL CASES (Standardized Roberto Santos = EC-SVC-2026-0041)
INSERT INTO `funeral_cases`
(`case_id`, `case_number`, `customer_id`, `package_id`, `chapel_id`, `director_staff_id`, `embalmer_staff_id`, `driver_staff_id`, `deceased_full_name`, `date_of_birth`, `date_of_death`, `death_cert_ref`, `pd856_verified`, `pd856_verified_at`, `current_stage`, `viewing_start`, `viewing_end`, `interment_datetime`, `total_contract_amount`, `notes`, `created_by`) VALUES
(1, 'EC-SVC-2026-0041', 1, 2, 1, 1, 3, 5, 'Roberto Santos', '1952-04-14', '2026-12-28', 'DC-2026-0198', 1, '2026-12-28 16:02:00', 'CHAPEL_VIEWING', '2026-12-30 08:00:00', '2027-01-01 21:00:00', '2027-01-02 10:00:00', 85000.00, 'Nameplate: Roberto Santos · Beloved Father', 2),
(2, 'EC-SVC-2026-0042', 2, 3, 2, 1, 4, 5, 'Elena Dizon', '1948-09-22', '2026-12-27', 'DC-2026-0194', 1, '2026-12-27 15:10:00', 'INTERMENT', '2026-12-29 11:30:00', '2027-01-01 16:00:00', '2027-01-01 16:30:00', 145000.00, 'Full ceremonial escort requested', 2),
(3, 'EC-SVC-2026-0043', 3, 1, NULL, 2, 3, NULL, 'Marco Villanueva', '1961-11-03', '2026-12-29', NULL, 0, NULL, 'INTAKE', NULL, NULL, NULL, 45000.00, 'Awaiting signed P.D. 856 death certificate from Mati Provincial Hospital', 3),
(4, 'EC-SVC-2026-0044', 4, 2, 4, 2, 4, 6, 'Luciana Reyes', '1955-02-19', '2026-12-28', 'DC-2026-0201', 1, '2026-12-29 10:20:00', 'EMBALMING', '2026-12-31 09:00:00', '2027-01-03 15:00:00', '2027-01-03 16:00:00', 85000.00, 'Upgraded to Premier Executive Sanctuary viewing slot', 3);

-- 8. FUNERAL CASE MILESTONES (5 Stages per Case)
INSERT INTO `funeral_case_milestones` (`case_id`, `step_order`, `stage_code`, `stage_title`, `status`, `completed_at`, `updated_by`) VALUES
-- Case 1: Roberto Santos (CHAPEL_VIEWING active)
(1, 1, 'INTAKE', 'Intake & R.A. 10173 Consent', 'DONE', '2026-12-28 15:12:00', 2),
(1, 2, 'EMBALMING', 'P.D. 856 Permit & Embalming', 'DONE', '2026-12-28 16:02:00', 2),
(1, 3, 'CHAPEL_VIEWING', 'Chapel Viewing & Crew Active', 'ACTIVE', NULL, 2),
(1, 4, 'INTERMENT', 'Interment Ceremony', 'UPCOMING', NULL, NULL),
(1, 5, 'COMPLETED', 'Service Completed & Archived', 'UPCOMING', NULL, NULL),
-- Case 2: Elena Dizon (INTERMENT active)
(2, 1, 'INTAKE', 'Intake & R.A. 10173 Consent', 'DONE', '2026-12-27 11:20:00', 2),
(2, 2, 'EMBALMING', 'P.D. 856 Permit & Embalming', 'DONE', '2026-12-27 15:10:00', 2),
(2, 3, 'CHAPEL_VIEWING', 'Chapel Viewing & Crew Active', 'DONE', '2026-12-30 18:00:00', 2),
(2, 4, 'INTERMENT', 'Interment Ceremony', 'ACTIVE', NULL, 2),
(2, 5, 'COMPLETED', 'Service Completed & Archived', 'UPCOMING', NULL, NULL),
-- Case 3: Marco Villanueva (INTAKE active — Permit Hold)
(3, 1, 'INTAKE', 'Intake & R.A. 10173 Consent', 'ACTIVE', NULL, 3),
(3, 2, 'EMBALMING', 'P.D. 856 Permit & Embalming', 'UPCOMING', NULL, NULL),
(3, 3, 'CHAPEL_VIEWING', 'Chapel Viewing & Crew Active', 'UPCOMING', NULL, NULL),
(3, 4, 'INTERMENT', 'Interment Ceremony', 'UPCOMING', NULL, NULL),
(3, 5, 'COMPLETED', 'Service Completed & Archived', 'UPCOMING', NULL, NULL),
-- Case 4: Luciana Reyes (EMBALMING active)
(4, 1, 'INTAKE', 'Intake & R.A. 10173 Consent', 'DONE', '2026-12-28 13:05:00', 3),
(4, 2, 'EMBALMING', 'P.D. 856 Permit & Embalming', 'ACTIVE', NULL, 3),
(4, 3, 'CHAPEL_VIEWING', 'Chapel Viewing & Crew Active', 'UPCOMING', NULL, NULL),
(4, 4, 'INTERMENT', 'Interment Ceremony', 'UPCOMING', NULL, NULL),
(4, 5, 'COMPLETED', 'Service Completed & Archived', 'UPCOMING', NULL, NULL);

-- 9. CUSTOMER INQUIRIES (Open queue in ACT-02 for live conversion)
INSERT INTO `customer_inquiries`
(`inquiry_id`, `customer_id`, `contact_name`, `contact_phone`, `contact_email`, `inquiry_type`, `preferred_package_id`, `preferred_chapel_name`, `estimated_amount`, `notes`, `status`) VALUES
(1, NULL, 'Clarita Navarro', '+63 917 610 2201', 'clarita.navarro@example.com', 'IMMEDIATE_AT_NEED', 2, 'Chapel C (Garden Wing)', 85000.00, 'Requesting hospital transfer from Davao Oriental Provincial Medical Center.', 'NEW'),
(2, 1, 'Maria Santos', '+63 917 555 0142', 'maria.santos@example.com', 'PACKAGE_QUOTE', 2, 'Chapel A (Menzi East)', 94500.00, 'Inquired about adding Engraved Charcoal Granite Marker (GRV-GRN-01) to family case.', 'CONTACTED');

-- 10. DOCUMENTS (Pre-Need Signed Agreement PDF stored in ./storage/uploads)
INSERT INTO `documents`
(`document_id`, `owner_type`, `owner_id`, `original_filename`, `stored_filename`, `mime_type`, `size_bytes`, `storage_provider`, `uploaded_by`) VALUES
(1, 'PRE_NEED_CONTRACT', 1, 'IC-PN-2026-8821_Maria_Santos_Signed_Agreement.pdf', 'IC-PN-2026-8821-Signed-Agreement.pdf', 'application/pdf', 1482, 'local', 2);

-- 11. PRE-NEED CONTRACTS
INSERT INTO `pre_need_contracts`
(`contract_id`, `contract_number`, `customer_id`, `package_id`, `authorized_issuer`, `plan_title`, `term_months`, `contract_price`, `downpayment_amount`, `total_paid`, `remaining_balance`, `enrollment_date`, `maturity_date`, `reminders_enabled`, `agreement_document_id`, `status`, `created_by`) VALUES
(1, 'IC-PN-2026-8821', 1, 2, 'Eternal Plans Philippines (IC-Authorized)', '36-Month Heritage Advance Plan', 36, 90000.00, 6500.00, 31500.00, 58500.00, '2026-02-03', '2029-01-03', 1, 1, 'ACTIVE', 2),
(2, 'IC-PN-2026-7904', 5, 1, 'Eternal Plans Philippines (IC-Authorized)', '36-Month Standard Dignity Plan', 36, 45000.00, 4500.00, 14500.00, 30500.00, '2026-05-03', '2029-04-03', 1, NULL, 'ACTIVE', 3);

-- 12. PRE-NEED INSTALLMENTS (All 36 rows for IC-PN-2026-8821 summing to exact PHP 90,000.00)
-- Paid #1-#11 = 6,500 + (10 * 2,500) = 31,500.00; #12 = 3,500.00; #13-#35 (23 * 2,300) = 52,900.00; #36 = 2,100.00 -> Total = 90,000.00
INSERT INTO `pre_need_installments` (`installment_id`, `contract_id`, `installment_no`, `label`, `due_date`, `amount_due`, `amount_paid`, `status`, `paid_at`) VALUES
(1, 1, 1, '#1 · Down payment', '2026-02-03', 6500.00, 6500.00, 'PAID', '2026-02-03 10:15:00'),
(2, 1, 2, '#2', '2026-03-03', 2500.00, 2500.00, 'PAID', '2026-03-03 11:02:00'),
(3, 1, 3, '#3', '2026-04-03', 2500.00, 2500.00, 'PAID', '2026-04-03 09:44:00'),
(4, 1, 4, '#4', '2026-05-03', 2500.00, 2500.00, 'PAID', '2026-05-03 14:20:00'),
(5, 1, 5, '#5', '2026-06-03', 2500.00, 2500.00, 'PAID', '2026-06-03 15:10:00'),
(6, 1, 6, '#6', '2026-07-03', 2500.00, 2500.00, 'PAID', '2026-07-03 10:30:00'),
(7, 1, 7, '#7', '2026-08-03', 2500.00, 2500.00, 'PAID', '2026-08-03 13:05:00'),
(8, 1, 8, '#8', '2026-09-03', 2500.00, 2500.00, 'PAID', '2026-09-03 11:50:00'),
(9, 1, 9, '#9', '2026-10-03', 2500.00, 2500.00, 'PAID', '2026-10-03 16:12:00'),
(10, 1, 10, '#10', '2026-11-03', 2500.00, 2500.00, 'PAID', '2026-11-03 09:18:00'),
(11, 1, 11, '#11', '2026-12-03', 2500.00, 2500.00, 'PAID', '2026-12-03 14:08:00'),
(12, 1, 12, '#12', '2027-01-03', 3500.00, 0.00, 'DUE_SOON', NULL),
(13, 1, 13, '#13', '2027-02-03', 2300.00, 0.00, 'UPCOMING', NULL),
(14, 1, 14, '#14', '2027-03-03', 2300.00, 0.00, 'UPCOMING', NULL),
(15, 1, 15, '#15', '2027-04-03', 2300.00, 0.00, 'UPCOMING', NULL),
(16, 1, 16, '#16', '2027-05-03', 2300.00, 0.00, 'UPCOMING', NULL),
(17, 1, 17, '#17', '2027-06-03', 2300.00, 0.00, 'UPCOMING', NULL),
(18, 1, 18, '#18', '2027-07-03', 2300.00, 0.00, 'UPCOMING', NULL),
(19, 1, 19, '#19', '2027-08-03', 2300.00, 0.00, 'UPCOMING', NULL),
(20, 1, 20, '#20', '2027-09-03', 2300.00, 0.00, 'UPCOMING', NULL),
(21, 1, 21, '#21', '2027-10-03', 2300.00, 0.00, 'UPCOMING', NULL),
(22, 1, 22, '#22', '2027-11-03', 2300.00, 0.00, 'UPCOMING', NULL),
(23, 1, 23, '#23', '2027-12-03', 2300.00, 0.00, 'UPCOMING', NULL),
(24, 1, 24, '#24', '2028-01-03', 2300.00, 0.00, 'UPCOMING', NULL),
(25, 1, 25, '#25', '2028-02-03', 2300.00, 0.00, 'UPCOMING', NULL),
(26, 1, 26, '#26', '2028-03-03', 2300.00, 0.00, 'UPCOMING', NULL),
(27, 1, 27, '#27', '2028-04-03', 2300.00, 0.00, 'UPCOMING', NULL),
(28, 1, 28, '#28', '2028-05-03', 2300.00, 0.00, 'UPCOMING', NULL),
(29, 1, 29, '#29', '2028-06-03', 2300.00, 0.00, 'UPCOMING', NULL),
(30, 1, 30, '#30', '2028-07-03', 2300.00, 0.00, 'UPCOMING', NULL),
(31, 1, 31, '#31', '2028-08-03', 2300.00, 0.00, 'UPCOMING', NULL),
(32, 1, 32, '#32', '2028-09-03', 2300.00, 0.00, 'UPCOMING', NULL),
(33, 1, 33, '#33', '2028-10-03', 2300.00, 0.00, 'UPCOMING', NULL),
(34, 1, 34, '#34', '2028-11-03', 2300.00, 0.00, 'UPCOMING', NULL),
(35, 1, 35, '#35', '2028-12-03', 2300.00, 0.00, 'UPCOMING', NULL),
(36, 1, 36, '#36 · Final', '2029-01-03', 2100.00, 0.00, 'UPCOMING', NULL),
-- Secondary contract IC-PN-2026-7904 (Julieta Flores — includes an OVERDUE row for Receivable Aging testing!)
(37, 2, 1, '#1 · Down payment', '2026-05-03', 4500.00, 4500.00, 'PAID', '2026-05-03 10:15:00'),
(38, 2, 2, '#2', '2026-06-03', 2000.00, 2000.00, 'PAID', '2026-06-03 11:00:00'),
(39, 2, 3, '#3', '2026-07-03', 2000.00, 2000.00, 'PAID', '2026-07-03 11:00:00'),
(40, 2, 4, '#4', '2026-08-03', 2000.00, 2000.00, 'PAID', '2026-08-03 11:00:00'),
(41, 2, 5, '#5', '2026-09-03', 2000.00, 2000.00, 'PAID', '2026-09-03 11:00:00'),
(42, 2, 6, '#6', '2026-10-03', 2000.00, 2000.00, 'PAID', '2026-10-03 11:00:00'),
(43, 2, 7, '#7', '2026-11-03', 2000.00, 0.00, 'OVERDUE', NULL),
(44, 2, 8, '#8', '2026-12-03', 2000.00, 0.00, 'OVERDUE', NULL),
(45, 2, 9, '#9', '2027-01-03', 2000.00, 0.00, 'DUE_SOON', NULL);

-- 13. PAYMENTS & 14. OFFICIAL RECEIPTS (EC-OR-2026-10482 standardized to Maria Santos!)
INSERT INTO `payments`
(`payment_id`, `idempotency_key`, `customer_id`, `case_id`, `contract_id`, `installment_id`, `payer_name`, `particulars`, `payment_channel`, `amount`, `external_ref`, `hmac_verified`, `xero_sync_status`, `xero_journal_id`, `verification_status`, `recorded_by`, `paid_at`) VALUES
(1, 'seed-inst-1', 1, NULL, 1, 1, 'Maria Santos', 'Pre-Need Installment #1 · Down payment (IC-PN-2026-8821)', 'CASH', 6500.00, NULL, 0, 'SYNCED', 'XRO-JRN-9301', 'VERIFIED', 4, '2026-02-03 10:15:00'),
(2, 'seed-inst-2', 1, NULL, 1, 2, 'Maria Santos', 'Pre-Need Installment #2 (IC-PN-2026-8821)', 'QR_PH', 2500.00, 'pay_pm_2026_8821_02', 1, 'SYNCED', 'XRO-JRN-9312', 'VERIFIED', NULL, '2026-03-03 11:02:00'),
(3, 'seed-inst-3', 1, NULL, 1, 3, 'Maria Santos', 'Pre-Need Installment #3 (IC-PN-2026-8821)', 'MAYA', 2500.00, 'pay_pm_2026_8821_03', 1, 'SYNCED', 'XRO-JRN-9325', 'VERIFIED', NULL, '2026-04-03 09:44:00'),
(4, 'seed-inst-4', 1, NULL, 1, 4, 'Maria Santos', 'Pre-Need Installment #4 (IC-PN-2026-8821)', 'GCASH', 2500.00, 'pay_pm_2026_8821_04', 1, 'SYNCED', 'XRO-JRN-9338', 'VERIFIED', NULL, '2026-05-03 14:20:00'),
(5, 'seed-inst-5', 1, NULL, 1, 5, 'Maria Santos', 'Pre-Need Installment #5 (IC-PN-2026-8821)', 'CASH', 2500.00, NULL, 0, 'SYNCED', 'XRO-JRN-9349', 'VERIFIED', 4, '2026-06-03 15:10:00'),
(6, 'seed-inst-6', 1, NULL, 1, 6, 'Maria Santos', 'Pre-Need Installment #6 (IC-PN-2026-8821)', 'QR_PH', 2500.00, 'pay_pm_2026_8821_06', 1, 'SYNCED', 'XRO-JRN-9360', 'VERIFIED', NULL, '2026-07-03 10:30:00'),
(7, 'seed-inst-7', 1, NULL, 1, 7, 'Maria Santos', 'Pre-Need Installment #7 (IC-PN-2026-8821)', 'MAYA', 2500.00, 'pay_pm_2026_8821_07', 1, 'SYNCED', 'XRO-JRN-9371', 'VERIFIED', NULL, '2026-08-03 13:05:00'),
(8, 'seed-inst-8', 1, NULL, 1, 8, 'Maria Santos', 'Pre-Need Installment #8 (IC-PN-2026-8821)', 'GCASH', 2500.00, 'pay_pm_2026_8821_08', 1, 'SYNCED', 'XRO-JRN-9382', 'VERIFIED', NULL, '2026-09-03 11:50:00'),
(9, 'seed-inst-9', 1, NULL, 1, 9, 'Maria Santos', 'Pre-Need Installment #9 (IC-PN-2026-8821)', 'CASH', 2500.00, NULL, 0, 'SYNCED', 'XRO-JRN-9393', 'VERIFIED', 4, '2026-10-03 16:12:00'),
(10, 'seed-inst-10', 1, NULL, 1, 10, 'Maria Santos', 'Pre-Need Installment #10 (IC-PN-2026-8821)', 'QR_PH', 2500.00, 'pay_pm_2026_8821_10', 1, 'SYNCED', 'XRO-JRN-9401', 'VERIFIED', NULL, '2026-11-03 09:18:00'),
(11, 'seed-inst-11', 1, NULL, 1, 11, 'Maria Santos', 'Pre-Need Installment #11 (IC-PN-2026-8821)', 'MAYA', 2500.00, 'pay_pm_2026_8821_11', 1, 'SYNCED', 'XRO-JRN-9405', 'VERIFIED', NULL, '2026-12-03 14:08:00'),
(12, 'seed-case-44', 4, 4, NULL, NULL, 'Daniel Reyes', 'Heritage Memorial Package — Initial Deposit (EC-SVC-2026-0044)', 'CHECK', 42500.00, 'CHK-BDO-441920', 0, 'PENDING', NULL, 'PENDING_REVIEW', 4, '2026-12-28 15:50:00'),
(13, 'seed-case-42', 2, 2, NULL, NULL, 'Carlos Dizon', 'Memorial Executive Package — 50% Deposit (EC-SVC-2026-0042)', 'GCASH', 72500.00, 'pay_pm_2026_0042_01', 1, 'SYNCED', 'XRO-JRN-9411', 'VERIFIED', NULL, '2026-12-29 16:42:00'),
(14, 'seed-case-41', 1, 1, NULL, NULL, 'Maria Santos', 'Heritage Memorial Package — Partial Settlement (EC-SVC-2026-0041)', 'QR_PH', 45000.00, 'pay_pm_2026_0041_01', 1, 'SYNCED', 'XRO-JRN-9412', 'VERIFIED', NULL, '2026-12-29 18:10:00');

INSERT INTO `official_receipts`
(`receipt_id`, `receipt_number`, `payment_id`, `customer_id`, `issued_to`, `particulars`, `reference_code`, `amount`, `payment_channel`, `external_ref`, `balance_after`, `cashier_name`, `issued_at`) VALUES
(1, 'EC-OR-2026-10314', 1, 1, 'Maria Santos', 'Pre-Need Installment #1 · Down payment', 'IC-PN-2026-8821', 6500.00, 'CASH', NULL, 83500.00, 'Rosario Mendoza', '2026-02-03 10:15:00'),
(2, 'EC-OR-2026-10328', 2, 1, 'Maria Santos', 'Pre-Need Installment #2', 'IC-PN-2026-8821', 2500.00, 'QR_PH', 'pay_pm_2026_8821_02', 81000.00, 'PayMongo Auto-OR', '2026-03-03 11:02:00'),
(3, 'EC-OR-2026-10342', 3, 1, 'Maria Santos', 'Pre-Need Installment #3', 'IC-PN-2026-8821', 2500.00, 'MAYA', 'pay_pm_2026_8821_03', 78500.00, 'PayMongo Auto-OR', '2026-04-03 09:44:00'),
(4, 'EC-OR-2026-10356', 4, 1, 'Maria Santos', 'Pre-Need Installment #4', 'IC-PN-2026-8821', 2500.00, 'GCASH', 'pay_pm_2026_8821_04', 76000.00, 'PayMongo Auto-OR', '2026-05-03 14:20:00'),
(5, 'EC-OR-2026-10370', 5, 1, 'Maria Santos', 'Pre-Need Installment #5', 'IC-PN-2026-8821', 2500.00, 'CASH', NULL, 73500.00, 'Rosario Mendoza', '2026-06-03 15:10:00'),
(6, 'EC-OR-2026-10384', 6, 1, 'Maria Santos', 'Pre-Need Installment #6', 'IC-PN-2026-8821', 2500.00, 'QR_PH', 'pay_pm_2026_8821_06', 71000.00, 'PayMongo Auto-OR', '2026-07-03 10:30:00'),
(7, 'EC-OR-2026-10398', 7, 1, 'Maria Santos', 'Pre-Need Installment #7', 'IC-PN-2026-8821', 2500.00, 'MAYA', 'pay_pm_2026_8821_07', 68500.00, 'PayMongo Auto-OR', '2026-08-03 13:05:00'),
(8, 'EC-OR-2026-10412', 8, 1, 'Maria Santos', 'Pre-Need Installment #8', 'IC-PN-2026-8821', 2500.00, 'GCASH', 'pay_pm_2026_8821_08', 66000.00, 'PayMongo Auto-OR', '2026-09-03 11:50:00'),
(9, 'EC-OR-2026-10426', 9, 1, 'Maria Santos', 'Pre-Need Installment #9', 'IC-PN-2026-8821', 2500.00, 'CASH', NULL, 63500.00, 'Rosario Mendoza', '2026-10-03 16:12:00'),
(10, 'EC-OR-2026-10440', 10, 1, 'Maria Santos', 'Pre-Need Installment #10', 'IC-PN-2026-8821', 2500.00, 'QR_PH', 'pay_pm_2026_8821_10', 61000.00, 'PayMongo Auto-OR', '2026-11-03 09:18:00'),
(11, 'EC-OR-2026-10454', 11, 1, 'Maria Santos', 'Pre-Need Installment #11', 'IC-PN-2026-8821', 2500.00, 'MAYA', 'pay_pm_2026_8821_11', 58500.00, 'PayMongo Auto-OR', '2026-12-03 14:08:00'),
(12, 'EC-OR-2026-10480', 12, 4, 'Daniel Reyes', 'Heritage Memorial Package — Initial Deposit', 'EC-SVC-2026-0044', 42500.00, 'CHECK', 'CHK-BDO-441920', 42500.00, 'Rosario Mendoza', '2026-12-28 15:50:00'),
(13, 'EC-OR-2026-10481', 13, 2, 'Carlos Dizon', 'Memorial Executive Package — 50% Deposit', 'EC-SVC-2026-0042', 72500.00, 'GCASH', 'pay_pm_2026_0042_01', 72500.00, 'PayMongo Auto-OR', '2026-12-29 16:42:00'),
(14, 'EC-OR-2026-10482', 14, 1, 'Maria Santos', 'Heritage Memorial Package — Partial Settlement', 'EC-SVC-2026-0041', 45000.00, 'QR_PH', 'pay_pm_2026_0041_01', 40000.00, 'PayMongo Auto-OR', '2026-12-29 18:10:00');

-- 15. MEMORIAL PRODUCTS & 16. INVENTORY
INSERT INTO `memorial_products`
(`product_id`, `sku`, `product_name`, `category`, `material`, `material_detail`, `dimensions`, `unit_price`, `engraving_available`, `image_path`, `description`) VALUES
(1, 'CSK-MAH-01', 'Classic Mahogany Casket', 'Caskets', 'Hardwood', 'Mahogany', '200×70 cm', 38500.00, 1, '/images/catalog/classic-mahogany-casket.jpg', 'Hand-finished solid mahogany hardwood with classic sculpted corners, brushed bronze swing handles, and soft cream pleated interior.'),
(2, 'CSK-MTL-02', 'White Metal Casket', 'Caskets', 'Metal', 'Steel', '200×70 cm', 29500.00, 1, '/images/catalog/white-metal-casket.jpg', '18-gauge protective steel finished in serene pearl white with brushed silver trim, gasketed seal, and satin pillow set.'),
(3, 'CSK-NAR-03', 'Narra Heritage Casket', 'Caskets', 'Hardwood', 'Narra', '200×72 cm', 52000.00, 1, '/images/catalog/narra-heritage-casket.jpg', 'Heirloom Philippine narra hardwood showcasing natural warm grain, carved perimeter beading, and antique bronze bars.'),
(4, 'URN-MRB-02', 'Marble Urn', 'Urns', 'Marble', 'Marble', '3.5 L', 8200.00, 1, '/images/catalog/marble-urn.jpg', 'Solid turned white marble urn featuring soft cool veining and a precision-fitted sealable lid suitable for columbarium or home remembrance.'),
(5, 'URN-CER-04', 'Ceramic Urn', 'Urns', 'Marble', 'Ceramic', '3.5 L', 4800.00, 1, '/images/catalog/ceramic-urn.jpg', 'Artisan kiln-fired matte ceramic vessel glazed in serene pearl white and misty slate blue with fitted lid.'),
(6, 'GRV-GRN-01', 'Granite Marker', 'Gravestones & Plaques', 'Granite', 'Granite', '60×40 cm', 9500.00, 1, '/images/catalog/granite-marker.jpg', 'Weather-resistant mirror-polished charcoal granite lawn plaque with smooth beveled edges, ready for custom sandblasted inscription.');

-- Note: CSK-MAH-01 has 4 on-hand and 1 reserved (3 available); CSK-NAR-03 and GRV-GRN-01 have 1 available unit (ideal for testing TC-08 last-unit conflict!)
INSERT INTO `inventory` (`product_id`, `qty_on_hand`, `qty_reserved`, `reorder_threshold`, `warehouse_bin`) VALUES
(1, 4, 1, 2, 'MENZI-A1'),
(2, 5, 0, 2, 'MENZI-A2'),
(3, 1, 0, 2, 'MENZI-A3'),
(4, 4, 0, 2, 'MENZI-B1'),
(5, 11, 0, 3, 'MENZI-B2'),
(6, 1, 0, 2, 'MENZI-C1');

-- 17. PRODUCT RESERVATIONS (Roberto Santos CSK-MAH-01 hold)
INSERT INTO `product_reservations`
(`reservation_id`, `reservation_code`, `product_id`, `customer_id`, `case_id`, `contract_id`, `quantity`, `reserved_price`, `inscription_notes`, `status`) VALUES
(1, 'RSV-2026-0001', 1, 1, 1, NULL, 1, 38500.00, 'Roberto Santos · Beloved Father (1952–2026)', 'CONFIRMED');

-- 18. STOCK ADJUSTMENTS
INSERT INTO `stock_adjustments`
(`product_id`, `previous_qty`, `adjustment_qty`, `new_qty`, `movement_type`, `reason_code`, `notes`, `adjusted_by`, `adjusted_by_name`, `created_at`) VALUES
(1, 5, -1, 4, 'STOCK_OUT', 'Customer Reservation', 'Allocated to Case EC-SVC-2026-0041 viewing setup', 5, 'Dante Navarro', '2026-12-28 16:30:00'),
(3, 2, -1, 1, 'MANUAL_ADJUSTMENT', 'Transit Damage', 'Corner veneer scratch noted upon Mati warehouse inspection', 5, 'Dante Navarro', '2026-12-27 14:15:00');

-- 19. SUPPLIERS
INSERT INTO `suppliers`
(`supplier_id`, `supplier_code`, `supplier_name`, `contact_person`, `email`, `phone`, `address`, `integration_mode`) VALUES
(1, 'SUP-01', 'Davao Hardwood Casket Artisans', 'Rogelio Tan', 'orders@davaocaskets.ph', '+63 82 224 8910', 'Panacan Industrial Zone, Davao City', 'Supplier Web Portal'),
(2, 'SUP-02', 'Mindanao Stone & Granite Works', 'Evelyn Magbanua', 'dispatch@mindanaogranite.ph', '+63 82 297 4401', 'Tagum-Mati Highway, Davao del Norte', 'Structured CSV Import'),
(3, 'SUP-03', 'Mati Floral & Mortuary Supply Co.', 'Nestor Alcantara', 'supply@matifloral.ph', '+63 87 388 3102', 'Rizal Extension, Mati City, Davao Oriental', 'Secure Email PO');

-- 20. PURCHASE ORDERS, 21. ITEMS & 22. DELIVERIES
INSERT INTO `purchase_orders`
(`po_id`, `po_number`, `supplier_id`, `order_date`, `expected_delivery`, `total_cost`, `approval_status`, `delivery_status`, `approved_by`, `created_by`, `notes`) VALUES
(1, 'PO-2026-0094', 1, '2026-12-28', '2027-01-04', 148000.00, 'PENDING_APPROVAL', 'AWAITING_APPROVAL', NULL, 5, 'Restock for low-stock Narra Heritage & Mahogany caskets'),
(2, 'PO-2026-0095', 2, '2026-12-27', '2027-01-02', 34200.00, 'APPROVED', 'PARTIAL', 1, 5, 'First 2 of 6 granite markers received; 4 in transit'),
(3, 'PO-2026-0096', 3, '2026-12-26', '2026-12-30', 22800.00, 'APPROVED', 'SENT', 1, 5, 'Ceramic memorial urn restock dispatched via Secure Email PO');

INSERT INTO `purchase_order_items`
(`po_item_id`, `po_id`, `product_id`, `sku`, `item_description`, `ordered_qty`, `received_qty`, `unit_cost`, `line_total`) VALUES
(1, 1, 3, 'CSK-NAR-03', 'Narra Heritage Casket (200×72 cm)', 3, 0, 36000.00, 108000.00),
(2, 1, 1, 'CSK-MAH-01', 'Classic Mahogany Casket (200×70 cm)', 2, 0, 20000.00, 40000.00),
(3, 2, 6, 'GRV-GRN-01', 'Charcoal Granite Lawn Marker (60×40 cm)', 6, 2, 5700.00, 34200.00),
(4, 3, 5, 'URN-CER-04', 'Artisan Matte Ceramic Urn (3.5 L)', 6, 0, 3800.00, 22800.00);

INSERT INTO `supplier_deliveries`
(`delivery_id`, `po_id`, `po_item_id`, `received_qty`, `delivery_reference`, `received_by`, `received_by_name`, `notes`, `delivered_at`) VALUES
(1, 2, 3, 2, 'DR-MSG-2026-441', 5, 'Dante Navarro', 'Partial delivery (2 of 6 units inspected OK)', '2026-12-29 14:30:00');

-- 23. NOTIFICATIONS & 24. ATTEMPTS (Simulated persistent logs + 1 HTTP 503 RETRYING record)
INSERT INTO `notifications`
(`notification_id`, `customer_id`, `recipient_address`, `channel`, `template_type`, `subject`, `message_body`, `related_entity_type`, `related_entity_ref`, `delivery_status`, `attempt_count`, `max_attempts`, `next_retry_at`, `last_http_code`, `dedupe_key`, `is_read`, `sent_at`, `created_at`) VALUES
(1, 1, '+63 917 555 0142', 'SMS', 'BOOKING_CONFIRMATION', 'Chapel A Viewing Confirmed', '[SIMULATED SMS] MCC EternaCare: Chapel A (Menzi East) is confirmed for Roberto Santos (Case EC-SVC-2026-0041) starting 30 Dec 2026, 8:00 AM.', 'FUNERAL_CASE', 'EC-SVC-2026-0041', 'SENT_SIMULATED', 1, 4, NULL, 200, 'seed-notif-1', 0, '2026-12-29 09:05:00', '2026-12-29 09:05:00'),
(2, 1, 'maria.santos@example.com', 'EMAIL', 'DIGITAL_RECEIPT', 'Official Receipt EC-OR-2026-10482', '[SIMULATED EMAIL] Dear Maria Santos, Official Receipt EC-OR-2026-10482 for PHP 45,000.00 (Case EC-SVC-2026-0041) has been recorded.', 'OFFICIAL_RECEIPT', 'EC-OR-2026-10482', 'SENT_SIMULATED', 1, 4, NULL, 202, 'seed-notif-2', 0, '2026-12-29 18:10:05', '2026-12-29 18:10:05'),
(3, 1, '+63 917 555 0142', 'SMS', 'PERMIT_CLEARED', 'P.D. 856 Sanitary Permit Verified', '[SIMULATED SMS] MCC EternaCare: P.D. 856 Certificate DC-2026-0198 for Case EC-SVC-2026-0041 has been verified.', 'FUNERAL_CASE', 'EC-SVC-2026-0041', 'SENT_SIMULATED', 1, 4, NULL, 200, 'seed-notif-3', 1, '2026-12-28 16:03:00', '2026-12-28 16:03:00'),
(4, 1, '+63 917 555 0142', 'SMS', 'T5_REMINDER', 'T-5 Pre-Need Installment #12 Reminder', '[SIMULATED SMS] MCC EternaCare: Installment #12 (PHP 3,500.00) for Contract IC-PN-2026-8821 is due on 03 Jan 2027.', 'PRE_NEED_INSTALLMENT', 'IC-PN-2026-8821#12', 'SENT_SIMULATED', 1, 4, NULL, 200, 't5-IC-PN-2026-8821-12', 0, '2026-12-29 08:00:00', '2026-12-29 08:00:00'),
(5, 5, '+63 919 340 6120', 'SMS', 'T5_REMINDER', 'T-5 Pre-Need Installment #9 Reminder', '[SIMULATED SMS] MCC EternaCare: Installment #9 (PHP 2,000.00) for Contract IC-PN-2026-7904 is due on 03 Jan 2027.', 'PRE_NEED_INSTALLMENT', 'IC-PN-2026-7904#9', 'RETRYING', 2, 4, '2026-12-31 09:30:00', 503, 't5-IC-PN-2026-7904-9', 0, NULL, '2026-12-30 08:00:00');

INSERT INTO `notification_attempts`
(`notification_id`, `attempt_number`, `simulated_provider`, `http_status`, `response_summary`, `backoff_seconds`, `attempted_at`) VALUES
(1, 1, 'semaphore_sms_sim', 200, 'Simulated carrier queue accepted message', 0, '2026-12-29 09:05:00'),
(2, 1, 'sendgrid_mail_sim', 202, 'Simulated transactional email queued', 0, '2026-12-29 18:10:05'),
(3, 1, 'semaphore_sms_sim', 200, 'Simulated carrier queue accepted message', 0, '2026-12-28 16:03:00'),
(4, 1, 'semaphore_sms_sim', 200, 'Simulated T-5 reminder dispatched', 0, '2026-12-29 08:00:00'),
(5, 1, 'semaphore_sms_sim', 503, 'Simulated HTTP 503 Service Unavailable — scheduled backoff 30s', 30, '2026-12-30 08:00:00'),
(5, 2, 'semaphore_sms_sim', 503, 'Simulated HTTP 503 Service Unavailable — scheduled backoff 120s', 120, '2026-12-30 08:00:30');

-- 25. WEBHOOK EVENTS
INSERT INTO `webhook_events`
(`provider`, `event_type`, `external_event_id`, `signature_header`, `hmac_valid`, `http_status_returned`, `payload_json`, `ip_address`, `received_at`) VALUES
('paymongo_v2', 'checkout_session.payment.paid', 'evt_pm_2026_0041_01', 't=1767031800,te=8f14e45fceea167a5a36dedd4bea2543', 1, 200, '{"event":"checkout_session.payment.paid","receipt":"EC-OR-2026-10482","amount":45000}', '127.0.0.1', '2026-12-29 18:10:00');

-- 26. AUDIT LOGS
INSERT INTO `audit_logs`
(`user_id`, `actor_name`, `actor_code`, `action_code`, `entity_table`, `entity_ref`, `details_json`, `ip_address`, `created_at`) VALUES
(1, 'Clarissa Lim', 'ACT-05', 'PO_APPROVED', 'purchase_orders', 'PO-2026-0095', '{"supplier":"Mindanao Stone & Granite Works","amount":34200}', '192.168.10.11', '2026-12-27 16:10:55'),
(2, 'Arturo Villaruel', 'ACT-02', 'PD856_PERMIT_CLEARED', 'funeral_cases', 'EC-SVC-2026-0041', '{"death_cert_ref":"DC-2026-0198"}', '192.168.10.24', '2026-12-28 16:02:00'),
(5, 'Dante Navarro', 'ACT-04', 'PARTIAL_DELIVERY_RECORDED', 'purchase_orders', 'PO-2026-0095', '{"sku":"GRV-GRN-01","received_qty":2,"ordered_qty":6}', '192.168.10.32', '2026-12-29 14:30:00'),
(NULL, 'PayMongo Webhook', 'ACT-05', 'PAYMENT_VERIFIED_HMAC', 'official_receipts', 'EC-OR-2026-10482', '{"customer":"Maria Santos","amount":45000}', '127.0.0.1', '2026-12-29 18:10:00');
