import type {
  ActorCode,
  AuditLogRecord,
  CaseStage,
  ChapelFacilityRecord,
  ChapelStatus,
  CustomerInquiryRecord,
  CustomerRecord,
  DocumentRecord,
  FuneralCaseRecord,
  FuneralPackageRecord,
  InquiryStatus,
  InquiryType,
  MemorialProductRecord,
  NotificationChannel,
  NotificationDeliveryStatus,
  NotificationRecord,
  NotificationTemplateType,
  OfficialReceiptRecord,
  PaymentChannel,
  PaymentRecord,
  PreNeedContractRecord,
  PreNeedInstallmentRecord,
  ProductCategory,
  ProductMaterial,
  ProductReservationRecord,
  PurchaseOrderRecord,
  RoleRecord,
  StaffAvailability,
  StaffMemberRecord,
  StaffSpecialty,
  StockAdjustmentRecord,
  StockReasonCode,
  SupplierDeliveryRecord,
  SupplierIntegrationMode,
  SupplierRecord,
  UserRecord,
  WebhookEventRecord,
} from "@/types/domain";

// ============================================================================
// 1. UserRepository (Users, Sessions, Roles & Permissions)
// ============================================================================
export interface UserWithCredentials extends UserRecord {
  passwordHash: string;
  failedLoginCount: number;
  lockedUntil: string | null;
}

export interface UserRepository {
  listRoles(): Promise<RoleRecord[]>;
  updateRolePermissions(roleId: number, permissions: string[]): Promise<RoleRecord | null>;
  listUsers(): Promise<UserRecord[]>;
  findByEmailWithCredentials(email: string): Promise<UserWithCredentials | null>;
  findByFirebaseUid(firebaseUid: string): Promise<UserWithCredentials | null>;
  linkFirebaseUid(userId: number, firebaseUid: string): Promise<UserRecord | null>;
  findById(userId: number): Promise<UserRecord | null>;
  createUser(input: {
    actorCode: ActorCode;
    fullName: string;
    email: string;
    mobileNo?: string | null;
    passwordHash: string;
    firebaseUid?: string | null;
  }): Promise<UserRecord>;
  setUserActiveStatus(userId: number, isActive: boolean): Promise<UserRecord | null>;
  updateUserRole(userId: number, actorCode: ActorCode): Promise<UserRecord | null>;
  recordLoginFailure(userId: number, lockMinutesIfThreshold: number): Promise<void>;
  recordLoginSuccess(userId: number): Promise<void>;
  createSession(input: {
    sessionId: string;
    userId: number;
    ipAddress: string;
    userAgent: string;
    expiresAt: Date;
  }): Promise<void>;
  findActiveSession(sessionId: string): Promise<{
    sessionId: string;
    user: UserRecord;
    customerId: number | null;
    expiresAt: string;
  } | null>;
  revokeSession(sessionId: string): Promise<void>;
  revokeAllUserSessions(userId: number): Promise<void>;
}

// ============================================================================
// 2. CustomerRepository (Customers & Inquiries — Module A)
// ============================================================================
export interface CustomerRepository {
  listCustomers(search?: string): Promise<CustomerRecord[]>;
  findById(customerId: number): Promise<CustomerRecord | null>;
  findByUserId(userId: number): Promise<CustomerRecord | null>;
  findByEmail(email: string): Promise<CustomerRecord | null>;
  createCustomer(input: {
    userId?: number | null;
    fullName: string;
    email: string;
    mobileNo: string;
    addressBarangay: string;
    cityMunicipality?: string;
    createdBy?: number | null;
  }): Promise<CustomerRecord>;
  updateCustomer(
    customerId: number,
    input: {
      fullName: string;
      email: string;
      mobileNo: string;
      addressBarangay: string;
      cityMunicipality: string;
    }
  ): Promise<CustomerRecord | null>;
  listInquiries(status?: InquiryStatus): Promise<CustomerInquiryRecord[]>;
  findInquiryById(inquiryId: number): Promise<CustomerInquiryRecord | null>;
  createInquiry(input: {
    customerId?: number | null;
    contactName: string;
    contactPhone: string;
    contactEmail?: string | null;
    inquiryType: InquiryType;
    preferredPackageId?: number | null;
    preferredChapelName?: string | null;
    estimatedAmount?: number | null;
    notes?: string | null;
  }): Promise<CustomerInquiryRecord>;
  updateInquiryStatus(
    inquiryId: number,
    status: InquiryStatus,
    convertedCaseId?: number | null
  ): Promise<CustomerInquiryRecord | null>;
}

