-- ============================================================================
-- EternaCare — Seed 001: Consistent Demonstration Dataset (Supabase PostgreSQL)
-- Default Demo Password for all 6 user accounts: EternaCare@2026
-- Bcrypt Cost-12 Hash: $2b$12$YZ72xa/wkPej.AVnqBJUE.dT9hzmMmLUk7Mk84RMtEtvwGrbi3AMm
-- ============================================================================

SET TIME ZONE 'Asia/Manila';

-- 1. ROLES (ACT-01 to ACT-05)
INSERT INTO public.roles (role_id, actor_code, role_name, description, permissions_json) VALUES
(1, 'ACT-01', 'Customer / Family Representative', 'External bereaved family & pre-need planholder self-service portal', '["portal:read","portal:profile","portal:inquiries","portal:reservations","portal:payments","portal:documents","portal:notifications"]'),
(2, 'ACT-02', 'Funeral Operations Staff', 'CSR, Funeral Director & Mortuary Coordination workspace', '["customers:read","customers:write","inquiries:read","inquiries:convert","cases:read","cases:write","staff:assign","chapels:schedule","preneed:enroll","notifications:send"]'),
(3, 'ACT-03', 'Accountant & Cashier', 'Walk-in POS, Official Receipts, Installment Verification, Receivables & Financial Reports', '["payments:read","payments:write","payments:verify","receipts:read","receipts:print","preneed:read","reports:sales","reports:aging"]'),
(4, 'ACT-04', 'Inventory & Procurement Lead', 'Memorial Products, Stock Adjustments, Suppliers, Purchase Orders & Partial Deliveries', '["products:read","products:write","inventory:read","inventory:adjust","reservations:manage","suppliers:read","suppliers:write","po:create","po:approve","deliveries:record","reports:inventory"]'),
(5, 'ACT-05', 'Administration & Integration Console', 'System Governance, RBAC Users/Roles, Audit Trail, Notification Retry Queue & Webhook Security', '["admin:all","users:manage","roles:manage","audit:read","integrations:test","notifications:manage","reports:all","po:approve"]');

-- 2. USERS (Password: EternaCare@2026)
INSERT INTO public.users (user_id, role_id, full_name, email, mobile_no, password_hash, is_active, last_login_at) VALUES
(1, 5, 'Clarissa Lim', 'gm@mccfuneral.ph', '+63 917 800 1001', '$2b$12$YZ72xa/wkPej.AVnqBJUE.dT9hzmMmLUk7Mk84RMtEtvwGrbi3AMm', TRUE, '2026-12-30 08:15:00'),
(2, 2, 'Arturo Villaruel', 'director@mccfuneral.ph', '+63 917 800 1002', '$2b$12$YZ72xa/wkPej.AVnqBJUE.dT9hzmMmLUk7Mk84RMtEtvwGrbi3AMm', TRUE, '2026-12-30 08:30:00'),
(3, 2, 'Lorna Morales', 'intake@mccfuneral.ph', '+63 917 800 1003', '$2b$12$YZ72xa/wkPej.AVnqBJUE.dT9hzmMmLUk7Mk84RMtEtvwGrbi3AMm', TRUE, '2026-12-30 07:50:00'),
(4, 3, 'Rosario Mendoza', 'cashier@mccfuneral.ph', '+63 917 800 1004', '$2b$12$YZ72xa/wkPej.AVnqBJUE.dT9hzmMmLUk7Mk84RMtEtvwGrbi3AMm', TRUE, '2026-12-30 08:40:00'),
(5, 4, 'Dante Navarro', 'inventory@mccfuneral.ph', '+63 917 800 1005', '$2b$12$YZ72xa/wkPej.AVnqBJUE.dT9hzmMmLUk7Mk84RMtEtvwGrbi3AMm', TRUE, '2026-12-30 08:05:00'),
(6, 1, 'Maria Santos', 'maria.santos@example.com', '+63 917 555 0142', '$2b$12$YZ72xa/wkPej.AVnqBJUE.dT9hzmMmLUk7Mk84RMtEtvwGrbi3AMm', TRUE, '2026-12-30 09:00:00');

-- 3. CUSTOMERS (Consistent across all actors)
INSERT INTO public.customers (customer_id, user_id, full_name, email, mobile_no, address_barangay, city_municipality, dpa_consent_at, created_by) VALUES
(1, 6, 'Maria Santos', 'maria.santos@example.com', '+63 917 555 0142', 'Brgy. Menzi', 'Mati City, Davao Oriental', '2026-12-28 15:12:00', 2),
(2, NULL, 'Carlos Dizon', 'carlos.dizon@example.com', '+63 918 402 8810', 'Brgy. Central', 'Mati City, Davao Oriental', '2026-12-27 11:20:00', 2),
(3, NULL, 'Teresa Villanueva', 'teresa.villanueva@example.com', '+63 915 721 3309', 'Brgy. Dahican', 'Mati City, Davao Oriental', '2026-12-29 09:45:00', 3),
(4, NULL, 'Daniel Reyes', 'daniel.reyes@example.com', '+63 917 889 1945', 'Brgy. Matiao', 'Mati City, Davao Oriental', '2026-12-28 13:05:00', 3),
(5, NULL, 'Julieta Flores', 'julieta.flores@example.com', '+63 919 340 6120', 'Brgy. Sainz', 'Mati City, Davao Oriental', '2026-05-03 10:00:00', 3);

