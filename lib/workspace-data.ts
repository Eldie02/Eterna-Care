export type ActorCode = "ACT-02" | "ACT-03" | "ACT-04" | "ACT-05";

export interface FuneralCase {
  id: string;
  deceasedName: string;
  familyRep: string;
  contactNo: string;
  packageName: string;
  packageAmount: number;
  chapel: string;
  director: string;
  embalmer: string;
  pd856Verified: boolean;
  stage: "Intake" | "Embalming" | "Chapel Viewing" | "Interment Scheduled";
  viewingWindow: string;
  casketSku: string;
}

export interface ChapelFacility {
  id: string;
  name: string;
  capacity: number;
  dailyRate: number;
  status: "Occupied" | "Reserved" | "Available";
  assignedCaseId?: string;
  assignedFamily?: string;
  scheduleSlot: string;
}

export interface PersonnelMember {
  id: string;
  name: string;
  role: "Funeral Director" | "Licensed Embalmer" | "Ceremonial Driver" | "Intake CSR";
  licenseNo: string;
  status: "On Duty" | "Assigned" | "Available";
  currentAssignment: string;
}

export interface PaymentTransaction {
  id: string;
  receiptNo: string;
  caseOrContract: string;
  payerName: string;
  description: string;
  channel: "Cash" | "Check" | "QR Ph" | "GCash" | "Maya" | "Card";
  amount: number;
  timestamp: string;
  hmacVerified: boolean;
  xeroStatus: "Synced" | "Pending Sync";
  xeroJournalId?: string;
}

export interface MonthlyRevenuePoint {
  month: string;
  atNeed: number;
  preNeed: number;
  memorials: number;
  target: number;
}

export interface SupplierPurchaseOrder {
  poNumber: string;
  supplierName: string;
  integrationMode: "Supplier Web Portal" | "Structured CSV Import" | "Secure Email PO";
  itemSummary: string;
  sku: string;
  qty: number;
  totalCost: number;
  orderDate: string;
  expectedDelivery: string;
  approvalStatus: "Pending Approval" | "Approved" | "On Hold";
  deliveryStatus: "Awaiting PO" | "Dispatched" | "In Transit" | "Delivered";
}

export interface RbacUser {
  id: string;
  name: string;
  email: string;
  actorCode: "ACT-01" | "ACT-02" | "ACT-03" | "ACT-04";
  roleTitle: string;
  permissionsSummary: string;
  lastActive: string;
  active: boolean;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  roleCode: string;
  action: string;
  entity: string;
  ipAddress: string;
}

export interface CloudGateway {
  id: string;
  name: string;
  version: string;
  purpose: string;
  authScheme: string;
  endpoint: string;
  uptimePct: string;
  avgLatencyMs: number;
  dailyEvents: number;
  status: "Operational" | "Degraded";
  sampleResponse: Record<string, string | number | boolean>;
}