// ============================================================================
// 3. ChapelRepository
// ============================================================================
export interface ChapelRepository {
  listChapels(): Promise<ChapelFacilityRecord[]>;
  findById(chapelId: number): Promise<ChapelFacilityRecord | null>;
  updateChapelStatus(chapelId: number, status: ChapelStatus): Promise<void>;
  hasOverlappingBooking(input: {
    chapelId: number;
    viewingStart: string;
    viewingEnd: string;
    excludeCaseId?: number;
  }): Promise<{ conflict: boolean; conflictingCaseNumber?: string; conflictingFamily?: string }>;
}

// ============================================================================
// 4. StaffRepository
// ============================================================================
export interface StaffRepository {
  listStaff(specialty?: StaffSpecialty): Promise<StaffMemberRecord[]>;
  findById(staffId: number): Promise<StaffMemberRecord | null>;
  updateAvailability(staffId: number, status: StaffAvailability): Promise<StaffMemberRecord | null>;
}

// ============================================================================
// 5. FuneralCaseRepository (Cases, Packages & 5-Stage Milestones — Module B)
// ============================================================================
export interface FuneralCaseRepository {
  listPackages(): Promise<FuneralPackageRecord[]>;
  findPackageById(packageId: number): Promise<FuneralPackageRecord | null>;
  listCases(filters?: {
    customerId?: number;
    stage?: CaseStage;
    permitOnlyHold?: boolean;
  }): Promise<FuneralCaseRecord[]>;
  findCaseById(caseId: number): Promise<FuneralCaseRecord | null>;
  findCaseByNumber(caseNumber: string): Promise<FuneralCaseRecord | null>;
  createCase(input: {
    customerId: number;
    packageId: number;
    deceasedFullName: string;
    dateOfBirth?: string | null;
    dateOfDeath?: string | null;
    deathCertRef?: string | null;
    pd856Verified?: boolean;
    notes?: string | null;
    createdBy?: number | null;
  }): Promise<FuneralCaseRecord>;
  verifyPd856Permit(
    caseId: number,
    deathCertRef: string,
    updatedBy?: number | null
  ): Promise<FuneralCaseRecord | null>;
  assignChapelAndCrew(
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
  ): Promise<FuneralCaseRecord | null>;
  updateCaseStage(
    caseId: number,
    nextStage: CaseStage,
    updatedBy?: number | null
  ): Promise<FuneralCaseRecord | null>;
}

// ============================================================================
// 6. PreNeedRepository (Contracts & 36-Month Installments — Module C / UC-04)
// ============================================================================
export interface PreNeedRepository {
  listContracts(customerId?: number): Promise<PreNeedContractRecord[]>;
  findContractById(contractId: number): Promise<PreNeedContractRecord | null>;
  findContractByNumber(contractNumber: string): Promise<PreNeedContractRecord | null>;
  listInstallments(contractId: number): Promise<PreNeedInstallmentRecord[]>;
  findInstallmentById(installmentId: number): Promise<PreNeedInstallmentRecord | null>;
  findInstallmentByNumber(
    contractId: number,
    installmentNo: number
  ): Promise<PreNeedInstallmentRecord | null>;
  listUpcomingRemindersDueWithinDays(daysAhead: number): Promise<
    Array<{
      installment: PreNeedInstallmentRecord;
      contract: PreNeedContractRecord;
      customerMobile: string;
      customerEmail: string;
    }>
  >;
  enrollContractWithSchedule(input: {
    contractNumber: string;
    customerId: number;
    packageId: number;
    authorizedIssuer: string;
    planTitle: string;
    termMonths: number;
    contractPrice: number;
    downpaymentAmount: number;
    enrollmentDate: string;
    maturityDate: string;
    agreementDocumentId?: number | null;
    createdBy?: number | null;
    scheduleRows: Array<{
      installmentNo: number;
      label: string;
      dueDate: string;
      amountDue: number;
    }>;
  }): Promise<PreNeedContractRecord>;
  setRemindersEnabled(contractId: number, enabled: boolean): Promise<void>;
  attachAgreementDocument(contractId: number, documentId: number): Promise<void>;
}