-- 4. FUNERAL PACKAGES
INSERT INTO public.funeral_packages (package_id, package_code, package_name, service_tier, base_price, highlights_json, inclusions_json, image_path, badge_label, is_active) VALUES
(1, 'standard-dignity', 'Standard Dignity Package', 'STANDARD', 45000.00,
 '["Preparation of the deceased","Standard casket","3-day home or chapel setup"]',
 '["Professional embalming & dignified preparation by DOH-licensed embalmer","Standard white metal or wood-finish casket with pleated lining","3-day home wake equipment or standard chapel viewing setup","Basic floral stand, candle holders, and guest registry book","Hearse transport within Mati City and interment coordination","P.D. 856 permit verification & R.A. 10173 family privacy record"]',
 '/images/gallery-chapel.png', NULL, TRUE),
(2, 'heritage-memorial', 'Heritage Memorial Package', 'HERITAGE', 85000.00,
 '["Chapel A/B viewing","Mahogany casket","Floral tributes and hearse"]',
 '["4-day private viewing in Chapel A or Chapel B at Menzi Complex","Classic Mahogany Hardwood Casket (CSK-MAH-01) with custom nameplate","Fresh white lily & chrysanthemum floral tributes and vigil candles","Dedicated funeral director, licensed embalmer, and ceremonial hearse","Automated Semaphore SMS & SendGrid updates for family members","Installment & PayMongo online settlement support with 80mm OR"]',
 '/images/catalog/classic-mahogany-casket.jpg', 'Most Chosen', TRUE),
(3, 'memorial-executive', 'Memorial Executive Package', 'EXECUTIVE', 145000.00,
 '["Premier chapel","Metal or hardwood casket","Full escort and memorial keepsakes"]',
 '["5-day exclusive booking of the Premier Executive Sanctuary Chapel","Choice of Narra Heritage Hardwood or Pearl-White Steel Casket","Full curated sanctuary floral architecture and tribute candle table","Dedicated ceremonial escort team, family van, and full interment liturgy","Engraved granite lawn marker or ceramic keepsake urn included","Priority 24/7 concierge desk & complete digital memorial archive"]',
 '/images/catalog/premier-executive-chapel.jpg', NULL, TRUE);

-- 5. CHAPEL FACILITIES (Standardized 4 Chapels)
INSERT INTO public.chapel_facilities (chapel_id, chapel_code, chapel_name, capacity, daily_rate, status, description) VALUES
(1, 'CHAP-A', 'Chapel A (Menzi East)', 110, 6500.00, 'OCCUPIED', 'East sanctuary hall with private family lounge and floral alcove'),
(2, 'CHAP-B', 'Chapel B (Menzi West)', 110, 6500.00, 'RESERVED', 'West sanctuary hall with warm acoustic wood paneling'),
(3, 'CHAP-C', 'Chapel C (Garden Wing)', 120, 6500.00, 'AVAILABLE', 'Sunlit garden-facing chapel open immediately for 3–5 day viewing'),
(4, 'CHAP-PREM', 'Premier Executive Sanctuary', 180, 12000.00, 'RESERVED', 'Flagship double-height executive chapel with full livestream audio/video');

-- 6. STAFF MEMBERS (Directors, DOH Embalmers, Ceremonial Drivers, CSRs)
INSERT INTO public.staff_members (staff_id, user_id, staff_code, full_name, specialty_role, license_no, mobile_no, availability_status) VALUES
(1, 2, 'STF-01', 'Arturo Villaruel', 'FUNERAL_DIRECTOR', 'MCC-FD-104', '+63 917 800 1002', 'ASSIGNED'),
(2, 3, 'STF-02', 'Lorna Morales', 'FUNERAL_DIRECTOR', 'MCC-FD-118', '+63 917 800 1003', 'ON_DUTY'),
(3, NULL, 'STF-03', 'Ramon Bautista', 'LICENSED_EMBALMER', 'DOH-EMB-0412', '+63 917 800 1011', 'ASSIGNED'),
(4, NULL, 'STF-04', 'Joel Catacutan', 'LICENSED_EMBALMER', 'DOH-EMB-0589', '+63 917 800 1012', 'AVAILABLE'),
(5, NULL, 'STF-05', 'Ernesto Padillo', 'CEREMONIAL_DRIVER', 'LTO-PRO-8821', '+63 917 800 1021', 'ASSIGNED'),
(6, NULL, 'STF-06', 'Miguel Sarmiento', 'CEREMONIAL_DRIVER', 'LTO-PRO-8845', '+63 917 800 1022', 'AVAILABLE');

