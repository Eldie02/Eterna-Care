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
  `firebase_uid` VARCHAR(128) DEFAULT NULL,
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
  UNIQUE KEY `uk_users_firebase_uid` (`firebase_uid`),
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