// ============================================================================
// 7. PaymentRepository (Payments & Official Receipts — Module E / UC-05)
// ============================================================================
export interface PaymentRepository {
  listPayments(filters?: {
    customerId?: number;
    channel?: PaymentChannel;
    startDate?: string;
    endDate?: string;
  }): Promise<PaymentRecord[]>;
  findReceiptById(receiptId: number): Promise<OfficialReceiptRecord | null>;
  findReceiptByNumber(receiptNumber: string): Promise<OfficialReceiptRecord | null>;
  recordInstallmentPaymentTransactional(input: {
    idempotencyKey: string;
    contractId: number;
    installmentId: number;
    customerId: number;
    payerName: string;
    paymentChannel: PaymentChannel;
    externalRef?: string | null;
    hmacVerified: boolean;
    cashierName: string;
    recordedBy?: number | null;
  }): Promise<{ payment: PaymentRecord; receipt: OfficialReceiptRecord }>;
  recordDirectPaymentTransactional(input: {
    idempotencyKey: string;
    customerId: number;
    caseId?: number | null;
    contractId?: number | null;
    payerName: string;
    particulars: string;
    paymentChannel: PaymentChannel;
    amount: number;
    externalRef?: string | null;
    hmacVerified: boolean;
    cashierName: string;
    recordedBy?: number | null;
  }): Promise<{ payment: PaymentRecord; receipt: OfficialReceiptRecord }>;
  syncPendingPaymentsToXero(): Promise<{ syncedCount: number }>;
  verifyPaymentStatus(
    paymentId: number,
    status: "VERIFIED" | "VOIDED"
  ): Promise<PaymentRecord | null>;
}

// ============================================================================
// 8. MemorialProductRepository (Products & Transactional Reservations — Module D / TC-08)
// ============================================================================
export interface MemorialProductRepository {
  listProducts(filters?: {
    search?: string;
    category?: ProductCategory;
    material?: ProductMaterial;
    inStockOnly?: boolean;
  }): Promise<MemorialProductRecord[]>;
  findProductById(productId: number): Promise<MemorialProductRecord | null>;
  findProductBySku(sku: string): Promise<MemorialProductRecord | null>;
  createProduct(input: {
    sku: string;
    productName: string;
    category: ProductCategory;
    material: ProductMaterial;
    materialDetail: string;
    dimensions: string;
    unitPrice: number;
    engravingAvailable: boolean;
    imagePath: string;
    description: string;
    initialQty: number;
    reorderThreshold: number;
    warehouseBin: string;
  }): Promise<MemorialProductRecord>;
  listReservations(customerId?: number): Promise<ProductReservationRecord[]>;
  reserveProductTransactional(input: {
    productId: number;
    customerId: number;
    caseId?: number | null;
    contractId?: number | null;
    quantity: number;
    inscriptionNotes?: string | null;
    actorName: string;
    actorUserId?: number | null;
  }): Promise<
    | { ok: true; reservation: ProductReservationRecord }
    | {
        ok: false;
        reason: "OUT_OF_STOCK_CONFLICT";
        alternatives: MemorialProductRecord[];
      }
  >;
}

// ============================================================================
// 9. InventoryRepository (Reason-Coded Adjustments & Movement History — Module F / TC-09)
// ============================================================================
export interface InventoryRepository {
  listAdjustments(productId?: number): Promise<StockAdjustmentRecord[]>;
  adjustStockTransactional(input: {
    productId: number;
    adjustmentQty: number;
    movementType: "STOCK_IN" | "STOCK_OUT" | "MANUAL_ADJUSTMENT";
    reasonCode: StockReasonCode;
    notes?: string | null;
    adjustedBy?: number | null;
    adjustedByName: string;
  }): Promise<{
    product: MemorialProductRecord;
    adjustment: StockAdjustmentRecord;
  }>;
}

// ============================================================================
// 10. SupplierRepository (Module G)
// ============================================================================
export interface SupplierRepository {
  listSuppliers(): Promise<SupplierRecord[]>;
  findById(supplierId: number): Promise<SupplierRecord | null>;
  createSupplier(input: {
    supplierCode: string;
    supplierName: string;
    contactPerson: string;
    email: string;
    phone: string;
    address: string;
    integrationMode: SupplierIntegrationMode;
  }): Promise<SupplierRecord>;
}