-- 7. FUNERAL CASES (Standardized Roberto Santos = EC-SVC-2026-0041)
INSERT INTO public.funeral_cases
(case_id, case_number, customer_id, package_id, chapel_id, director_staff_id, embalmer_staff_id, driver_staff_id, deceased_full_name, date_of_birth, date_of_death, death_cert_ref, pd856_verified, pd856_verified_at, current_stage, viewing_start, viewing_end, interment_datetime, total_contract_amount, notes, created_by) VALUES
(1, 'EC-SVC-2026-0041', 1, 2, 1, 1, 3, 5, 'Roberto Santos', '1952-04-14', '2026-12-28', 'DC-2026-0198', TRUE, '2026-12-28 16:02:00', 'CHAPEL_VIEWING', '2026-12-30 08:00:00', '2027-01-01 21:00:00', '2027-01-02 10:00:00', 85000.00, 'Nameplate: Roberto Santos · Beloved Father', 2),
(2, 'EC-SVC-2026-0042', 2, 3, 2, 1, 4, 5, 'Elena Dizon', '1948-09-22', '2026-12-27', 'DC-2026-0194', TRUE, '2026-12-27 15:10:00', 'INTERMENT', '2026-12-29 11:30:00', '2027-01-01 16:00:00', '2027-01-01 16:30:00', 145000.00, 'Full ceremonial escort requested', 2),
(3, 'EC-SVC-2026-0043', 3, 1, NULL, 2, 3, NULL, 'Marco Villanueva', '1961-11-03', '2026-12-29', NULL, FALSE, NULL, 'INTAKE', NULL, NULL, NULL, 45000.00, 'Awaiting signed P.D. 856 death certificate from Mati Provincial Hospital', 3),
(4, 'EC-SVC-2026-0044', 4, 2, 4, 2, 4, 6, 'Luciana Reyes', '1955-02-19', '2026-12-28', 'DC-2026-0201', TRUE, '2026-12-29 10:20:00', 'EMBALMING', '2026-12-31 09:00:00', '2027-01-03 15:00:00', '2027-01-03 16:00:00', 85000.00, 'Upgraded to Premier Executive Sanctuary viewing slot', 3);

-- 8. FUNERAL CASE MILESTONES (5 Stages per Case)
INSERT INTO public.funeral_case_milestones (case_id, step_order, stage_code, stage_title, status, completed_at, updated_by) VALUES
(1, 1, 'INTAKE', 'Intake & R.A. 10173 Consent', 'DONE', '2026-12-28 15:12:00', 2),
(1, 2, 'EMBALMING', 'P.D. 856 Permit & Embalming', 'DONE', '2026-12-28 16:02:00', 2),
(1, 3, 'CHAPEL_VIEWING', 'Chapel Viewing & Crew Active', 'ACTIVE', NULL, 2),
(1, 4, 'INTERMENT', 'Interment Ceremony', 'UPCOMING', NULL, NULL),
(1, 5, 'COMPLETED', 'Service Completed & Archived', 'UPCOMING', NULL, NULL),
(2, 1, 'INTAKE', 'Intake & R.A. 10173 Consent', 'DONE', '2026-12-27 11:20:00', 2),
(2, 2, 'EMBALMING', 'P.D. 856 Permit & Embalming', 'DONE', '2026-12-27 15:10:00', 2),
(2, 3, 'CHAPEL_VIEWING', 'Chapel Viewing & Crew Active', 'DONE', '2026-12-30 18:00:00', 2),
(2, 4, 'INTERMENT', 'Interment Ceremony', 'ACTIVE', NULL, 2),
(2, 5, 'COMPLETED', 'Service Completed & Archived', 'UPCOMING', NULL, NULL),
(3, 1, 'INTAKE', 'Intake & R.A. 10173 Consent', 'ACTIVE', NULL, 3),
(3, 2, 'EMBALMING', 'P.D. 856 Permit & Embalming', 'UPCOMING', NULL, NULL),
(3, 3, 'CHAPEL_VIEWING', 'Chapel Viewing & Crew Active', 'UPCOMING', NULL, NULL),
(3, 4, 'INTERMENT', 'Interment Ceremony', 'UPCOMING', NULL, NULL),
(3, 5, 'COMPLETED', 'Service Completed & Archived', 'UPCOMING', NULL, NULL),
(4, 1, 'INTAKE', 'Intake & R.A. 10173 Consent', 'DONE', '2026-12-28 13:05:00', 3),
(4, 2, 'EMBALMING', 'P.D. 856 Permit & Embalming', 'ACTIVE', NULL, 3),
(4, 3, 'CHAPEL_VIEWING', 'Chapel Viewing & Crew Active', 'UPCOMING', NULL, NULL),
(4, 4, 'INTERMENT', 'Interment Ceremony', 'UPCOMING', NULL, NULL),
(4, 5, 'COMPLETED', 'Service Completed & Archived', 'UPCOMING', NULL, NULL);

-- 9. CUSTOMER INQUIRIES (Open queue in ACT-02 for live conversion)
INSERT INTO public.customer_inquiries
(inquiry_id, customer_id, contact_name, contact_phone, contact_email, inquiry_type, preferred_package_id, preferred_chapel_name, estimated_amount, notes, status) VALUES
(1, NULL, 'Clarita Navarro', '+63 917 610 2201', 'clarita.navarro@example.com', 'IMMEDIATE_AT_NEED', 2, 'Chapel C (Garden Wing)', 85000.00, 'Requesting hospital transfer from Davao Oriental Provincial Medical Center.', 'NEW'),
(2, 1, 'Maria Santos', '+63 917 555 0142', 'maria.santos@example.com', 'PACKAGE_QUOTE', 2, 'Chapel A (Menzi East)', 94500.00, 'Inquired about adding Engraved Charcoal Granite Marker (GRV-GRN-01) to family case.', 'CONTACTED');

-- 10. DOCUMENTS (Pre-Need Signed Agreement PDF stored in ./storage/uploads)
INSERT INTO public.documents
(document_id, owner_type, owner_id, original_filename, stored_filename, mime_type, size_bytes, storage_provider, uploaded_by) VALUES
(1, 'PRE_NEED_CONTRACT', 1, 'IC-PN-2026-8821_Maria_Santos_Signed_Agreement.pdf', 'IC-PN-2026-8821-Signed-Agreement.pdf', 'application/pdf', 1482, 'local', 2);

