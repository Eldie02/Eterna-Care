import type {
  ChapelRepository,
  CustomerRepository,
  FuneralCaseRepository,
  StaffRepository,
} from "@/lib/db/interfaces/repositories";
import type {
  CaseMilestoneRecord,
  CaseStage,
  ChapelFacilityRecord,
  ChapelStatus,
  CustomerInquiryRecord,
  CustomerRecord,
  FuneralCaseRecord,
  FuneralPackageRecord,
  InquiryStatus,
  InquiryType,
  StaffAvailability,
  StaffMemberRecord,
  StaffSpecialty,
} from "@/types/domain";
import {
  executeStatement,
  queryRows,
  toIsoStr,
  toNullableIsoStr,
  withPgTransaction,
  type PgRow,
} from "./pg-pool";

const STAGE_ORDER: readonly {
  step: number;
  code: CaseStage;
  title: string;
}[] = [
  { step: 1, code: "INTAKE", title: "Intake & R.A. 10173 Consent" },
  { step: 2, code: "EMBALMING", title: "P.D. 856 Permit & Embalming" },
  { step: 3, code: "CHAPEL_VIEWING", title: "Chapel Viewing & Crew Active" },
  { step: 4, code: "INTERMENT", title: "Interment Ceremony" },
  { step: 5, code: "COMPLETED", title: "Service Completed & Archived" },
];

const ADVISORY_LOCK_FUNERAL_CASES = 1001;

