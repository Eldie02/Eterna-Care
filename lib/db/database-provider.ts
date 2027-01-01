import type {
  AuditLogRepository,
  ChapelRepository,
  CustomerRepository,
  FuneralCaseRepository,
  InventoryRepository,
  MemorialProductRepository,
  NotificationRepository,
  PaymentRepository,
  PreNeedRepository,
  PurchaseOrderRepository,
  StaffRepository,
  SupplierRepository,
  UserRepository,
} from "@/lib/db/interfaces/repositories";
import type { DatabaseProviderName } from "@/types/domain";
import {
  MySQLAuditLogRepository,
  MySQLUserRepository,
} from "./providers/mysql/user-audit-repositories";
import {
  MySQLChapelRepository,
  MySQLCustomerRepository,
  MySQLFuneralCaseRepository,
  MySQLStaffRepository,
} from "./providers/mysql/customer-case-repositories";
import {
  MySQLPaymentRepository,
  MySQLPreNeedRepository,
} from "./providers/mysql/preneed-payment-repositories";
import {
  MySQLInventoryRepository,
  MySQLMemorialProductRepository,
  MySQLPurchaseOrderRepository,
  MySQLSupplierRepository,
} from "./providers/mysql/inventory-procurement-repositories";
import { MySQLNotificationRepository } from "./providers/mysql/notification-repository";
import {
  PostgresAuditLogRepository,
  PostgresUserRepository,
} from "./providers/postgres/user-audit-repositories";
import {
  PostgresChapelRepository,
  PostgresCustomerRepository,
  PostgresFuneralCaseRepository,
  PostgresStaffRepository,
} from "./providers/postgres/customer-case-repositories";
import {
  PostgresPaymentRepository,
  PostgresPreNeedRepository,
} from "./providers/postgres/preneed-payment-repositories";
import {
  PostgresInventoryRepository,
  PostgresMemorialProductRepository,
  PostgresPurchaseOrderRepository,
  PostgresSupplierRepository,
} from "./providers/postgres/inventory-procurement-repositories";
import { PostgresNotificationRepository } from "./providers/postgres/notification-repository";

export interface RepositoryBundle {
  provider: DatabaseProviderName;
  users: UserRepository;
  customers: CustomerRepository;
  chapels: ChapelRepository;
  staff: StaffRepository;
  funeralCases: FuneralCaseRepository;
  preNeed: PreNeedRepository;
  payments: PaymentRepository;
  products: MemorialProductRepository;
  inventory: InventoryRepository;
  suppliers: SupplierRepository;
  purchaseOrders: PurchaseOrderRepository;
  notifications: NotificationRepository;
  auditLogs: AuditLogRepository;
}

export class UnimplementedDatabaseProviderError extends Error {
  constructor(providerName: string) {
    super(
      `DATABASE_PROVIDER="${providerName}" is intentionally unimplemented. Set DATABASE_PROVIDER=supabase (or mysql) in .env.local.`
    );
    this.name = "UnimplementedDatabaseProviderError";
  }
}

export class InvalidDatabaseProviderError extends Error {
  constructor(providerName: string) {
    super(
      `Invalid DATABASE_PROVIDER="${providerName}". Supported providers are "supabase" (or "postgres") and "mysql".`
    );
    this.name = "InvalidDatabaseProviderError";
  }
}

declare global {
  var __eternaCareMysqlRepositories: RepositoryBundle | undefined;
  var __eternaCarePostgresRepositories: RepositoryBundle | undefined;
}

export function getActiveDatabaseProviderName(): DatabaseProviderName {
  const raw = (process.env.DATABASE_PROVIDER || "supabase").trim().toLowerCase();
  if (raw === "mysql") return "mysql";
  if (raw === "supabase" || raw === "postgres" || raw === "postgresql") {
    return "supabase";
  }
  if (raw === "firebase") {
    throw new UnimplementedDatabaseProviderError(raw);
  }
  throw new InvalidDatabaseProviderError(raw);
}

export function getRepositories(): RepositoryBundle {
  const provider = getActiveDatabaseProviderName();

  if (provider === "supabase") {
    if (!globalThis.__eternaCarePostgresRepositories) {
      globalThis.__eternaCarePostgresRepositories = {
        provider: "supabase",
        users: new PostgresUserRepository(),
        customers: new PostgresCustomerRepository(),
        chapels: new PostgresChapelRepository(),
        staff: new PostgresStaffRepository(),
        funeralCases: new PostgresFuneralCaseRepository(),
        preNeed: new PostgresPreNeedRepository(),
        payments: new PostgresPaymentRepository(),
        products: new PostgresMemorialProductRepository(),
        inventory: new PostgresInventoryRepository(),
        suppliers: new PostgresSupplierRepository(),
        purchaseOrders: new PostgresPurchaseOrderRepository(),
        notifications: new PostgresNotificationRepository(),
        auditLogs: new PostgresAuditLogRepository(),
      };
    }
    return globalThis.__eternaCarePostgresRepositories;
  }

  if (provider === "mysql") {
    if (!globalThis.__eternaCareMysqlRepositories) {
      globalThis.__eternaCareMysqlRepositories = {
        provider: "mysql",
        users: new MySQLUserRepository(),
        customers: new MySQLCustomerRepository(),
        chapels: new MySQLChapelRepository(),
        staff: new MySQLStaffRepository(),
        funeralCases: new MySQLFuneralCaseRepository(),
        preNeed: new MySQLPreNeedRepository(),
        payments: new MySQLPaymentRepository(),
        products: new MySQLMemorialProductRepository(),
        inventory: new MySQLInventoryRepository(),
        suppliers: new MySQLSupplierRepository(),
        purchaseOrders: new MySQLPurchaseOrderRepository(),
        notifications: new MySQLNotificationRepository(),
        auditLogs: new MySQLAuditLogRepository(),
      };
    }
    return globalThis.__eternaCareMysqlRepositories;
  }

  throw new UnimplementedDatabaseProviderError(provider);
}