-- 11. PRE-NEED CONTRACTS
INSERT INTO public.pre_need_contracts
(contract_id, contract_number, customer_id, package_id, authorized_issuer, plan_title, term_months, contract_price, downpayment_amount, total_paid, remaining_balance, enrollment_date, maturity_date, reminders_enabled, agreement_document_id, status, created_by) VALUES
(1, 'IC-PN-2026-8821', 1, 2, 'Eternal Plans Philippines (IC-Authorized)', '36-Month Heritage Advance Plan', 36, 90000.00, 6500.00, 31500.00, 58500.00, '2026-02-03', '2029-01-03', TRUE, 1, 'ACTIVE', 2),
(2, 'IC-PN-2026-7904', 5, 1, 'Eternal Plans Philippines (IC-Authorized)', '36-Month Standard Dignity Plan', 36, 45000.00, 4500.00, 14500.00, 30500.00, '2026-05-03', '2029-04-03', TRUE, NULL, 'ACTIVE', 3);

-- 12. PRE-NEED INSTALLMENTS (All 36 rows for IC-PN-2026-8821 summing to exact PHP 90,000.00)
INSERT INTO public.pre_need_installments (installment_id, contract_id, installment_no, label, due_date, amount_due, amount_paid, status, paid_at) VALUES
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
INSERT INTO public.payments
(payment_id, idempotency_key, customer_id, case_id, contract_id, installment_id, payer_name, particulars, payment_channel, amount, external_ref, hmac_verified, xero_sync_status, xero_journal_id, verification_status, recorded_by, paid_at) VALUES
(1, 'seed-inst-1', 1, NULL, 1, 1, 'Maria Santos', 'Pre-Need Installment #1 · Down payment (IC-PN-2026-8821)', 'CASH', 6500.00, NULL, FALSE, 'SYNCED', 'XRO-JRN-9301', 'VERIFIED', 4, '2026-02-03 10:15:00'),
(2, 'seed-inst-2', 1, NULL, 1, 2, 'Maria Santos', 'Pre-Need Installment #2 (IC-PN-2026-8821)', 'QR_PH', 2500.00, 'pay_pm_2026_8821_02', TRUE, 'SYNCED', 'XRO-JRN-9312', 'VERIFIED', NULL, '2026-03-03 11:02:00'),
(3, 'seed-inst-3', 1, NULL, 1, 3, 'Maria Santos', 'Pre-Need Installment #3 (IC-PN-2026-8821)', 'MAYA', 2500.00, 'pay_pm_2026_8821_03', TRUE, 'SYNCED', 'XRO-JRN-9325', 'VERIFIED', NULL, '2026-04-03 09:44:00'),
(4, 'seed-inst-4', 1, NULL, 1, 4, 'Maria Santos', 'Pre-Need Installment #4 (IC-PN-2026-8821)', 'GCASH', 2500.00, 'pay_pm_2026_8821_04', TRUE, 'SYNCED', 'XRO-JRN-9338', 'VERIFIED', NULL, '2026-05-03 14:20:00'),
(5, 'seed-inst-5', 1, NULL, 1, 5, 'Maria Santos', 'Pre-Need Installment #5 (IC-PN-2026-8821)', 'CASH', 2500.00, NULL, FALSE, 'SYNCED', 'XRO-JRN-9349', 'VERIFIED', 4, '2026-06-03 15:10:00'),
(6, 'seed-inst-6', 1, NULL, 1, 6, 'Maria Santos', 'Pre-Need Installment #6 (IC-PN-2026-8821)', 'QR_PH', 2500.00, 'pay_pm_2026_8821_06', TRUE, 'SYNCED', 'XRO-JRN-9360', 'VERIFIED', NULL, '2026-07-03 10:30:00'),
(7, 'seed-inst-7', 1, NULL, 1, 7, 'Maria Santos', 'Pre-Need Installment #7 (IC-PN-2026-8821)', 'MAYA', 2500.00, 'pay_pm_2026_8821_07', TRUE, 'SYNCED', 'XRO-JRN-9371', 'VERIFIED', NULL, '2026-08-03 13:05:00'),
(8, 'seed-inst-8', 1, NULL, 1, 8, 'Maria Santos', 'Pre-Need Installment #8 (IC-PN-2026-8821)', 'GCASH', 2500.00, 'pay_pm_2026_8821_08', TRUE, 'SYNCED', 'XRO-JRN-9382', 'VERIFIED', NULL, '2026-09-03 11:50:00'),
(9, 'seed-inst-9', 1, NULL, 1, 9, 'Maria Santos', 'Pre-Need Installment #9 (IC-PN-2026-8821)', 'CASH', 2500.00, NULL, FALSE, 'SYNCED', 'XRO-JRN-9393', 'VERIFIED', 4, '2026-10-03 16:12:00'),
(10, 'seed-inst-10', 1, NULL, 1, 10, 'Maria Santos', 'Pre-Need Installment #10 (IC-PN-2026-8821)', 'QR_PH', 2500.00, 'pay_pm_2026_8821_10', TRUE, 'SYNCED', 'XRO-JRN-9401', 'VERIFIED', NULL, '2026-11-03 09:18:00'),
(11, 'seed-inst-11', 1, NULL, 1, 11, 'Maria Santos', 'Pre-Need Installment #11 (IC-PN-2026-8821)', 'MAYA', 2500.00, 'pay_pm_2026_8821_11', TRUE, 'SYNCED', 'XRO-JRN-9405', 'VERIFIED', NULL, '2026-12-03 14:08:00'),
(12, 'seed-case-44', 4, 4, NULL, NULL, 'Daniel Reyes', 'Heritage Memorial Package — Initial Deposit (EC-SVC-2026-0044)', 'CHECK', 42500.00, 'CHK-BDO-441920', FALSE, 'PENDING', NULL, 'PENDING_REVIEW', 4, '2026-12-28 15:50:00'),
(13, 'seed-case-42', 2, 2, NULL, NULL, 'Carlos Dizon', 'Memorial Executive Package — 50% Deposit (EC-SVC-2026-0042)', 'GCASH', 72500.00, 'pay_pm_2026_0042_01', TRUE, 'SYNCED', 'XRO-JRN-9411', 'VERIFIED', NULL, '2026-12-29 16:42:00'),
(14, 'seed-case-41', 1, 1, NULL, NULL, 'Maria Santos', 'Heritage Memorial Package — Partial Settlement (EC-SVC-2026-0041)', 'QR_PH', 45000.00, 'pay_pm_2026_0041_01', TRUE, 'SYNCED', 'XRO-JRN-9412', 'VERIFIED', NULL, '2026-12-29 18:10:00');

