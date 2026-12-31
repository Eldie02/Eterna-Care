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
      `DATABASE_PROVIDER="${providerName}" is reserved for Stage 2 production migration and is intentionally unimplemented in Stage 1. Set DATABASE_PROVIDER=mysql in .env.local.`
    );
    this.name = "UnimplementedDatabaseProviderError";
  }
}

export class InvalidDatabaseProviderError extends Error {
  constructor(providerName: string) {
    super(
      `Invalid DATABASE_PROVIDER="${providerName}". Supported Stage 1 provider is "mysql" (with "firebase" reserved for Stage 2).`
    );
    this.name = "InvalidDatabaseProviderError";
  }
}

declare global {
  var __eternaCareMysqlRepositories: RepositoryBundle | undefined;
}

export function getActiveDatabaseProviderName(): DatabaseProviderName {
  const raw = (process.env.DATABASE_PROVIDER || "mysql").trim().toLowerCase();
  if (raw === "mysql") return "mysql";
  if (raw === "firebase") {
    throw new UnimplementedDatabaseProviderError(raw);
  }
  throw new InvalidDatabaseProviderError(raw);
}

export function getRepositories(): RepositoryBundle {
  const provider = getActiveDatabaseProviderName();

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