// ============================================================================
// 11. PurchaseOrderRepository (POs & Partial Deliveries — Module G / TC-10)
// ============================================================================
export interface PurchaseOrderRepository {
  listPurchaseOrders(): Promise<PurchaseOrderRecord[]>;
  findById(poId: number): Promise<PurchaseOrderRecord | null>;
  createPurchaseOrder(input: {
    supplierId: number;
    expectedDelivery: string;
    notes?: string | null;
    createdBy?: number | null;
    items: Array<{
      productId?: number | null;
      sku: string;
      itemDescription: string;
      orderedQty: number;
      unitCost: number;
    }>;
  }): Promise<PurchaseOrderRecord>;
  updateApprovalStatus(
    poId: number,
    status: "APPROVED" | "ON_HOLD" | "REJECTED",
    approvedBy?: number | null
  ): Promise<PurchaseOrderRecord | null>;
  listDeliveries(poId?: number): Promise<SupplierDeliveryRecord[]>;
  recordDeliveryTransactional(input: {
    poId: number;
    poItemId: number;
    receivedQty: number;
    deliveryReference: string;
    notes?: string | null;
    receivedBy?: number | null;
    receivedByName: string;
  }): Promise<{
    purchaseOrder: PurchaseOrderRecord;
    delivery: SupplierDeliveryRecord;
  }>;
}

// ============================================================================
// 12. NotificationRepository (Outbox & Persistent HTTP 503 Retry Queue — Module H / TC-10)
// ============================================================================
export interface NotificationRepository {
  listNotifications(filters?: {
    customerId?: number;
    status?: NotificationDeliveryStatus;
  }): Promise<NotificationRecord[]>;
  findById(notificationId: number): Promise<NotificationRecord | null>;
  enqueueAndDispatchSimulated(input: {
    customerId?: number | null;
    recipientAddress: string;
    channel: NotificationChannel;
    templateType: NotificationTemplateType;
    subject: string;
    messageBody: string;
    relatedEntityType?: string | null;
    relatedEntityRef?: string | null;
    dedupeKey?: string | null;
    simulateHttp503?: boolean;
  }): Promise<{ notification: NotificationRecord; createdNew: boolean }>;
  retryNotification(
    notificationId: number,
    options?: { simulateHttp503Again?: boolean }
  ): Promise<NotificationRecord | null>;
  markAsRead(notificationId: number, customerId?: number): Promise<void>;
  createDocumentRecord(input: {
    ownerType: "PRE_NEED_CONTRACT" | "FUNERAL_CASE" | "CUSTOMER";
    ownerId: number;
    originalFilename: string;
    storedFilename: string;
    mimeType: string;
    sizeBytes: number;
    storageProvider: "local" | "supabase" | "firebase";
    uploadedBy?: number | null;
  }): Promise<DocumentRecord>;
  findDocumentById(documentId: number): Promise<DocumentRecord | null>;
  listDocuments(
    ownerType?: "PRE_NEED_CONTRACT" | "FUNERAL_CASE" | "CUSTOMER",
    ownerId?: number
  ): Promise<DocumentRecord[]>;
}

// ============================================================================
// 13. AuditLogRepository (Audit Trail & Webhook Events — Module I / TC-07)
// ============================================================================
export interface AuditLogRepository {
  listAuditLogs(filters?: {
    search?: string;
    actorCode?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
  }): Promise<AuditLogRecord[]>;
  appendAuditLog(input: {
    userId?: number | null;
    actorName: string;
    actorCode: string;
    actionCode: string;
    entityTable: string;
    entityRef: string;
    details?: Record<string, unknown> | null;
    ipAddress?: string;
  }): Promise<AuditLogRecord>;
  listWebhookEvents(limit?: number): Promise<WebhookEventRecord[]>;
  recordWebhookEvent(input: {
    provider: string;
    eventType: string;
    externalEventId: string;
    signatureHeader: string;
    hmacValid: boolean;
    httpStatusReturned: number;
    payloadJson: string;
    ipAddress: string;
  }): Promise<WebhookEventRecord>;
}