INSERT INTO public.official_receipts
(receipt_id, receipt_number, payment_id, customer_id, issued_to, particulars, reference_code, amount, payment_channel, external_ref, balance_after, cashier_name, issued_at) VALUES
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
INSERT INTO public.memorial_products
(product_id, sku, product_name, category, material, material_detail, dimensions, unit_price, engraving_available, image_path, description) VALUES
(1, 'CSK-MAH-01', 'Classic Mahogany Casket', 'Caskets', 'Hardwood', 'Mahogany', '200×70 cm', 38500.00, TRUE, '/images/catalog/classic-mahogany-casket.jpg', 'Hand-finished solid mahogany hardwood with classic sculpted corners, brushed bronze swing handles, and soft cream pleated interior.'),
(2, 'CSK-MTL-02', 'White Metal Casket', 'Caskets', 'Metal', 'Steel', '200×70 cm', 29500.00, TRUE, '/images/catalog/white-metal-casket.jpg', '18-gauge protective steel finished in serene pearl white with brushed silver trim, gasketed seal, and satin pillow set.'),
(3, 'CSK-NAR-03', 'Narra Heritage Casket', 'Caskets', 'Hardwood', 'Narra', '200×72 cm', 52000.00, TRUE, '/images/catalog/narra-heritage-casket.jpg', 'Heirloom Philippine narra hardwood showcasing natural warm grain, carved perimeter beading, and antique bronze bars.'),
(4, 'URN-MRB-02', 'Marble Urn', 'Urns', 'Marble', 'Marble', '3.5 L', 8200.00, TRUE, '/images/catalog/marble-urn.jpg', 'Solid turned white marble urn featuring soft cool veining and a precision-fitted sealable lid suitable for columbarium or home remembrance.'),
(5, 'URN-CER-04', 'Ceramic Urn', 'Urns', 'Marble', 'Ceramic', '3.5 L', 4800.00, TRUE, '/images/catalog/ceramic-urn.jpg', 'Artisan kiln-fired matte ceramic vessel glazed in serene pearl white and misty slate blue with fitted lid.'),
(6, 'GRV-GRN-01', 'Granite Marker', 'Gravestones & Plaques', 'Granite', 'Granite', '60×40 cm', 9500.00, TRUE, '/images/catalog/granite-marker.jpg', 'Weather-resistant mirror-polished charcoal granite lawn plaque with smooth beveled edges, ready for custom sandblasted inscription.');

INSERT INTO public.inventory (product_id, qty_on_hand, qty_reserved, reorder_threshold, warehouse_bin) VALUES
(1, 4, 1, 2, 'MENZI-A1'),
(2, 5, 0, 2, 'MENZI-A2'),
(3, 1, 0, 2, 'MENZI-A3'),
(4, 4, 0, 2, 'MENZI-B1'),
(5, 11, 0, 3, 'MENZI-B2'),
(6, 1, 0, 2, 'MENZI-C1');

-- 17. PRODUCT RESERVATIONS (Roberto Santos CSK-MAH-01 hold)
INSERT INTO public.product_reservations
(reservation_id, reservation_code, product_id, customer_id, case_id, contract_id, quantity, reserved_price, inscription_notes, status) VALUES
(1, 'RSV-2026-0001', 1, 1, 1, NULL, 1, 38500.00, 'Roberto Santos · Beloved Father (1952–2026)', 'CONFIRMED');

-- 18. STOCK ADJUSTMENTS
INSERT INTO public.stock_adjustments
(product_id, previous_qty, adjustment_qty, new_qty, movement_type, reason_code, notes, adjusted_by, adjusted_by_name, created_at) VALUES
(1, 5, -1, 4, 'STOCK_OUT', 'Customer Reservation', 'Allocated to Case EC-SVC-2026-0041 viewing setup', 5, 'Dante Navarro', '2026-12-28 16:30:00'),
(3, 2, -1, 1, 'MANUAL_ADJUSTMENT', 'Transit Damage', 'Corner veneer scratch noted upon Mati warehouse inspection', 5, 'Dante Navarro', '2026-12-27 14:15:00');

