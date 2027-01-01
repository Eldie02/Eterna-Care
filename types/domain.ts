export type ActorCode = "ACT-01" | "ACT-02" | "ACT-03" | "ACT-04" | "ACT-05";

export type DatabaseProviderName = "mysql" | "supabase" | "firebase";

export interface RoleRecord {
  roleId: number;
  actorCode: ActorCode;
  roleName: string;
  description: string;
  permissions: string[];
}

export interface UserRecord {
  userId: number;
  roleId: number;
  actorCode: ActorCode;
  roleName: string;
  permissions: string[];
  fullName: string;
  email: string;
  firebaseUid?: string | null;
  mobileNo: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AuthenticatedSession {
  sessionId: string;
  user: UserRecord;
  customerId: number | null;
  expiresAt: string;
}

export interface CustomerRecord {
  customerId: number;
  userId: number | null;
  fullName: string;
  email: string;
  mobileNo: string;
  addressBarangay: string;
  cityMunicipality: string;
  dpaConsentAt: string;
  activeCasesCount?: number;
  activeContractsCount?: number;
  createdAt: string;
}

export type InquiryStatus = "NEW" | "CONTACTED" | "CONVERTED" | "CLOSED";
export type InquiryType = "IMMEDIATE_AT_NEED" | "PACKAGE_QUOTE" | "PRE_NEED_INQUIRY" | "GENERAL";

export interface CustomerInquiryRecord {
  inquiryId: number;
  customerId: number | null;
  contactName: string;
  contactPhone: string;
  contactEmail: string | null;
  inquiryType: InquiryType;
  preferredPackageId: number | null;
  preferredPackageName: string | null;
  preferredChapelName: string | null;
  estimatedAmount: number | null;
  notes: string | null;
  status: InquiryStatus;
  convertedCaseId: number | null;
  convertedCaseNumber: string | null;
  createdAt: string;
}

export interface FuneralPackageRecord {
  packageId: number;
  packageCode: string;
  packageName: string;
  serviceTier: "STANDARD" | "HERITAGE" | "EXECUTIVE";
  basePrice: number;
  highlights: string[];
  inclusions: string[];
  imagePath: string;
  badgeLabel: string | null;
  isActive: boolean;
}

export type ChapelStatus = "AVAILABLE" | "RESERVED" | "OCCUPIED" | "MAINTENANCE";

export interface ChapelFacilityRecord {
  chapelId: number;
  chapelCode: string;
  chapelName: string;
  capacity: number;
  dailyRate: number;
  status: ChapelStatus;
  description: string | null;
  activeCaseNumber?: string | null;
  activeDeceasedName?: string | null;
  activeFamilyName?: string | null;
  viewingStart?: string | null;
  viewingEnd?: string | null;
}

export type StaffSpecialty =
  | "FUNERAL_DIRECTOR"
  | "LICENSED_EMBALMER"
  | "CEREMONIAL_DRIVER"
  | "INTAKE_CSR"
  | "CASHIER"
  | "INVENTORY_CLERK";

export type StaffAvailability = "AVAILABLE" | "ON_DUTY" | "ASSIGNED" | "OFF_DUTY";

export interface StaffMemberRecord {
  staffId: number;
  userId: number | null;
  staffCode: string;
  fullName: string;
  specialtyRole: StaffSpecialty;
  licenseNo: string;
  mobileNo: string | null;
  availabilityStatus: StaffAvailability;
  activeAssignmentLabel?: string | null;
}

export type CaseStage =
  | "INTAKE"
  | "EMBALMING"
  | "CHAPEL_VIEWING"
  | "INTERMENT"
  | "COMPLETED";

export interface CaseMilestoneRecord {
  milestoneId: number;
  caseId: number;
  stepOrder: number;
  stageCode: CaseStage;
  stageTitle: string;
  status: "DONE" | "ACTIVE" | "UPCOMING";
  completedAt: string | null;
}

export interface FuneralCaseRecord {
  caseId: number;
  caseNumber: string;
  customerId: number;
  customerName: string;
  customerMobile: string;
  customerEmail: string;
  packageId: number;
  packageName: string;
  chapelId: number | null;
  chapelName: string | null;
  directorStaffId: number | null;
  directorName: string | null;
  embalmerStaffId: number | null;
  embalmerName: string | null;
  embalmerLicense: string | null;
  driverStaffId: number | null;
  driverName: string | null;
  deceasedFullName: string;
  dateOfBirth: string | null;
  dateOfDeath: string | null;
  deathCertRef: string | null;
  pd856Verified: boolean;
  pd856VerifiedAt: string | null;
  currentStage: CaseStage;
  viewingStart: string | null;
  viewingEnd: string | null;
  intermentDatetime: string | null;
  totalContractAmount: number;
  notes: string | null;
  createdAt: string;
  milestones?: CaseMilestoneRecord[];
}

export interface PreNeedContractRecord {
  contractId: number;
  contractNumber: string;
  customerId: number;
  customerName: string;
  customerEmail: string;
  packageId: number;
  packageName: string;
  authorizedIssuer: string;
  planTitle: string;
  termMonths: number;
  contractPrice: number;
  downpaymentAmount: number;
  totalPaid: number;
  remainingBalance: number;
  enrollmentDate: string;
  maturityDate: string;
  remindersEnabled: boolean;
  agreementDocumentId: number | null;
  agreementFilename: string | null;
  status: "ACTIVE" | "COMPLETED" | "CANCELLED";
  paidInstallmentsCount?: number;
  createdAt: string;
}

export type InstallmentStatus = "PAID" | "DUE_SOON" | "OVERDUE" | "UPCOMING";

export interface PreNeedInstallmentRecord {
  installmentId: number;
  contractId: number;
  contractNumber?: string;
  installmentNo: number;
  label: string;
  dueDate: string;
  amountDue: number;
  amountPaid: number;
  status: InstallmentStatus;
  paidAt: string | null;
  paymentChannel?: string | null;
  receiptNumber?: string | null;
  receiptId?: number | null;
}

export type PaymentChannel = "CASH" | "CHECK" | "QR_PH" | "GCASH" | "MAYA" | "CARD";

export interface PaymentRecord {
  paymentId: number;
  idempotencyKey: string;
  customerId: number;
  customerName?: string;
  caseId: number | null;
  caseNumber?: string | null;
  contractId: number | null;
  contractNumber?: string | null;
  installmentId: number | null;
  installmentNo?: number | null;
  payerName: string;
  particulars: string;
  paymentChannel: PaymentChannel;
  amount: number;
  externalRef: string | null;
  hmacVerified: boolean;
  xeroSyncStatus: "PENDING" | "SYNCED";
  xeroJournalId: string | null;
  verificationStatus: "VERIFIED" | "PENDING_REVIEW" | "VOIDED";
  receiptNumber: string | null;
  receiptId: number | null;
  balanceAfter: number | null;
  paidAt: string;
}

export interface OfficialReceiptRecord {
  receiptId: number;
  receiptNumber: string;
  paymentId: number;
  customerId: number;
  issuedTo: string;
  particulars: string;
  referenceCode: string;
  amount: number;
  paymentChannel: PaymentChannel;
  externalRef: string | null;
  balanceAfter: number | null;
  cashierName: string;
  issuedAt: string;
}

export type ProductCategory = "Caskets" | "Urns" | "Gravestones & Plaques";
export type ProductMaterial = "Hardwood" | "Metal" | "Marble" | "Granite";

export interface MemorialProductRecord {
  productId: number;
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
  isActive: boolean;
  qtyOnHand: number;
  qtyReserved: number;
  qtyAvailable: number;
  reorderThreshold: number;
  warehouseBin: string;
}

export interface ProductReservationRecord {
  reservationId: number;
  reservationCode: string;
  productId: number;
  sku: string;
  productName: string;
  imagePath: string;
  customerId: number;
  customerName: string;
  caseId: number | null;
  caseNumber: string | null;
  contractId: number | null;
  contractNumber: string | null;
  quantity: number;
  reservedPrice: number;
  inscriptionNotes: string | null;
  status: "ACTIVE_HOLD" | "CONFIRMED" | "RELEASED" | "FULFILLED";
  createdAt: string;
}

export type StockReasonCode =
  | "Transit Damage"
  | "Spoilage"
  | "Recount"
  | "Inventory Correction"
  | "Lost or Missing Item"
  | "Supplier Delivery"
  | "Customer Reservation"
  | "Other";

export interface StockAdjustmentRecord {
  adjustmentId: number;
  productId: number;
  sku: string;
  productName: string;
  previousQty: number;
  adjustmentQty: number;
  newQty: number;
  movementType:
    | "STOCK_IN"
    | "STOCK_OUT"
    | "MANUAL_ADJUSTMENT"
    | "RESERVATION_HOLD"
    | "DELIVERY_RECEIPT";
  reasonCode: StockReasonCode;
  notes: string | null;
  adjustedByName: string;
  createdAt: string;
}

export type SupplierIntegrationMode =
  | "Supplier Web Portal"
  | "Structured CSV Import"
  | "Secure Email PO";

export interface SupplierRecord {
  supplierId: number;
  supplierCode: string;
  supplierName: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  integrationMode: SupplierIntegrationMode;
  isActive: boolean;
}

export interface PurchaseOrderItemRecord {
  poItemId: number;
  poId: number;
  productId: number | null;
  sku: string;
  itemDescription: string;
  orderedQty: number;
  receivedQty: number;
  unitCost: number;
  lineTotal: number;
}

export interface PurchaseOrderRecord {
  poId: number;
  poNumber: string;
  supplierId: number;
  supplierName: string;
  integrationMode: SupplierIntegrationMode;
  orderDate: string;
  expectedDelivery: string;
  totalCost: number;
  approvalStatus: "PENDING_APPROVAL" | "APPROVED" | "ON_HOLD" | "REJECTED";
  deliveryStatus: "AWAITING_APPROVAL" | "SENT" | "PARTIAL" | "DELIVERED";
  notes: string | null;
  items: PurchaseOrderItemRecord[];
  createdAt: string;
}

export interface SupplierDeliveryRecord {
  deliveryId: number;
  poId: number;
  poNumber: string;
  poItemId: number;
  sku: string;
  itemDescription: string;
  receivedQty: number;
  deliveryReference: string;
  receivedByName: string;
  notes: string | null;
  deliveredAt: string;
}

export interface DocumentRecord {
  documentId: number;
  ownerType: "PRE_NEED_CONTRACT" | "FUNERAL_CASE" | "CUSTOMER";
  ownerId: number;
  originalFilename: string;
  storedFilename: string;
  mimeType: string;
  sizeBytes: number;
  storageProvider: "local" | "supabase" | "firebase";
  createdAt: string;
}

export type NotificationChannel = "SMS" | "EMAIL" | "IN_APP";
export type NotificationTemplateType =
  | "BOOKING_CONFIRMATION"
  | "DIGITAL_RECEIPT"
  | "T5_REMINDER"
  | "ORDER_UPDATE"
  | "PERMIT_CLEARED"
  | "SYSTEM_ALERT";

export type NotificationDeliveryStatus =
  | "QUEUED"
  | "SENT_SIMULATED"
  | "RETRYING"
  | "FAILED";

export interface NotificationAttemptRecord {
  attemptId: number;
  notificationId: number;
  attemptNumber: number;
  simulatedProvider: string;
  httpStatus: number;
  responseSummary: string;
  backoffSeconds: number;
  attemptedAt: string;
}

export interface NotificationRecord {
  notificationId: number;
  customerId: number | null;
  customerName: string | null;
  recipientAddress: string;
  channel: NotificationChannel;
  templateType: NotificationTemplateType;
  subject: string;
  messageBody: string;
  relatedEntityType: string | null;
  relatedEntityRef: string | null;
  deliveryStatus: NotificationDeliveryStatus;
  attemptCount: number;
  maxAttempts: number;
  nextRetryAt: string | null;
  lastHttpCode: number | null;
  isRead: boolean;
  sentAt: string | null;
  createdAt: string;
  attempts?: NotificationAttemptRecord[];
}

export interface WebhookEventRecord {
  webhookId: number;
  provider: string;
  eventType: string;
  externalEventId: string;
  signatureHeader: string;
  hmacValid: boolean;
  httpStatusReturned: number;
  payloadJson: string;
  ipAddress: string;
  receivedAt: string;
}

export interface AuditLogRecord {
  logId: number;
  userId: number | null;
  actorName: string;
  actorCode: string;
  actionCode: string;
  entityTable: string;
  entityRef: string;
  detailsJson: string | null;
  ipAddress: string;
  createdAt: string;
}