function parseStringArray(raw: unknown): string[] {
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function mapCustomerRow(r: PgRow): CustomerRecord {
  return {
    customerId: Number(r.customer_id),
    userId: r.user_id ? Number(r.user_id) : null,
    fullName: String(r.full_name),
    email: String(r.email),
    mobileNo: String(r.mobile_no),
    addressBarangay: String(r.address_barangay),
    cityMunicipality: String(r.city_municipality),
    dpaConsentAt: toIsoStr(r.dpa_consent_at),
    activeCasesCount:
      r.active_cases_count !== undefined
        ? Number(r.active_cases_count)
        : undefined,
    activeContractsCount:
      r.active_contracts_count !== undefined
        ? Number(r.active_contracts_count)
        : undefined,
    createdAt: toIsoStr(r.created_at),
  };
}

function mapInquiryRow(r: PgRow): CustomerInquiryRecord {
  return {
    inquiryId: Number(r.inquiry_id),
    customerId: r.customer_id ? Number(r.customer_id) : null,
    contactName: String(r.contact_name),
    contactPhone: String(r.contact_phone),
    contactEmail: r.contact_email ? String(r.contact_email) : null,
    inquiryType: r.inquiry_type as InquiryType,
    preferredPackageId: r.preferred_package_id
      ? Number(r.preferred_package_id)
      : null,
    preferredPackageName: r.preferred_package_name
      ? String(r.preferred_package_name)
      : null,
    preferredChapelName: r.preferred_chapel_name
      ? String(r.preferred_chapel_name)
      : null,
    estimatedAmount:
      r.estimated_amount !== null && r.estimated_amount !== undefined
        ? Number(r.estimated_amount)
        : null,
    notes: r.notes ? String(r.notes) : null,
    status: r.status as InquiryStatus,
    convertedCaseId: r.converted_case_id ? Number(r.converted_case_id) : null,
    convertedCaseNumber: r.converted_case_number
      ? String(r.converted_case_number)
      : null,
    createdAt: toIsoStr(r.created_at),
  };
}

export class PostgresCustomerRepository implements CustomerRepository {
  async listCustomers(search?: string): Promise<CustomerRecord[]> {
    const params: unknown[] = [];
    let whereSql = "";
    if (search?.trim()) {
      whereSql =
        "WHERE c.full_name ILIKE $1 OR c.email ILIKE $1 OR c.mobile_no ILIKE $1 OR c.address_barangay ILIKE $1";
      params.push(`%${search.trim()}%`);
    }
    const rows = await queryRows(
      `SELECT c.*,
              (SELECT COUNT(*) FROM funeral_cases fc WHERE fc.customer_id = c.customer_id AND fc.current_stage <> 'COMPLETED') AS active_cases_count,
              (SELECT COUNT(*) FROM pre_need_contracts pc WHERE pc.customer_id = c.customer_id AND pc.status = 'ACTIVE') AS active_contracts_count
       FROM customers c
       ${whereSql}
       ORDER BY c.customer_id DESC`,
      params
    );
    return rows.map(mapCustomerRow);
  }

  async findById(customerId: number): Promise<CustomerRecord | null> {
    const rows = await queryRows(
      `SELECT * FROM customers WHERE customer_id = $1 LIMIT 1`,
      [customerId]
    );
    return rows.length ? mapCustomerRow(rows[0]) : null;
  }

  async findByUserId(userId: number): Promise<CustomerRecord | null> {
    const rows = await queryRows(
      `SELECT * FROM customers WHERE user_id = $1 LIMIT 1`,
      [userId]
    );
    return rows.length ? mapCustomerRow(rows[0]) : null;
  }

  async findByEmail(email: string): Promise<CustomerRecord | null> {
    const rows = await queryRows(
      `SELECT * FROM customers WHERE LOWER(email) = LOWER($1) LIMIT 1`,
      [email.trim()]
    );
    return rows.length ? mapCustomerRow(rows[0]) : null;
  }

  async createCustomer(input: {
    userId?: number | null;
    fullName: string;
    email: string;
    mobileNo: string;
    addressBarangay: string;
    cityMunicipality?: string;
    createdBy?: number | null;
  }): Promise<CustomerRecord> {
    const res = await executeStatement(
      `INSERT INTO customers
       (user_id, full_name, email, mobile_no, address_barangay, city_municipality, dpa_consent_at, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), $7)
       RETURNING customer_id`,
      [
        input.userId ?? null,
        input.fullName.trim(),
        input.email.trim().toLowerCase(),
        input.mobileNo.trim(),
        input.addressBarangay.trim() || "Brgy. Menzi",
        input.cityMunicipality?.trim() || "Mati City, Davao Oriental",
        input.createdBy ?? null,
      ]
    );
    const created = await this.findById(Number(res.rows[0].customer_id));
    if (!created) throw new Error("Failed to load created customer");
    return created;
  }

  async updateCustomer(
    customerId: number,
    input: {
      fullName: string;
      email: string;
      mobileNo: string;
      addressBarangay: string;
      cityMunicipality: string;
    }
  ): Promise<CustomerRecord | null> {
    await executeStatement(
      `UPDATE customers
       SET full_name = $1, email = $2, mobile_no = $3, address_barangay = $4, city_municipality = $5
       WHERE customer_id = $6`,
      [
        input.fullName.trim(),
        input.email.trim().toLowerCase(),
        input.mobileNo.trim(),
        input.addressBarangay.trim(),
        input.cityMunicipality.trim(),
        customerId,
      ]
    );
    return this.findById(customerId);
  }

  async listInquiries(status?: InquiryStatus): Promise<CustomerInquiryRecord[]> {
    const params: unknown[] = [];
    const whereSql = status ? "WHERE i.status = $1" : "";
    if (status) params.push(status);

    const rows = await queryRows(
      `SELECT i.*, p.package_name AS preferred_package_name, fc.case_number AS converted_case_number
       FROM customer_inquiries i
       LEFT JOIN funeral_packages p ON p.package_id = i.preferred_package_id
       LEFT JOIN funeral_cases fc ON fc.case_id = i.converted_case_id
       ${whereSql}
       ORDER BY i.inquiry_id DESC`,
      params
    );
    return rows.map(mapInquiryRow);
  }

  async findInquiryById(inquiryId: number): Promise<CustomerInquiryRecord | null> {
    const rows = await queryRows(
      `SELECT i.*, p.package_name AS preferred_package_name, fc.case_number AS converted_case_number
       FROM customer_inquiries i
       LEFT JOIN funeral_packages p ON p.package_id = i.preferred_package_id
       LEFT JOIN funeral_cases fc ON fc.case_id = i.converted_case_id
       WHERE i.inquiry_id = $1
       LIMIT 1`,
      [inquiryId]
    );
    return rows.length ? mapInquiryRow(rows[0]) : null;
  }

  async createInquiry(input: {
    customerId?: number | null;
    contactName: string;
    contactPhone: string;
    contactEmail?: string | null;
    inquiryType: InquiryType;
    preferredPackageId?: number | null;
    preferredChapelName?: string | null;
    estimatedAmount?: number | null;
    notes?: string | null;
  }): Promise<CustomerInquiryRecord> {
    const res = await executeStatement(
      `INSERT INTO customer_inquiries
       (customer_id, contact_name, contact_phone, contact_email, inquiry_type, preferred_package_id, preferred_chapel_name, estimated_amount, notes, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'NEW')
       RETURNING inquiry_id`,
      [
        input.customerId ?? null,
        input.contactName.trim(),
        input.contactPhone.trim(),
        input.contactEmail?.trim() || null,
        input.inquiryType,
        input.preferredPackageId ?? null,
        input.preferredChapelName?.trim() || null,
        input.estimatedAmount ?? null,
        input.notes?.trim() || null,
      ]
    );
    const created = await this.findInquiryById(Number(res.rows[0].inquiry_id));
    if (!created) throw new Error("Failed to load created inquiry");
    return created;
  }

  async updateInquiryStatus(
    inquiryId: number,
    status: InquiryStatus,
    convertedCaseId?: number | null
  ): Promise<CustomerInquiryRecord | null> {
    await executeStatement(
      `UPDATE customer_inquiries
       SET status = $1, converted_case_id = COALESCE($2, converted_case_id)
       WHERE inquiry_id = $3`,
      [status, convertedCaseId ?? null, inquiryId]
    );
    return this.findInquiryById(inquiryId);
  }
}

export class PostgresChapelRepository implements ChapelRepository {
  async listChapels(): Promise<ChapelFacilityRecord[]> {
    const rows = await queryRows(
      `SELECT ch.*,
              fc.case_number AS active_case_number,
              fc.deceased_full_name AS active_deceased_name,
              cu.full_name AS active_family_name,
              fc.viewing_start,
              fc.viewing_end
       FROM chapel_facilities ch
       LEFT JOIN funeral_cases fc
         ON fc.chapel_id = ch.chapel_id
        AND fc.current_stage IN ('EMBALMING','CHAPEL_VIEWING','INTERMENT')
       LEFT JOIN customers cu ON cu.customer_id = fc.customer_id
       ORDER BY ch.chapel_id ASC`
    );
    const seen = new Set<number>();
    const out: ChapelFacilityRecord[] = [];
    for (const r of rows) {
      const id = Number(r.chapel_id);
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({
        chapelId: id,
        chapelCode: String(r.chapel_code),
        chapelName: String(r.chapel_name),
        capacity: Number(r.capacity),
        dailyRate: Number(r.daily_rate),
        status: r.status as ChapelStatus,
        description: r.description ? String(r.description) : null,
        activeCaseNumber: r.active_case_number
          ? String(r.active_case_number)
          : null,
        activeDeceasedName: r.active_deceased_name
          ? String(r.active_deceased_name)
          : null,
        activeFamilyName: r.active_family_name
          ? String(r.active_family_name)
          : null,
        viewingStart: toNullableIsoStr(r.viewing_start),
        viewingEnd: toNullableIsoStr(r.viewing_end),
      });
    }
    return out;
  }

  async findById(chapelId: number): Promise<ChapelFacilityRecord | null> {
    const list = await this.listChapels();
    return list.find((c) => c.chapelId === chapelId) ?? null;
  }

  async updateChapelStatus(chapelId: number, status: ChapelStatus): Promise<void> {
    await executeStatement(
      `UPDATE chapel_facilities SET status = $1 WHERE chapel_id = $2`,
      [status, chapelId]
    );
  }

  async hasOverlappingBooking(input: {
    chapelId: number;
    viewingStart: string;
    viewingEnd: string;
    excludeCaseId?: number;
  }): Promise<{
    conflict: boolean;
    conflictingCaseNumber?: string;
    conflictingFamily?: string;
  }> {
    const params: unknown[] = [
      input.chapelId,
      input.viewingEnd,
      input.viewingStart,
    ];
    let excludeSql = "";
    if (input.excludeCaseId) {
      params.push(input.excludeCaseId);
      excludeSql = `AND fc.case_id <> $${params.length}`;
    }

    const rows = await queryRows(
      `SELECT fc.case_number, cu.full_name
       FROM funeral_cases fc
       INNER JOIN customers cu ON cu.customer_id = fc.customer_id
       WHERE fc.chapel_id = $1
         AND fc.current_stage <> 'COMPLETED'
         AND (
           (fc.viewing_start IS NOT NULL AND fc.viewing_end IS NOT NULL
            AND fc.viewing_start < $2::timestamptz AND fc.viewing_end > $3::timestamptz)
           OR (fc.viewing_start IS NULL)
         )
         ${excludeSql}
       LIMIT 1`,
      params
    );

    if (rows.length > 0) {
      return {
        conflict: true,
        conflictingCaseNumber: String(rows[0].case_number),
        conflictingFamily: String(rows[0].full_name),
      };
    }

    const chapelRows = await queryRows(
      `SELECT status FROM chapel_facilities WHERE chapel_id = $1 LIMIT 1`,
      [input.chapelId]
    );
    if (chapelRows.length && chapelRows[0].status === "MAINTENANCE") {
      return { conflict: true, conflictingCaseNumber: "MAINTENANCE" };
    }
    return { conflict: false };
  }
}

export class PostgresStaffRepository implements StaffRepository {
  async listStaff(specialty?: StaffSpecialty): Promise<StaffMemberRecord[]> {
    const params: unknown[] = [];
    const whereSql = specialty ? "WHERE s.specialty_role = $1" : "";
    if (specialty) params.push(specialty);

    const rows = await queryRows(
      `SELECT s.*,
              (SELECT fc.case_number
               FROM funeral_cases fc
               WHERE fc.current_stage <> 'COMPLETED'
                 AND (fc.director_staff_id = s.staff_id OR fc.embalmer_staff_id = s.staff_id OR fc.driver_staff_id = s.staff_id)
               ORDER BY fc.case_id DESC
               LIMIT 1) AS active_case_number
       FROM staff_members s
       ${whereSql}
       ORDER BY s.staff_id ASC`,
      params
    );
    return rows.map((r) => ({
      staffId: Number(r.staff_id),
      userId: r.user_id ? Number(r.user_id) : null,
      staffCode: String(r.staff_code),
      fullName: String(r.full_name),
      specialtyRole: r.specialty_role as StaffSpecialty,
      licenseNo: String(r.license_no),
      mobileNo: r.mobile_no ? String(r.mobile_no) : null,
      availabilityStatus: r.availability_status as StaffAvailability,
      activeAssignmentLabel: r.active_case_number
        ? `Assigned to ${r.active_case_number}`
        : "Standby — Menzi Complex",
    }));
  }

  async findById(staffId: number): Promise<StaffMemberRecord | null> {
    const list = await this.listStaff();
    return list.find((s) => s.staffId === staffId) ?? null;
  }

  async updateAvailability(
    staffId: number,
    status: StaffAvailability
  ): Promise<StaffMemberRecord | null> {
    await executeStatement(
      `UPDATE staff_members SET availability_status = $1 WHERE staff_id = $2`,
      [status, staffId]
    );
    return this.findById(staffId);
  }
}

function mapFuneralCaseRow(
  r: PgRow,
  milestones?: CaseMilestoneRecord[]
): FuneralCaseRecord {
  return {
    caseId: Number(r.case_id),
    caseNumber: String(r.case_number),
    customerId: Number(r.customer_id),
    customerName: String(r.customer_name),
    customerMobile: String(r.customer_mobile),
    customerEmail: String(r.customer_email),
    packageId: Number(r.package_id),
    packageName: String(r.package_name),
    chapelId: r.chapel_id ? Number(r.chapel_id) : null,
    chapelName: r.chapel_name ? String(r.chapel_name) : null,
    directorStaffId: r.director_staff_id ? Number(r.director_staff_id) : null,
    directorName: r.director_name ? String(r.director_name) : null,
    embalmerStaffId: r.embalmer_staff_id ? Number(r.embalmer_staff_id) : null,
    embalmerName: r.embalmer_name ? String(r.embalmer_name) : null,
    embalmerLicense: r.embalmer_license ? String(r.embalmer_license) : null,
    driverStaffId: r.driver_staff_id ? Number(r.driver_staff_id) : null,
    driverName: r.driver_name ? String(r.driver_name) : null,
    deceasedFullName: String(r.deceased_full_name),
    dateOfBirth: toNullableIsoStr(r.date_of_birth),
    dateOfDeath: toNullableIsoStr(r.date_of_death),
    deathCertRef: r.death_cert_ref ? String(r.death_cert_ref) : null,
    pd856Verified: Boolean(r.pd856_verified),
    pd856VerifiedAt: toNullableIsoStr(r.pd856_verified_at),
    currentStage: r.current_stage as CaseStage,
    viewingStart: toNullableIsoStr(r.viewing_start),
    viewingEnd: toNullableIsoStr(r.viewing_end),
    intermentDatetime: toNullableIsoStr(r.interment_datetime),
    totalContractAmount: Number(r.total_contract_amount),
    notes: r.notes ? String(r.notes) : null,
    createdAt: toIsoStr(r.created_at),
    milestones,
  };
}

const CASE_BASE_SELECT = `
  SELECT fc.*,
         cu.full_name AS customer_name,
         cu.mobile_no AS customer_mobile,
         cu.email AS customer_email,
         pkg.package_name,
         ch.chapel_name,
         sd.full_name AS director_name,
         se.full_name AS embalmer_name,
         se.license_no AS embalmer_license,
         sv.full_name AS driver_name
  FROM funeral_cases fc
  INNER JOIN customers cu ON cu.customer_id = fc.customer_id
  INNER JOIN funeral_packages pkg ON pkg.package_id = fc.package_id
  LEFT JOIN chapel_facilities ch ON ch.chapel_id = fc.chapel_id
  LEFT JOIN staff_members sd ON sd.staff_id = fc.director_staff_id
  LEFT JOIN staff_members se ON se.staff_id = fc.embalmer_staff_id
  LEFT JOIN staff_members sv ON sv.staff_id = fc.driver_staff_id
`;

export class PostgresFuneralCaseRepository implements FuneralCaseRepository {
  async listPackages(): Promise<FuneralPackageRecord[]> {
    const rows = await queryRows(
      `SELECT * FROM funeral_packages WHERE is_active = TRUE ORDER BY base_price ASC`
    );
    return rows.map((r) => ({
      packageId: Number(r.package_id),
      packageCode: String(r.package_code),
      packageName: String(r.package_name),
      serviceTier: r.service_tier as "STANDARD" | "HERITAGE" | "EXECUTIVE",
      basePrice: Number(r.base_price),
      highlights: parseStringArray(r.highlights_json),
      inclusions: parseStringArray(r.inclusions_json),
      imagePath: String(r.image_path),
      badgeLabel: r.badge_label ? String(r.badge_label) : null,
      isActive: Boolean(r.is_active),
    }));
  }

  async findPackageById(packageId: number): Promise<FuneralPackageRecord | null> {
    const pkgs = await this.listPackages();
    return pkgs.find((p) => p.packageId === packageId) ?? null;
  }

  private async loadMilestonesMap(
    caseIds: number[]
  ): Promise<Map<number, CaseMilestoneRecord[]>> {
    const map = new Map<number, CaseMilestoneRecord[]>();
    if (!caseIds.length) return map;
    const rows = await queryRows(
      `SELECT * FROM funeral_case_milestones
       WHERE case_id = ANY($1::int[])
       ORDER BY case_id ASC, step_order ASC`,
      [caseIds]
    );
    for (const r of rows) {
      const cid = Number(r.case_id);
      const list = map.get(cid) ?? [];
      list.push({
        milestoneId: Number(r.milestone_id),
        caseId: cid,
        stepOrder: Number(r.step_order),
        stageCode: r.stage_code as CaseStage,
        stageTitle: String(r.stage_title),
        status: r.status as "DONE" | "ACTIVE" | "UPCOMING",
        completedAt: toNullableIsoStr(r.completed_at),
      });
      map.set(cid, list);
    }
    return map;
  }

  async listCases(filters?: {
    customerId?: number;
    stage?: CaseStage;
    permitOnlyHold?: boolean;
  }): Promise<FuneralCaseRecord[]> {
    const clauses: string[] = [];
    const params: unknown[] = [];

    if (filters?.customerId) {
      params.push(filters.customerId);
      clauses.push(`fc.customer_id = $${params.length}`);
    }
    if (filters?.stage) {
      params.push(filters.stage);
      clauses.push(`fc.current_stage = $${params.length}`);
    }
    if (filters?.permitOnlyHold) {
      clauses.push("fc.pd856_verified = FALSE");
    }

    const whereSql = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    const rows = await queryRows(
      `${CASE_BASE_SELECT} ${whereSql} ORDER BY fc.case_id DESC`,
      params
    );
    const ids = rows.map((r) => Number(r.case_id));
    const msMap = await this.loadMilestonesMap(ids);
    return rows.map((r) =>
      mapFuneralCaseRow(r, msMap.get(Number(r.case_id)) ?? [])
    );
  }

  async findCaseById(caseId: number): Promise<FuneralCaseRecord | null> {
    const rows = await queryRows(
      `${CASE_BASE_SELECT} WHERE fc.case_id = $1 LIMIT 1`,
      [caseId]
    );
    if (!rows.length) return null;
    const msMap = await this.loadMilestonesMap([caseId]);
    return mapFuneralCaseRow(rows[0], msMap.get(caseId) ?? []);
  }

  async findCaseByNumber(caseNumber: string): Promise<FuneralCaseRecord | null> {
    const rows = await queryRows(
      `${CASE_BASE_SELECT} WHERE fc.case_number = $1 LIMIT 1`,
      [caseNumber.trim()]
    );
    if (!rows.length) return null;
    const cid = Number(rows[0].case_id);
    const msMap = await this.loadMilestonesMap([cid]);
    return mapFuneralCaseRow(rows[0], msMap.get(cid) ?? []);
  }

  async createCase(input: {
    customerId: number;
    packageId: number;
    deceasedFullName: string;
    dateOfBirth?: string | null;
    dateOfDeath?: string | null;
    deathCertRef?: string | null;
    pd856Verified?: boolean;
    notes?: string | null;
    createdBy?: number | null;
  }): Promise<FuneralCaseRecord> {
    const newCaseId = await withPgTransaction(async (client) => {
      const pkgRows = await queryRows(
        `SELECT base_price FROM funeral_packages WHERE package_id = $1 LIMIT 1`,
        [input.packageId],
        client
      );
      if (!pkgRows.length) throw new Error("Selected funeral package not found");
      const basePrice = Number(pkgRows[0].base_price);

      await executeStatement(
        `SELECT pg_advisory_xact_lock($1)`,
        [ADVISORY_LOCK_FUNERAL_CASES],
        client
      );
      const seqRows = await queryRows(
        `SELECT COALESCE(MAX(case_id), 40) AS max_id FROM funeral_cases`,
        [],
        client
      );
      const nextNum = Math.max(41, Number(seqRows[0].max_id) + 41);
      const caseNumber = `EC-SVC-2026-${String(nextNum).padStart(4, "0")}`;

      const verified = Boolean(input.pd856Verified && input.deathCertRef?.trim());
      const initialStage: CaseStage = verified ? "EMBALMING" : "INTAKE";

      const ins = await executeStatement(
        `INSERT INTO funeral_cases
         (case_number, customer_id, package_id, deceased_full_name, date_of_birth, date_of_death, death_cert_ref, pd856_verified, pd856_verified_at, current_stage, total_contract_amount, notes, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, ${verified ? "NOW()" : "NULL"}, $9, $10, $11, $12)
         RETURNING case_id`,
        [
          caseNumber,
          input.customerId,
          input.packageId,
          input.deceasedFullName.trim(),
          input.dateOfBirth || null,
          input.dateOfDeath || null,
          input.deathCertRef?.trim() || null,
          verified,
          initialStage,
          basePrice,
          input.notes?.trim() || null,
          input.createdBy ?? null,
        ],
        client
      );
      const insertedCaseId = Number(ins.rows[0].case_id);

      const activeStep = verified ? 2 : 1;
      for (const st of STAGE_ORDER) {
        const status =
          st.step < activeStep
            ? "DONE"
            : st.step === activeStep
              ? "ACTIVE"
              : "UPCOMING";
        await executeStatement(
          `INSERT INTO funeral_case_milestones
           (case_id, step_order, stage_code, stage_title, status, completed_at, updated_by)
           VALUES ($1, $2, $3, $4, $5, ${status === "DONE" ? "NOW()" : "NULL"}, $6)`,
          [
            insertedCaseId,
            st.step,
            st.code,
            st.title,
            status,
            input.createdBy ?? null,
          ],
          client
        );
      }

      return insertedCaseId;
    });

    const created = await this.findCaseById(newCaseId);
    if (!created) throw new Error("Failed to load newly created funeral case");
    return created;
  }

  async verifyPd856Permit(
    caseId: number,
    deathCertRef: string,
    updatedBy?: number | null
  ): Promise<FuneralCaseRecord | null> {
    await withPgTransaction(async (client) => {
      const rows = await queryRows(
        `SELECT current_stage FROM funeral_cases WHERE case_id = $1 FOR UPDATE`,
        [caseId],
        client
      );
      if (!rows.length) return;
      const curStage = rows[0].current_stage as CaseStage;
      const nextStage: CaseStage =
        curStage === "INTAKE" ? "EMBALMING" : curStage;

      await executeStatement(
        `UPDATE funeral_cases
         SET death_cert_ref = $1,
             pd856_verified = TRUE,
             pd856_verified_at = NOW(),
             current_stage = $2
         WHERE case_id = $3`,
        [deathCertRef.trim(), nextStage, caseId],
        client
      );

      if (curStage === "INTAKE") {
        await executeStatement(
          `UPDATE funeral_case_milestones
           SET status = 'DONE', completed_at = NOW(), updated_by = $1
           WHERE case_id = $2 AND step_order = 1`,
          [updatedBy ?? null, caseId],
          client
        );
        await executeStatement(
          `UPDATE funeral_case_milestones
           SET status = 'ACTIVE', updated_by = $1
           WHERE case_id = $2 AND step_order = 2`,
          [updatedBy ?? null, caseId],
          client
        );
      }
    });
    return this.findCaseById(caseId);
  }

  async assignChapelAndCrew(
    caseId: number,
    input: {
      chapelId?: number | null;
      directorStaffId?: number | null;
      embalmerStaffId?: number | null;
      driverStaffId?: number | null;
      viewingStart?: string | null;
      viewingEnd?: string | null;
      intermentDatetime?: string | null;
      updatedBy?: number | null;
    }
  ): Promise<FuneralCaseRecord | null> {
    await withPgTransaction(async (client) => {
      const existing = await queryRows(
        `SELECT chapel_id FROM funeral_cases WHERE case_id = $1 FOR UPDATE`,
        [caseId],
        client
      );
      if (!existing.length) return;
      const prevChapelId = existing[0].chapel_id
        ? Number(existing[0].chapel_id)
        : null;

      await executeStatement(
        `UPDATE funeral_cases
         SET chapel_id = COALESCE($1, chapel_id),
             director_staff_id = COALESCE($2, director_staff_id),
             embalmer_staff_id = COALESCE($3, embalmer_staff_id),
             driver_staff_id = COALESCE($4, driver_staff_id),
             viewing_start = COALESCE($5::timestamptz, viewing_start),
             viewing_end = COALESCE($6::timestamptz, viewing_end),
             interment_datetime = COALESCE($7::timestamptz, interment_datetime)
         WHERE case_id = $8`,
        [
          input.chapelId ?? null,
          input.directorStaffId ?? null,
          input.embalmerStaffId ?? null,
          input.driverStaffId ?? null,
          input.viewingStart || null,
          input.viewingEnd || null,
          input.intermentDatetime || null,
          caseId,
        ],
        client
      );

      if (input.chapelId) {
        if (prevChapelId && prevChapelId !== input.chapelId) {
          await executeStatement(
            `UPDATE chapel_facilities SET status = 'AVAILABLE' WHERE chapel_id = $1`,
            [prevChapelId],
            client
          );
        }
        await executeStatement(
          `UPDATE chapel_facilities SET status = 'RESERVED' WHERE chapel_id = $1`,
          [input.chapelId],
          client
        );
      }

      const assignedIds = [
        input.directorStaffId,
        input.embalmerStaffId,
        input.driverStaffId,
      ].filter((v): v is number => Boolean(v));
      for (const sid of assignedIds) {
        await executeStatement(
          `UPDATE staff_members SET availability_status = 'ASSIGNED' WHERE staff_id = $1`,
          [sid],
          client
        );
      }
    });
    return this.findCaseById(caseId);
  }

  async updateCaseStage(
    caseId: number,
    nextStage: CaseStage,
    updatedBy?: number | null
  ): Promise<FuneralCaseRecord | null> {
    const targetDef = STAGE_ORDER.find((s) => s.code === nextStage);
    if (!targetDef) return null;

    await withPgTransaction(async (client) => {
      const caseRows = await queryRows(
        `SELECT chapel_id FROM funeral_cases WHERE case_id = $1 FOR UPDATE`,
        [caseId],
        client
      );
      if (!caseRows.length) return;
      const chapelId = caseRows[0].chapel_id
        ? Number(caseRows[0].chapel_id)
        : null;

      await executeStatement(
        `UPDATE funeral_cases SET current_stage = $1 WHERE case_id = $2`,
        [nextStage, caseId],
        client
      );

      for (const st of STAGE_ORDER) {
        if (nextStage === "COMPLETED" || st.step < targetDef.step) {
          await executeStatement(
            `UPDATE funeral_case_milestones
             SET status = 'DONE', completed_at = COALESCE(completed_at, NOW()), updated_by = $1
             WHERE case_id = $2 AND step_order = $3`,
            [updatedBy ?? null, caseId, st.step],
            client
          );
        } else if (st.step === targetDef.step) {
          await executeStatement(
            `UPDATE funeral_case_milestones
             SET status = 'ACTIVE', completed_at = NULL, updated_by = $1
             WHERE case_id = $2 AND step_order = $3`,
            [updatedBy ?? null, caseId, st.step],
            client
          );
        } else {
          await executeStatement(
            `UPDATE funeral_case_milestones
             SET status = 'UPCOMING', completed_at = NULL
             WHERE case_id = $1 AND step_order = $2`,
            [caseId, st.step],
            client
          );
        }
      }

      if (chapelId) {
        if (nextStage === "CHAPEL_VIEWING") {
          await executeStatement(
            `UPDATE chapel_facilities SET status = 'OCCUPIED' WHERE chapel_id = $1`,
            [chapelId],
            client
          );
        } else if (nextStage === "COMPLETED") {
          await executeStatement(
            `UPDATE chapel_facilities SET status = 'AVAILABLE' WHERE chapel_id = $1`,
            [chapelId],
            client
          );
        }
      }
    });

    return this.findCaseById(caseId);
  }
}