-- 19. SUPPLIERS
INSERT INTO public.suppliers
(supplier_id, supplier_code, supplier_name, contact_person, email, phone, address, integration_mode) VALUES
(1, 'SUP-01', 'Davao Hardwood Casket Artisans', 'Rogelio Tan', 'orders@davaocaskets.ph', '+63 82 224 8910', 'Panacan Industrial Zone, Davao City', 'Supplier Web Portal'),
(2, 'SUP-02', 'Mindanao Stone & Granite Works', 'Evelyn Magbanua', 'dispatch@mindanaogranite.ph', '+63 82 297 4401', 'Tagum-Mati Highway, Davao del Norte', 'Structured CSV Import'),
(3, 'SUP-03', 'Mati Floral & Mortuary Supply Co.', 'Nestor Alcantara', 'supply@matifloral.ph', '+63 87 388 3102', 'Rizal Extension, Mati City, Davao Oriental', 'Secure Email PO');

-- 20. PURCHASE ORDERS, 21. ITEMS & 22. DELIVERIES
INSERT INTO public.purchase_orders
(po_id, po_number, supplier_id, order_date, expected_delivery, total_cost, approval_status, delivery_status, approved_by, created_by, notes) VALUES
(1, 'PO-2026-0094', 1, '2026-12-28', '2027-01-04', 148000.00, 'PENDING_APPROVAL', 'AWAITING_APPROVAL', NULL, 5, 'Restock for low-stock Narra Heritage & Mahogany caskets'),
(2, 'PO-2026-0095', 2, '2026-12-27', '2027-01-02', 34200.00, 'APPROVED', 'PARTIAL', 1, 5, 'First 2 of 6 granite markers received; 4 in transit'),
(3, 'PO-2026-0096', 3, '2026-12-26', '2026-12-30', 22800.00, 'APPROVED', 'SENT', 1, 5, 'Ceramic memorial urn restock dispatched via Secure Email PO');

INSERT INTO public.purchase_order_items
(po_item_id, po_id, product_id, sku, item_description, ordered_qty, received_qty, unit_cost, line_total) VALUES
(1, 1, 3, 'CSK-NAR-03', 'Narra Heritage Casket (200×72 cm)', 3, 0, 36000.00, 108000.00),
(2, 1, 1, 'CSK-MAH-01', 'Classic Mahogany Casket (200×70 cm)', 2, 0, 20000.00, 40000.00),
(3, 2, 6, 'GRV-GRN-01', 'Charcoal Granite Lawn Marker (60×40 cm)', 6, 2, 5700.00, 34200.00),
(4, 3, 5, 'URN-CER-04', 'Artisan Matte Ceramic Urn (3.5 L)', 6, 0, 3800.00, 22800.00);

INSERT INTO public.supplier_deliveries
(delivery_id, po_id, po_item_id, received_qty, delivery_reference, received_by, received_by_name, notes, delivered_at) VALUES
(1, 2, 3, 2, 'DR-MSG-2026-441', 5, 'Dante Navarro', 'Partial delivery (2 of 6 units inspected OK)', '2026-12-29 14:30:00');

-- 23. NOTIFICATIONS & 24. ATTEMPTS (Simulated persistent logs + 1 HTTP 503 RETRYING record)
INSERT INTO public.notifications
(notification_id, customer_id, recipient_address, channel, template_type, subject, message_body, related_entity_type, related_entity_ref, delivery_status, attempt_count, max_attempts, next_retry_at, last_http_code, dedupe_key, is_read, sent_at, created_at) VALUES
(1, 1, '+63 917 555 0142', 'SMS', 'BOOKING_CONFIRMATION', 'Chapel A Viewing Confirmed', '[SIMULATED SMS] MCC EternaCare: Chapel A (Menzi East) is confirmed for Roberto Santos (Case EC-SVC-2026-0041) starting 30 Dec 2026, 8:00 AM.', 'FUNERAL_CASE', 'EC-SVC-2026-0041', 'SENT_SIMULATED', 1, 4, NULL, 200, 'seed-notif-1', FALSE, '2026-12-29 09:05:00', '2026-12-29 09:05:00'),
(2, 1, 'maria.santos@example.com', 'EMAIL', 'DIGITAL_RECEIPT', 'Official Receipt EC-OR-2026-10482', '[SIMULATED EMAIL] Dear Maria Santos, Official Receipt EC-OR-2026-10482 for PHP 45,000.00 (Case EC-SVC-2026-0041) has been recorded.', 'OFFICIAL_RECEIPT', 'EC-OR-2026-10482', 'SENT_SIMULATED', 1, 4, NULL, 202, 'seed-notif-2', FALSE, '2026-12-29 18:10:05', '2026-12-29 18:10:05'),
(3, 1, '+63 917 555 0142', 'SMS', 'PERMIT_CLEARED', 'P.D. 856 Sanitary Permit Verified', '[SIMULATED SMS] MCC EternaCare: P.D. 856 Certificate DC-2026-0198 for Case EC-SVC-2026-0041 has been verified.', 'FUNERAL_CASE', 'EC-SVC-2026-0041', 'SENT_SIMULATED', 1, 4, NULL, 200, 'seed-notif-3', TRUE, '2026-12-28 16:03:00', '2026-12-28 16:03:00'),
(4, 1, '+63 917 555 0142', 'SMS', 'T5_REMINDER', 'T-5 Pre-Need Installment #12 Reminder', '[SIMULATED SMS] MCC EternaCare: Installment #12 (PHP 3,500.00) for Contract IC-PN-2026-8821 is due on 03 Jan 2027.', 'PRE_NEED_INSTALLMENT', 'IC-PN-2026-8821#12', 'SENT_SIMULATED', 1, 4, NULL, 200, 't5-IC-PN-2026-8821-12', FALSE, '2026-12-29 08:00:00', '2026-12-29 08:00:00'),
(5, 5, '+63 919 340 6120', 'SMS', 'T5_REMINDER', 'T-5 Pre-Need Installment #9 Reminder', '[SIMULATED SMS] MCC EternaCare: Installment #9 (PHP 2,000.00) for Contract IC-PN-2026-7904 is due on 03 Jan 2027.', 'PRE_NEED_INSTALLMENT', 'IC-PN-2026-7904#9', 'RETRYING', 2, 4, '2026-12-31 09:30:00', 503, 't5-IC-PN-2026-7904-9', FALSE, NULL, '2026-12-30 08:00:00');