export function formatPhp(amount: number): string {
  return `₱${amount.toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export const INITIAL_FUNERAL_CASES: readonly FuneralCase[] = [
  {
    id: "EC-SVC-2026-0041",
    deceasedName: "Roberto Santos",
    familyRep: "Maria Santos",
    contactNo: "+63 917 555 0142",
    packageName: "Heritage Memorial Package",
    packageAmount: 85000,
    chapel: "Chapel A",
    director: "A. Villaruel",
    embalmer: "R. Bautista (DOH-0412)",
    pd856Verified: true,
    stage: "Chapel Viewing",
    viewingWindow: "30 Dec 2026 – 02 Jan 2027",
    casketSku: "CSK-MAH-01",
  },
  {
    id: "EC-SVC-2026-0042",
    deceasedName: "Elena Dizon",
    familyRep: "Carlos Dizon",
    contactNo: "+63 918 402 8810",
    packageName: "Memorial Executive Package",
    packageAmount: 145000,
    chapel: "Chapel B",
    director: "A. Villaruel",
    embalmer: "J. Catacutan (DOH-0589)",
    pd856Verified: true,
    stage: "Interment Scheduled",
    viewingWindow: "29 Dec 2026 – 01 Jan 2027",
    casketSku: "CSK-NAR-03",
  },
  {
    id: "EC-SVC-2026-0043",
    deceasedName: "Marco Villanueva",
    familyRep: "Teresa Villanueva",
    contactNo: "+63 915 721 3309",
    packageName: "Standard Dignity Package",
    packageAmount: 45000,
    chapel: "Unassigned (Permit Hold)",
    director: "L. Morales",
    embalmer: "R. Bautista (DOH-0412)",
    pd856Verified: false,
    stage: "Intake",
    viewingWindow: "Pending P.D. 856 Clearance",
    casketSku: "CSK-MTL-02",
  },
  {
    id: "EC-SVC-2026-0044",
    deceasedName: "Luciana Reyes",
    familyRep: "Daniel Reyes",
    contactNo: "+63 917 889 1945",
    packageName: "Heritage Memorial Package",
    packageAmount: 85000,
    chapel: "Premier Sanctuary",
    director: "L. Morales",
    embalmer: "J. Catacutan (DOH-0589)",
    pd856Verified: true,
    stage: "Embalming",
    viewingWindow: "31 Dec 2026 – 03 Jan 2027",
    casketSku: "CSK-MAH-01",
  },
];

export const INITIAL_CHAPELS: readonly ChapelFacility[] = [
  {
    id: "CHAP-A",
    name: "Chapel A (Menzi East)",
    capacity: 110,
    dailyRate: 6500,
    status: "Occupied",
    assignedCaseId: "EC-SVC-2026-0041",
    assignedFamily: "Santos Family",
    scheduleSlot: "30 Dec, 08:00 – 02 Jan, 14:00",
  },
  {
    id: "CHAP-B",
    name: "Chapel B (Menzi West)",
    capacity: 110,
    dailyRate: 6500,
    status: "Reserved",
    assignedCaseId: "EC-SVC-2026-0042",
    assignedFamily: "Dizon Family",
    scheduleSlot: "29 Dec, 11:30 – 01 Jan, 16:00",
  },
  {
    id: "CHAP-C",
    name: "Chapel C (Garden Wing)",
    capacity: 120,
    dailyRate: 6500,
    status: "Available",
    scheduleSlot: "Open immediately for 3–5 day viewing",
  },
  {
    id: "CHAP-PREM",
    name: "Premier Executive Sanctuary",
    capacity: 180,
    dailyRate: 12000,
    status: "Reserved",
    assignedCaseId: "EC-SVC-2026-0044",
    assignedFamily: "Reyes Family",
    scheduleSlot: "31 Dec, 09:00 – 03 Jan, 15:00",
  },
];

export const INITIAL_PERSONNEL: readonly PersonnelMember[] = [
  {
    id: "STF-01",
    name: "Arturo Villaruel",
    role: "Funeral Director",
    licenseNo: "MCC-FD-104",
    status: "Assigned",
    currentAssignment: "EC-SVC-2026-0041 (Chapel A)",
  },
  {
    id: "STF-02",
    name: "Lorna Morales",
    role: "Funeral Director",
    licenseNo: "MCC-FD-118",
    status: "On Duty",
    currentAssignment: "EC-SVC-2026-0044 (Intake & Sanctuary)",
  },
  {
    id: "STF-03",
    name: "Ramon Bautista",
    role: "Licensed Embalmer",
    licenseNo: "DOH-EMB-0412",
    status: "Assigned",
    currentAssignment: "Preparation Lab 1",
  },
  {
    id: "STF-04",
    name: "Joel Catacutan",
    role: "Licensed Embalmer",
    licenseNo: "DOH-EMB-0589",
    status: "Available",
    currentAssignment: "Standby — Menzi Complex",
  },
  {
    id: "STF-05",
    name: "Ernesto Padillo",
    role: "Ceremonial Driver",
    licenseNo: "LTO-PRO-8821",
    status: "Available",
    currentAssignment: "Hearse Unit #02 (Ready)",
  },
];

export const INITIAL_TRANSACTIONS: readonly PaymentTransaction[] = [
  {
    id: "TX-10482",
    receiptNo: "EC-OR-2026-10482",
    caseOrContract: "IC-PN-2026-8821",
    payerName: "Maria Santos",
    description: "Pre-Need Installment #12 (Heritage 36-Mo)",
    channel: "QR Ph",
    amount: 3500,
    timestamp: "30 Dec 2026 · 01:18 AM",
    hmacVerified: true,
    xeroStatus: "Synced",
    xeroJournalId: "XRO-JRN-9412",
  },
  {
    id: "TX-10481",
    receiptNo: "EC-OR-2026-10481",
    caseOrContract: "EC-SVC-2026-0042",
    payerName: "Carlos Dizon",
    description: "Memorial Executive Package — 50% Deposit",
    channel: "GCash",
    amount: 72500,
    timestamp: "29 Dec 2026 · 04:42 PM",
    hmacVerified: true,
    xeroStatus: "Synced",
    xeroJournalId: "XRO-JRN-9411",
  },
  {
    id: "TX-10480",
    receiptNo: "EC-OR-2026-10480",
    caseOrContract: "EC-SVC-2026-0041",
    payerName: "Maria Santos",
    description: "Heritage Memorial Package — Full Settlement",
    channel: "Cash",
    amount: 85000,
    timestamp: "29 Dec 2026 · 02:15 PM",
    hmacVerified: false,
    xeroStatus: "Pending Sync",
  },
  {
    id: "TX-10479",
    receiptNo: "EC-OR-2026-10479",
    caseOrContract: "IC-PN-2026-7904",
    payerName: "Julieta Flores",
    description: "Pre-Need Installment #8 (Standard Plan)",
    channel: "Maya",
    amount: 2500,
    timestamp: "29 Dec 2026 · 10:30 AM",
    hmacVerified: true,
    xeroStatus: "Pending Sync",
  },
  {
    id: "TX-10478",
    receiptNo: "EC-OR-2026-10478",
    caseOrContract: "EC-SVC-2026-0044",
    payerName: "Daniel Reyes",
    description: "Carrara Marble Urn (URN-MRB-02) Add-On",
    channel: "Check",
    amount: 8200,
    timestamp: "28 Dec 2026 · 03:50 PM",
    hmacVerified: false,
    xeroStatus: "Synced",
    xeroJournalId: "XRO-JRN-9409",
  },
];

// 6-month revenue dataset (in PHP) — exact computed totals
export const MONTHLY_REVENUE_SERIES: readonly MonthlyRevenuePoint[] = [
  { month: "Jul", atNeed: 310000, preNeed: 118000, memorials: 52000, target: 460000 },
  { month: "Aug", atNeed: 345000, preNeed: 124000, memorials: 61000, target: 480000 },
  { month: "Sep", atNeed: 295000, preNeed: 131000, memorials: 49000, target: 480000 },
  { month: "Oct", atNeed: 380000, preNeed: 138000, memorials: 67000, target: 520000 },
  { month: "Nov", atNeed: 415000, preNeed: 146000, memorials: 74000, target: 560000 },
  { month: "Dec", atNeed: 460000, preNeed: 158000, memorials: 82000, target: 620000 },
];

// Package mix summing to 100%
export const PACKAGE_MIX_SHARES = [
  { name: "Heritage Memorial (₱85k)", sharePct: 52, cases: 26, color: "#0A5B91" },
  { name: "Standard Dignity (₱45k)", sharePct: 30, cases: 15, color: "#74D0EA" },
  { name: "Memorial Executive (₱145k)", sharePct: 18, cases: 9, color: "#309A62" },
] as const;

export const INITIAL_PURCHASE_ORDERS: readonly SupplierPurchaseOrder[] = [
  {
    poNumber: "PO-2026-0094",
    supplierName: "Davao Hardwood Casket Artisans",
    integrationMode: "Supplier Web Portal",
    itemSummary: "Narra Heritage Casket (3 units) + Classic Mahogany (2 units)",
    sku: "CSK-NAR-03",
    qty: 5,
    totalCost: 148000,
    orderDate: "28 Dec 2026",
    expectedDelivery: "04 Jan 2027",
    approvalStatus: "Pending Approval",
    deliveryStatus: "Awaiting PO",
  },
  {
    poNumber: "PO-2026-0095",
    supplierName: "Mindanao Stone & Granite Works",
    integrationMode: "Structured CSV Import",
    itemSummary: "Charcoal Granite Lawn Markers 60×40 cm (6 units)",
    sku: "GRV-GRN-01",
    qty: 6,
    totalCost: 34200,
    orderDate: "27 Dec 2026",
    expectedDelivery: "02 Jan 2027",
    approvalStatus: "Approved",
    deliveryStatus: "In Transit",
  },
  {
    poNumber: "PO-2026-0096",
    supplierName: "Mati Floral & Mortuary Supply Co.",
    integrationMode: "Secure Email PO",
    itemSummary: "White Lilies, Embalming Fluids & Vigil Candles Restock",
    sku: "SUP-FLR-12",
    qty: 20,
    totalCost: 24500,
    orderDate: "26 Dec 2026",
    expectedDelivery: "30 Dec 2026",
    approvalStatus: "Approved",
    deliveryStatus: "Dispatched",
  },
];

export const INITIAL_RBAC_USERS: readonly RbacUser[] = [
  {
    id: "USR-01",
    name: "Clarissa Lim",
    email: "gm@mccfuneral.ph",
    actorCode: "ACT-04",
    roleTitle: "General Manager / SysAdmin",
    permissionsSummary: "Full RBAC, PO Approvals, Pricing, R.A. 10173 Audit Logs",
    lastActive: "Online now",
    active: true,
  },
  {
    id: "USR-02",
    name: "Arturo Villaruel",
    email: "director@mccfuneral.ph",
    actorCode: "ACT-02",
    roleTitle: "Funeral Operations Staff (Director)",
    permissionsSummary: "Case Intake, Chapel Locks, P.D. 856 Permits, Inventory",
    lastActive: "4 mins ago",
    active: true,
  },
  {
    id: "USR-03",
    name: "Rosario Mendoza",
    email: "cashier@mccfuneral.ph",
    actorCode: "ACT-03",
    roleTitle: "Accountant / Cashier",
    permissionsSummary: "Walk-in POS, 80mm Receipts, PayMongo & Xero Sync",
    lastActive: "12 mins ago",
    active: true,
  },
  {
    id: "USR-04",
    name: "Lorna Morales",
    email: "intake@mccfuneral.ph",
    actorCode: "ACT-02",
    roleTitle: "Funeral Operations Staff (CSR)",
    permissionsSummary: "Customer Registration, Scheduling, Stock Reservations",
    lastActive: "28 mins ago",
    active: true,
  },
  {
    id: "USR-05",
    name: "Maria Santos",
    email: "maria.santos@example.com",
    actorCode: "ACT-01",
    roleTitle: "Customer / Family Rep.",
    permissionsSummary: "Family Portal, Own Case Tracker, Pre-Need & QR Ph",
    lastActive: "Active session",
    active: true,
  },
];

export const INITIAL_AUDIT_LOGS: readonly AuditLogEntry[] = [
  {
    id: "AUD-9904",
    timestamp: "30 Dec 2026 · 01:18:42",
    actor: "PayMongo Webhook (ACT-05)",
    roleCode: "ACT-05",
    action: "PAYMENT_VERIFIED_HMAC",
    entity: "payment_records / EC-OR-2026-10482",
    ipAddress: "54.254.18.104",
  },
  {
    id: "AUD-9903",
    timestamp: "29 Dec 2026 · 17:45:11",
    actor: "Arturo Villaruel",
    roleCode: "ACT-02",
    action: "PD856_PERMIT_CLEARED",
    entity: "deceased_records / EC-SVC-2026-0041",
    ipAddress: "192.168.10.24",
  },
  {
    id: "AUD-9902",
    timestamp: "29 Dec 2026 · 16:42:08",
    actor: "Rosario Mendoza",
    roleCode: "ACT-03",
    action: "XERO_JOURNAL_POSTED",
    entity: "payment_records / EC-OR-2026-10481",
    ipAddress: "192.168.10.19",
  },
  {
    id: "AUD-9901",
    timestamp: "29 Dec 2026 · 14:10:55",
    actor: "Clarissa Lim",
    roleCode: "ACT-04",
    action: "PO_APPROVED",
    entity: "purchase_orders / PO-2026-0095",
    ipAddress: "192.168.10.11",
  },
];

export const CLOUD_GATEWAYS: readonly CloudGateway[] = [
  {
    id: "gw-paymongo",
    name: "PayMongo Checkout API",
    version: "v2",
    purpose: "Online GCash, QR Ph, Maya, and 3DS card settlements with HMAC-SHA256 webhooks",
    authScheme: "Basic Auth (Secret Key) + Webhook HMAC-SHA256",
    endpoint: "https://api.paymongo.com/v1/checkout_sessions",
    uptimePct: "99.98%",
    avgLatencyMs: 184,
    dailyEvents: 42,
    status: "Operational",
    sampleResponse: {
      gateway: "paymongo_v2",
      http_status: 200,
      hmac_valid: true,
      latest_session: "cs_test_ec_10482_mati",
      settlement_currency: "PHP",
    },
  },
  {
    id: "gw-semaphore",
    name: "Semaphore SMS Gateway",
    version: "v4",
    purpose: "Philippine carrier SMS booking confirmations, chapel alerts & T-5 pre-need reminders",
    authScheme: "API Key over TLS 1.3",
    endpoint: "https://api.semaphore.co/api/v4/messages",
    uptimePct: "99.91%",
    avgLatencyMs: 242,
    dailyEvents: 118,
    status: "Operational",
    sampleResponse: {
      gateway: "semaphore_sms_v4",
      http_status: 200,
      sender_name: "EternaCare",
      queued_recipients: 1,
      credits_remaining: 4820,
    },
  },
  {
    id: "gw-sendgrid",
    name: "Twilio SendGrid Mail API",
    version: "v3",
    purpose: "Transactional PDF Official Receipts, R.A. 9829 contract copies & family updates",
    authScheme: "Bearer Token (Scoped Mail Send)",
    endpoint: "https://api.sendgrid.com/v3/mail/send",
    uptimePct: "99.99%",
    avgLatencyMs: 146,
    dailyEvents: 76,
    status: "Operational",
    sampleResponse: {
      gateway: "sendgrid_v3",
      http_status: 202,
      template_id: "d-ec-official-receipt-pdf",
      delivery_status: "accepted",
    },
  },
  {
    id: "gw-xero",
    name: "Xero Accounting API",
    version: "v2.0",
    purpose: "Automated invoice reconciliation, cash/e-wallet revenue journals & aging reports",
    authScheme: "OAuth 2.0 PKCE + Auto-Refresh Token",
    endpoint: "https://api.xero.com/api.xro/2.0/Payments",
    uptimePct: "99.95%",
    avgLatencyMs: 215,
    dailyEvents: 39,
    status: "Operational",
    sampleResponse: {
      gateway: "xero_accounting_v2",
      http_status: 200,
      tenant: "MCC Funeral Corp - Mati City",
      unreconciled_journals: 2,
    },
  },
];