INSERT INTO public.notification_attempts
(notification_id, attempt_number, simulated_provider, http_status, response_summary, backoff_seconds, attempted_at) VALUES
(1, 1, 'semaphore_sms_sim', 200, 'Simulated carrier queue accepted message', 0, '2026-12-29 09:05:00'),
(2, 1, 'sendgrid_mail_sim', 202, 'Simulated transactional email queued', 0, '2026-12-29 18:10:05'),
(3, 1, 'semaphore_sms_sim', 200, 'Simulated carrier queue accepted message', 0, '2026-12-28 16:03:00'),
(4, 1, 'semaphore_sms_sim', 200, 'Simulated T-5 reminder dispatched', 0, '2026-12-29 08:00:00'),
(5, 1, 'semaphore_sms_sim', 503, 'Simulated HTTP 503 Service Unavailable — scheduled backoff 30s', 30, '2026-12-30 08:00:00'),
(5, 2, 'semaphore_sms_sim', 503, 'Simulated HTTP 503 Service Unavailable — scheduled backoff 120s', 120, '2026-12-30 08:00:30');

-- 25. WEBHOOK EVENTS
INSERT INTO public.webhook_events
(provider, event_type, external_event_id, signature_header, hmac_valid, http_status_returned, payload_json, ip_address, received_at) VALUES
('paymongo_v2', 'checkout_session.payment.paid', 'evt_pm_2026_0041_01', 't=1767031800,te=8f14e45fceea167a5a36dedd4bea2543', TRUE, 200, '{"event":"checkout_session.payment.paid","receipt":"EC-OR-2026-10482","amount":45000}', '127.0.0.1', '2026-12-29 18:10:00');

-- 26. AUDIT LOGS
INSERT INTO public.audit_logs
(user_id, actor_name, actor_code, action_code, entity_table, entity_ref, details_json, ip_address, created_at) VALUES
(1, 'Clarissa Lim', 'ACT-05', 'PO_APPROVED', 'purchase_orders', 'PO-2026-0095', '{"supplier":"Mindanao Stone & Granite Works","amount":34200}', '192.168.10.11', '2026-12-27 16:10:55'),
(2, 'Arturo Villaruel', 'ACT-02', 'PD856_PERMIT_CLEARED', 'funeral_cases', 'EC-SVC-2026-0041', '{"death_cert_ref":"DC-2026-0198"}', '192.168.10.24', '2026-12-28 16:02:00'),
(5, 'Dante Navarro', 'ACT-04', 'PARTIAL_DELIVERY_RECORDED', 'purchase_orders', 'PO-2026-0095', '{"sku":"GRV-GRN-01","received_qty":2,"ordered_qty":6}', '192.168.10.32', '2026-12-29 14:30:00'),
(NULL, 'PayMongo Webhook', 'ACT-05', 'PAYMENT_VERIFIED_HMAC', 'official_receipts', 'EC-OR-2026-10482', '{"customer":"Maria Santos","amount":45000}', '127.0.0.1', '2026-12-29 18:10:00');

-- ============================================================================
-- RESET IDENTITY SEQUENCES (26 Tables with Identity PKs)
-- ============================================================================
SELECT setval(pg_get_serial_sequence('public.roles', 'role_id'), COALESCE((SELECT MAX(role_id) FROM public.roles), 1), (SELECT COUNT(*) > 0 FROM public.roles));
SELECT setval(pg_get_serial_sequence('public.users', 'user_id'), COALESCE((SELECT MAX(user_id) FROM public.users), 1), (SELECT COUNT(*) > 0 FROM public.users));
SELECT setval(pg_get_serial_sequence('public.customers', 'customer_id'), COALESCE((SELECT MAX(customer_id) FROM public.customers), 1), (SELECT COUNT(*) > 0 FROM public.customers));
SELECT setval(pg_get_serial_sequence('public.funeral_packages', 'package_id'), COALESCE((SELECT MAX(package_id) FROM public.funeral_packages), 1), (SELECT COUNT(*) > 0 FROM public.funeral_packages));
SELECT setval(pg_get_serial_sequence('public.chapel_facilities', 'chapel_id'), COALESCE((SELECT MAX(chapel_id) FROM public.chapel_facilities), 1), (SELECT COUNT(*) > 0 FROM public.chapel_facilities));
SELECT setval(pg_get_serial_sequence('public.staff_members', 'staff_id'), COALESCE((SELECT MAX(staff_id) FROM public.staff_members), 1), (SELECT COUNT(*) > 0 FROM public.staff_members));
SELECT setval(pg_get_serial_sequence('public.funeral_cases', 'case_id'), COALESCE((SELECT MAX(case_id) FROM public.funeral_cases), 1), (SELECT COUNT(*) > 0 FROM public.funeral_cases));
SELECT setval(pg_get_serial_sequence('public.customer_inquiries', 'inquiry_id'), COALESCE((SELECT MAX(inquiry_id) FROM public.customer_inquiries), 1), (SELECT COUNT(*) > 0 FROM public.customer_inquiries));
SELECT setval(pg_get_serial_sequence('public.funeral_case_milestones', 'milestone_id'), COALESCE((SELECT MAX(milestone_id) FROM public.funeral_case_milestones), 1), (SELECT COUNT(*) > 0 FROM public.funeral_case_milestones));
SELECT setval(pg_get_serial_sequence('public.documents', 'document_id'), COALESCE((SELECT MAX(document_id) FROM public.documents), 1), (SELECT COUNT(*) > 0 FROM public.documents));
SELECT setval(pg_get_serial_sequence('public.pre_need_contracts', 'contract_id'), COALESCE((SELECT MAX(contract_id) FROM public.pre_need_contracts), 1), (SELECT COUNT(*) > 0 FROM public.pre_need_contracts));
SELECT setval(pg_get_serial_sequence('public.pre_need_installments', 'installment_id'), COALESCE((SELECT MAX(installment_id) FROM public.pre_need_installments), 1), (SELECT COUNT(*) > 0 FROM public.pre_need_installments));
SELECT setval(pg_get_serial_sequence('public.payments', 'payment_id'), COALESCE((SELECT MAX(payment_id) FROM public.payments), 1), (SELECT COUNT(*) > 0 FROM public.payments));
SELECT setval(pg_get_serial_sequence('public.official_receipts', 'receipt_id'), COALESCE((SELECT MAX(receipt_id) FROM public.official_receipts), 1), (SELECT COUNT(*) > 0 FROM public.official_receipts));
SELECT setval(pg_get_serial_sequence('public.memorial_products', 'product_id'), COALESCE((SELECT MAX(product_id) FROM public.memorial_products), 1), (SELECT COUNT(*) > 0 FROM public.memorial_products));
SELECT setval(pg_get_serial_sequence('public.inventory', 'inventory_id'), COALESCE((SELECT MAX(inventory_id) FROM public.inventory), 1), (SELECT COUNT(*) > 0 FROM public.inventory));
SELECT setval(pg_get_serial_sequence('public.product_reservations', 'reservation_id'), COALESCE((SELECT MAX(reservation_id) FROM public.product_reservations), 1), (SELECT COUNT(*) > 0 FROM public.product_reservations));
SELECT setval(pg_get_serial_sequence('public.stock_adjustments', 'adjustment_id'), COALESCE((SELECT MAX(adjustment_id) FROM public.stock_adjustments), 1), (SELECT COUNT(*) > 0 FROM public.stock_adjustments));
SELECT setval(pg_get_serial_sequence('public.suppliers', 'supplier_id'), COALESCE((SELECT MAX(supplier_id) FROM public.suppliers), 1), (SELECT COUNT(*) > 0 FROM public.suppliers));
SELECT setval(pg_get_serial_sequence('public.purchase_orders', 'po_id'), COALESCE((SELECT MAX(po_id) FROM public.purchase_orders), 1), (SELECT COUNT(*) > 0 FROM public.purchase_orders));
SELECT setval(pg_get_serial_sequence('public.purchase_order_items', 'po_item_id'), COALESCE((SELECT MAX(po_item_id) FROM public.purchase_order_items), 1), (SELECT COUNT(*) > 0 FROM public.purchase_order_items));
SELECT setval(pg_get_serial_sequence('public.supplier_deliveries', 'delivery_id'), COALESCE((SELECT MAX(delivery_id) FROM public.supplier_deliveries), 1), (SELECT COUNT(*) > 0 FROM public.supplier_deliveries));
SELECT setval(pg_get_serial_sequence('public.notifications', 'notification_id'), COALESCE((SELECT MAX(notification_id) FROM public.notifications), 1), (SELECT COUNT(*) > 0 FROM public.notifications));
SELECT setval(pg_get_serial_sequence('public.notification_attempts', 'attempt_id'), COALESCE((SELECT MAX(attempt_id) FROM public.notification_attempts), 1), (SELECT COUNT(*) > 0 FROM public.notification_attempts));
SELECT setval(pg_get_serial_sequence('public.webhook_events', 'webhook_id'), COALESCE((SELECT MAX(webhook_id) FROM public.webhook_events), 1), (SELECT COUNT(*) > 0 FROM public.webhook_events));
SELECT setval(pg_get_serial_sequence('public.audit_logs', 'log_id'), COALESCE((SELECT MAX(log_id) FROM public.audit_logs), 1), (SELECT COUNT(*) > 0 FROM public.audit_logs));
