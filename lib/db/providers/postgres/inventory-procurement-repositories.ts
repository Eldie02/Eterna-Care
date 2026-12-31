import type { PoolClient } from "pg";
import type {
  InventoryRepository,
  MemorialProductRepository,
  PurchaseOrderRepository,
  SupplierRepository,
} from "@/lib/db/interfaces/repositories";
import type {
  MemorialProductRecord,
  ProductCategory,
  ProductMaterial,
  ProductReservationRecord,
  PurchaseOrderItemRecord,
  PurchaseOrderRecord,
  StockAdjustmentRecord,
  StockReasonCode,
  SupplierDeliveryRecord,
  SupplierIntegrationMode,
  SupplierRecord,
} from "@/types/domain";
import {
  executeStatement,
  queryRows,
  toIsoStr,
  withPgTransaction,
  type PgQueryExecutor,
  type PgRow,
} from "./pg-pool";

const ADVISORY_LOCK_RESERVATIONS = 1002;
const ADVISORY_LOCK_PURCHASE_ORDERS = 1004;

function mapProductRow(r: PgRow): MemorialProductRecord {
  const qtyOnHand = Number(r.qty_on_hand ?? 0);
  const qtyReserved = Number(r.qty_reserved ?? 0);
  return {
    productId: Number(r.product_id),
    sku: String(r.sku),
    productName: String(r.product_name),
    category: r.category as ProductCategory,
    material: r.material as ProductMaterial,
    materialDetail: String(r.material_detail),
    dimensions: String(r.dimensions),
    unitPrice: Number(r.unit_price),
    engravingAvailable: Boolean(r.engraving_available),
    imagePath: String(r.image_path),
    description: String(r.description),
    isActive: Boolean(r.is_active),
    qtyOnHand,
    qtyReserved,
    qtyAvailable: Math.max(0, qtyOnHand - qtyReserved),
    reorderThreshold: Number(r.reorder_threshold ?? 2),
    warehouseBin: String(r.warehouse_bin ?? "MENZI-A1"),
  };
}

const PRODUCT_SELECT = `
  SELECT p.*,
         COALESCE(i.qty_on_hand, 0) AS qty_on_hand,
         COALESCE(i.qty_reserved, 0) AS qty_reserved,
         COALESCE(i.reorder_threshold, 2) AS reorder_threshold,
         COALESCE(i.warehouse_bin, 'MENZI-A1') AS warehouse_bin
  FROM memorial_products p
  LEFT JOIN inventory i ON i.product_id = p.product_id
`;

function mapReservationRow(r: PgRow): ProductReservationRecord {
  return {
    reservationId: Number(r.reservation_id),
    reservationCode: String(r.reservation_code),
    productId: Number(r.product_id),
    sku: String(r.sku),
    productName: String(r.product_name),
    imagePath: String(r.image_path),
    customerId: Number(r.customer_id),
    customerName: String(r.customer_name),
    caseId: r.case_id ? Number(r.case_id) : null,
    caseNumber: r.case_number ? String(r.case_number) : null,
    contractId: r.contract_id ? Number(r.contract_id) : null,
    contractNumber: r.contract_number ? String(r.contract_number) : null,
    quantity: Number(r.quantity),
    reservedPrice: Number(r.reserved_price),
    inscriptionNotes: r.inscription_notes ? String(r.inscription_notes) : null,
    status: r.status as "ACTIVE_HOLD" | "CONFIRMED" | "RELEASED" | "FULFILLED",
    createdAt: toIsoStr(r.created_at),
  };
}

export class PostgresMemorialProductRepository
  implements MemorialProductRepository
{
  async listProducts(filters?: {
    search?: string;
    category?: ProductCategory;
    material?: ProductMaterial;
    inStockOnly?: boolean;
  }): Promise<MemorialProductRecord[]> {
    const clauses: string[] = ["p.is_active = TRUE"];
    const params: unknown[] = [];

    if (filters?.category) {
      params.push(filters.category);
      clauses.push(`p.category = $${params.length}`);
    }
    if (filters?.material) {
      params.push(filters.material);
      clauses.push(`p.material = $${params.length}`);
    }
    if (filters?.inStockOnly) {
      clauses.push(
        "(COALESCE(i.qty_on_hand, 0) - COALESCE(i.qty_reserved, 0)) > 0"
      );
    }
    if (filters?.search?.trim()) {
      params.push(`%${filters.search.trim()}%`);
      const idx = params.length;
      clauses.push(
        `(p.product_name ILIKE $${idx} OR p.sku ILIKE $${idx} OR p.material_detail ILIKE $${idx})`
      );
    }

    const whereSql = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    const rows = await queryRows(
      `${PRODUCT_SELECT} ${whereSql} ORDER BY p.product_id ASC`,
      params
    );
    return rows.map(mapProductRow);
  }

  async findProductById(
    productId: number,
    executor?: PgQueryExecutor
  ): Promise<MemorialProductRecord | null> {
    const rows = await queryRows(
      `${PRODUCT_SELECT} WHERE p.product_id = $1 LIMIT 1`,
      [productId],
      executor
    );
    return rows.length ? mapProductRow(rows[0]) : null;
  }

  async findProductBySku(sku: string): Promise<MemorialProductRecord | null> {
    const rows = await queryRows(
      `${PRODUCT_SELECT} WHERE UPPER(p.sku) = UPPER($1) LIMIT 1`,
      [sku.trim()]
    );
    return rows.length ? mapProductRow(rows[0]) : null;
  }

  async createProduct(input: {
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
  }): Promise<MemorialProductRecord> {
    const newId = await withPgTransaction(async (client) => {
      const prodIns = await executeStatement(
        `INSERT INTO memorial_products
         (sku, product_name, category, material, material_detail, dimensions, unit_price, engraving_available, image_path, description, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, TRUE)
         RETURNING product_id`,
        [
          input.sku.trim().toUpperCase(),
          input.productName.trim(),
          input.category,
          input.material,
          input.materialDetail.trim(),
          input.dimensions.trim(),
          input.unitPrice,
          input.engravingAvailable,
          input.imagePath.trim(),
          input.description.trim(),
        ],
        client
      );
      const productId = Number(prodIns.rows[0].product_id);

      await executeStatement(
        `INSERT INTO inventory
         (product_id, qty_on_hand, qty_reserved, reorder_threshold, warehouse_bin)
         VALUES ($1, $2, 0, $3, $4)`,
        [
          productId,
          Math.max(0, input.initialQty),
          Math.max(1, input.reorderThreshold),
          input.warehouseBin.trim().toUpperCase() || "MENZI-A1",
        ],
        client
      );

      if (input.initialQty > 0) {
        await executeStatement(
          `INSERT INTO stock_adjustments
           (product_id, previous_qty, adjustment_qty, new_qty, movement_type, reason_code, notes, adjusted_by_name)
           VALUES ($1, 0, $2, $3, 'STOCK_IN', 'Inventory Correction', 'Initial catalog stock seeding', 'Inventory Manager')`,
          [productId, input.initialQty, input.initialQty],
          client
        );
      }

      return productId;
    });

    const created = await this.findProductById(newId);
    if (!created) throw new Error("Failed to load newly created product");
    return created;
  }

  async listReservations(
    customerId?: number
  ): Promise<ProductReservationRecord[]> {
    const params: unknown[] = [];
    const whereSql = customerId ? "WHERE r.customer_id = $1" : "";
    if (customerId) params.push(customerId);

    const rows = await queryRows(
      `SELECT r.*,
              p.sku, p.product_name, p.image_path,
              cu.full_name AS customer_name,
              fc.case_number,
              pc.contract_number
       FROM product_reservations r
       INNER JOIN memorial_products p ON p.product_id = r.product_id
       INNER JOIN customers cu ON cu.customer_id = r.customer_id
       LEFT JOIN funeral_cases fc ON fc.case_id = r.case_id
       LEFT JOIN pre_need_contracts pc ON pc.contract_id = r.contract_id
       ${whereSql}
       ORDER BY r.reservation_id DESC`,
      params
    );
    return rows.map(mapReservationRow);
  }

  async reserveProductTransactional(input: {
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
  > {
    const txResult = await withPgTransaction(async (client: PoolClient) => {
      // TC-08: Exclusive row lock on inventory so concurrent requests for the final unit serialize cleanly
      const locked = await queryRows(
        `SELECT i.inventory_id, i.qty_on_hand, i.qty_reserved,
                p.unit_price, p.category, p.sku, p.product_name
         FROM inventory i
         INNER JOIN memorial_products p ON p.product_id = i.product_id
         WHERE i.product_id = $1 AND p.is_active = TRUE
         FOR UPDATE OF i`,
        [input.productId],
        client
      );

      if (!locked.length) {
        throw new Error("Memorial product not found in inventory.");
      }

      const row = locked[0];
      const qtyOnHand = Number(row.qty_on_hand);
      const qtyReserved = Number(row.qty_reserved);
      const qtyAvailable = qtyOnHand - qtyReserved;

      if (qtyAvailable < input.quantity) {
        let altRows = await queryRows(
          `${PRODUCT_SELECT}
           WHERE p.is_active = TRUE
             AND p.product_id <> $1
             AND p.category = $2
             AND (COALESCE(i.qty_on_hand, 0) - COALESCE(i.qty_reserved, 0)) >= $3
           ORDER BY ABS(p.unit_price - $4) ASC
           LIMIT 3`,
          [input.productId, row.category, input.quantity, Number(row.unit_price)],
          client
        );

        if (!altRows.length) {
          altRows = await queryRows(
            `${PRODUCT_SELECT}
             WHERE p.is_active = TRUE
               AND p.product_id <> $1
               AND (COALESCE(i.qty_on_hand, 0) - COALESCE(i.qty_reserved, 0)) >= $2
             ORDER BY p.product_id ASC
             LIMIT 3`,
            [input.productId, input.quantity],
            client
          );
        }

        return {
          ok: false as const,
          alternatives: altRows.map(mapProductRow),
        };
      }

      await executeStatement(
        `UPDATE inventory
         SET qty_reserved = qty_reserved + $1
         WHERE product_id = $2`,
        [input.quantity, input.productId],
        client
      );

      await executeStatement(
        `SELECT pg_advisory_xact_lock($1)`,
        [ADVISORY_LOCK_RESERVATIONS],
        client
      );
      const seqRows = await queryRows(
        `SELECT COALESCE(MAX(reservation_id), 200) AS max_id FROM product_reservations`,
        [],
        client
      );
      const nextSeq = Number(seqRows[0].max_id) + 1;
      const reservationCode = `RES-2026-${String(nextSeq).padStart(4, "0")}`;

      const resIns = await executeStatement(
        `INSERT INTO product_reservations
         (reservation_code, product_id, customer_id, case_id, contract_id, quantity, reserved_price, inscription_notes, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'ACTIVE_HOLD')
         RETURNING reservation_id`,
        [
          reservationCode,
          input.productId,
          input.customerId,
          input.caseId ?? null,
          input.contractId ?? null,
          input.quantity,
          Number(row.unit_price),
          input.inscriptionNotes?.trim() || null,
        ],
        client
      );

      await executeStatement(
        `INSERT INTO stock_adjustments
         (product_id, previous_qty, adjustment_qty, new_qty, movement_type, reason_code, notes, adjusted_by, adjusted_by_name)
         VALUES ($1, $2, $3, $4, 'RESERVATION_HOLD', 'Customer Reservation', $5, $6, $7)`,
        [
          input.productId,
          qtyAvailable,
          -input.quantity,
          qtyAvailable - input.quantity,
          `Reserved ${input.quantity} unit(s) under ${reservationCode}`,
          input.actorUserId ?? null,
          input.actorName,
        ],
        client
      );

      return {
        ok: true as const,
        reservationId: Number(resIns.rows[0].reservation_id),
      };
    });

    if (!txResult.ok) {
      return {
        ok: false,
        reason: "OUT_OF_STOCK_CONFLICT",
        alternatives: txResult.alternatives,
      };
    }

    const reservations = await this.listReservations();
    const reservation = reservations.find(
      (r) => r.reservationId === txResult.reservationId
    );
    if (!reservation) {
      throw new Error("Failed to load newly created reservation.");
    }
    return { ok: true, reservation };
  }
}

const VALID_STOCK_REASONS: ReadonlySet<StockReasonCode> = new Set([
  "Transit Damage",
  "Spoilage",
  "Recount",
  "Inventory Correction",
  "Lost or Missing Item",
  "Supplier Delivery",
  "Customer Reservation",
  "Other",
]);

function mapAdjustmentRow(r: PgRow): StockAdjustmentRecord {
  return {
    adjustmentId: Number(r.adjustment_id),
    productId: Number(r.product_id),
    sku: String(r.sku),
    productName: String(r.product_name),
    previousQty: Number(r.previous_qty),
    adjustmentQty: Number(r.adjustment_qty),
    newQty: Number(r.new_qty),
    movementType: r.movement_type as StockAdjustmentRecord["movementType"],
    reasonCode: r.reason_code as StockReasonCode,
    notes: r.notes ? String(r.notes) : null,
    adjustedByName: String(r.adjusted_by_name),
    createdAt: toIsoStr(r.created_at),
  };
}

export class PostgresInventoryRepository implements InventoryRepository {
  private readonly productsRepo = new PostgresMemorialProductRepository();

  async listAdjustments(productId?: number): Promise<StockAdjustmentRecord[]> {
    const params: unknown[] = [];
    const whereSql = productId ? "WHERE sa.product_id = $1" : "";
    if (productId) params.push(productId);

    const rows = await queryRows(
      `SELECT sa.*, p.sku, p.product_name
       FROM stock_adjustments sa
       INNER JOIN memorial_products p ON p.product_id = sa.product_id
       ${whereSql}
       ORDER BY sa.adjustment_id DESC
       LIMIT 200`,
      params
    );
    return rows.map(mapAdjustmentRow);
  }

  async adjustStockTransactional(input: {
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
  }> {
    if (!input.reasonCode || !VALID_STOCK_REASONS.has(input.reasonCode)) {
      throw new Error(
        "ERR_REASON_REQUIRED: A valid reason code is mandatory for every stock adjustment."
      );
    }
    if (!Number.isInteger(input.adjustmentQty) || input.adjustmentQty === 0) {
      throw new Error("Adjustment quantity must be a non-zero integer.");
    }

    const signedDelta =
      input.movementType === "STOCK_OUT"
        ? -Math.abs(input.adjustmentQty)
        : input.movementType === "STOCK_IN"
          ? Math.abs(input.adjustmentQty)
          : input.adjustmentQty;

    const adjId = await withPgTransaction(async (client) => {
      const invRows = await queryRows(
        `SELECT qty_on_hand, qty_reserved
         FROM inventory
         WHERE product_id = $1
         FOR UPDATE`,
        [input.productId],
        client
      );
      if (!invRows.length) {
        throw new Error("Inventory record not found for selected product.");
      }

      const prevQty = Number(invRows[0].qty_on_hand);
      const qtyReserved = Number(invRows[0].qty_reserved);
      const newQty = prevQty + signedDelta;

      if (newQty < 0) {
        throw new Error(
          `Adjustment would result in negative on-hand stock (${newQty}).`
        );
      }
      if (newQty < qtyReserved) {
        throw new Error(
          `New on-hand stock (${newQty}) cannot drop below active reserved holds (${qtyReserved}).`
        );
      }

      await executeStatement(
        `UPDATE inventory SET qty_on_hand = $1 WHERE product_id = $2`,
        [newQty, input.productId],
        client
      );

      const ins = await executeStatement(
        `INSERT INTO stock_adjustments
         (product_id, previous_qty, adjustment_qty, new_qty, movement_type, reason_code, notes, adjusted_by, adjusted_by_name)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING adjustment_id`,
        [
          input.productId,
          prevQty,
          signedDelta,
          newQty,
          input.movementType,
          input.reasonCode,
          input.notes?.trim() || null,
          input.adjustedBy ?? null,
          input.adjustedByName,
        ],
        client
      );
      return Number(ins.rows[0].adjustment_id);
    });

    const product = await this.productsRepo.findProductById(input.productId);
    const adjustments = await this.listAdjustments(input.productId);
    const adjustment = adjustments.find((a) => a.adjustmentId === adjId);
    if (!product || !adjustment) {
      throw new Error("Failed to reload stock adjustment result.");
    }
    return { product, adjustment };
  }
}

function mapSupplierRow(r: PgRow): SupplierRecord {
  return {
    supplierId: Number(r.supplier_id),
    supplierCode: String(r.supplier_code),
    supplierName: String(r.supplier_name),
    contactPerson: String(r.contact_person),
    email: String(r.email),
    phone: String(r.phone),
    address: String(r.address),
    integrationMode: r.integration_mode as SupplierIntegrationMode,
    isActive: Boolean(r.is_active),
  };
}

export class PostgresSupplierRepository implements SupplierRepository {
  async listSuppliers(): Promise<SupplierRecord[]> {
    const rows = await queryRows(
      `SELECT * FROM suppliers ORDER BY supplier_id ASC`
    );
    return rows.map(mapSupplierRow);
  }

  async findById(supplierId: number): Promise<SupplierRecord | null> {
    const rows = await queryRows(
      `SELECT * FROM suppliers WHERE supplier_id = $1 LIMIT 1`,
      [supplierId]
    );
    return rows.length ? mapSupplierRow(rows[0]) : null;
  }

  async createSupplier(input: {
    supplierCode: string;
    supplierName: string;
    contactPerson: string;
    email: string;
    phone: string;
    address: string;
    integrationMode: SupplierIntegrationMode;
  }): Promise<SupplierRecord> {
    const res = await executeStatement(
      `INSERT INTO suppliers
       (supplier_code, supplier_name, contact_person, email, phone, address, integration_mode, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE)
       RETURNING supplier_id`,
      [
        input.supplierCode.trim().toUpperCase(),
        input.supplierName.trim(),
        input.contactPerson.trim(),
        input.email.trim().toLowerCase(),
        input.phone.trim(),
        input.address.trim(),
        input.integrationMode,
      ]
    );
    const created = await this.findById(Number(res.rows[0].supplier_id));
    if (!created) throw new Error("Failed to load newly created supplier.");
    return created;
  }
}

export class PostgresPurchaseOrderRepository implements PurchaseOrderRepository {
  private async loadItemsMap(
    poIds: number[]
  ): Promise<Map<number, PurchaseOrderItemRecord[]>> {
    const map = new Map<number, PurchaseOrderItemRecord[]>();
    if (!poIds.length) return map;
    const rows = await queryRows(
      `SELECT * FROM purchase_order_items
       WHERE po_id = ANY($1::int[])
       ORDER BY po_item_id ASC`,
      [poIds]
    );
    for (const r of rows) {
      const pid = Number(r.po_id);
      const list = map.get(pid) ?? [];
      list.push({
        poItemId: Number(r.po_item_id),
        poId: pid,
        productId: r.product_id ? Number(r.product_id) : null,
        sku: String(r.sku),
        itemDescription: String(r.item_description),
        orderedQty: Number(r.ordered_qty),
        receivedQty: Number(r.received_qty),
        unitCost: Number(r.unit_cost),
        lineTotal: Number(r.line_total),
      });
      map.set(pid, list);
    }
    return map;
  }

  private mapPoRow(
    r: PgRow,
    items: PurchaseOrderItemRecord[]
  ): PurchaseOrderRecord {
    return {
      poId: Number(r.po_id),
      poNumber: String(r.po_number),
      supplierId: Number(r.supplier_id),
      supplierName: String(r.supplier_name),
      integrationMode: r.integration_mode as SupplierIntegrationMode,
      orderDate: toIsoStr(r.order_date),
      expectedDelivery: toIsoStr(r.expected_delivery),
      totalCost: Number(r.total_cost),
      approvalStatus: r.approval_status as PurchaseOrderRecord["approvalStatus"],
      deliveryStatus: r.delivery_status as PurchaseOrderRecord["deliveryStatus"],
      notes: r.notes ? String(r.notes) : null,
      items,
      createdAt: toIsoStr(r.created_at),
    };
  }

  async listPurchaseOrders(): Promise<PurchaseOrderRecord[]> {
    const rows = await queryRows(
      `SELECT po.*, s.supplier_name, s.integration_mode
       FROM purchase_orders po
       INNER JOIN suppliers s ON s.supplier_id = po.supplier_id
       ORDER BY po.po_id DESC`
    );
    const ids = rows.map((r) => Number(r.po_id));
    const itemsMap = await this.loadItemsMap(ids);
    return rows.map((r) =>
      this.mapPoRow(r, itemsMap.get(Number(r.po_id)) ?? [])
    );
  }

  async findById(poId: number): Promise<PurchaseOrderRecord | null> {
    const rows = await queryRows(
      `SELECT po.*, s.supplier_name, s.integration_mode
       FROM purchase_orders po
       INNER JOIN suppliers s ON s.supplier_id = po.supplier_id
       WHERE po.po_id = $1
       LIMIT 1`,
      [poId]
    );
    if (!rows.length) return null;
    const itemsMap = await this.loadItemsMap([poId]);
    return this.mapPoRow(rows[0], itemsMap.get(poId) ?? []);
  }

  async createPurchaseOrder(input: {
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
  }): Promise<PurchaseOrderRecord> {
    if (!input.items.length) {
      throw new Error("Purchase order requires at least one line item.");
    }

    const newPoId = await withPgTransaction(async (client) => {
      await executeStatement(
        `SELECT pg_advisory_xact_lock($1)`,
        [ADVISORY_LOCK_PURCHASE_ORDERS],
        client
      );
      const seqRows = await queryRows(
        `SELECT po_number FROM purchase_orders ORDER BY po_id DESC LIMIT 1`,
        [],
        client
      );
      let nextSeq = 97;
      if (seqRows.length) {
        const m = String(seqRows[0].po_number).match(/(\d+)$/);
        if (m) nextSeq = Math.max(97, Number(m[1]) + 1);
      }
      const poNumber = `PO-2026-${String(nextSeq).padStart(4, "0")}`;

      const totalCost = Number(
        input.items
          .reduce((acc, it) => acc + it.orderedQty * it.unitCost, 0)
          .toFixed(2)
      );

      const poIns = await executeStatement(
        `INSERT INTO purchase_orders
         (po_number, supplier_id, order_date, expected_delivery, total_cost, approval_status, delivery_status, created_by, notes)
         VALUES ($1, $2, CURRENT_DATE, $3, $4, 'PENDING_APPROVAL', 'AWAITING_APPROVAL', $5, $6)
         RETURNING po_id`,
        [
          poNumber,
          input.supplierId,
          input.expectedDelivery,
          totalCost,
          input.createdBy ?? null,
          input.notes?.trim() || null,
        ],
        client
      );
      const insertedPoId = Number(poIns.rows[0].po_id);

      for (const item of input.items) {
        let resolvedProductId = item.productId ?? null;
        if (!resolvedProductId && item.sku.trim()) {
          const prodMatch = await queryRows(
            `SELECT product_id FROM memorial_products WHERE UPPER(sku) = UPPER($1) LIMIT 1`,
            [item.sku.trim()],
            client
          );
          if (prodMatch.length) {
            resolvedProductId = Number(prodMatch[0].product_id);
          }
        }
        const lineTotal = Number((item.orderedQty * item.unitCost).toFixed(2));
        await executeStatement(
          `INSERT INTO purchase_order_items
           (po_id, product_id, sku, item_description, ordered_qty, received_qty, unit_cost, line_total)
           VALUES ($1, $2, $3, $4, $5, 0, $6, $7)`,
          [
            insertedPoId,
            resolvedProductId,
            item.sku.trim().toUpperCase(),
            item.itemDescription.trim(),
            item.orderedQty,
            item.unitCost,
            lineTotal,
          ],
          client
        );
      }

      return insertedPoId;
    });

    const created = await this.findById(newPoId);
    if (!created) throw new Error("Failed to load newly created purchase order.");
    return created;
  }

  async updateApprovalStatus(
    poId: number,
    status: "APPROVED" | "ON_HOLD" | "REJECTED",
    approvedBy?: number | null
  ): Promise<PurchaseOrderRecord | null> {
    const nextDeliveryStatus =
      status === "APPROVED" ? "SENT" : "AWAITING_APPROVAL";
    await executeStatement(
      `UPDATE purchase_orders
       SET approval_status = $1,
           delivery_status = CASE
             WHEN delivery_status IN ('PARTIAL', 'DELIVERED') THEN delivery_status
             ELSE $2
           END,
           approved_by = COALESCE($3, approved_by)
       WHERE po_id = $4`,
      [status, nextDeliveryStatus, approvedBy ?? null, poId]
    );
    return this.findById(poId);
  }

  async listDeliveries(poId?: number): Promise<SupplierDeliveryRecord[]> {
    const params: unknown[] = [];
    const whereSql = poId ? "WHERE d.po_id = $1" : "";
    if (poId) params.push(poId);

    const rows = await queryRows(
      `SELECT d.*, po.po_number, poi.sku, poi.item_description
       FROM supplier_deliveries d
       INNER JOIN purchase_orders po ON po.po_id = d.po_id
       INNER JOIN purchase_order_items poi ON poi.po_item_id = d.po_item_id
       ${whereSql}
       ORDER BY d.delivery_id DESC`,
      params
    );
    return rows.map((r) => ({
      deliveryId: Number(r.delivery_id),
      poId: Number(r.po_id),
      poNumber: String(r.po_number),
      poItemId: Number(r.po_item_id),
      sku: String(r.sku),
      itemDescription: String(r.item_description),
      receivedQty: Number(r.received_qty),
      deliveryReference: String(r.delivery_reference),
      receivedByName: String(r.received_by_name),
      notes: r.notes ? String(r.notes) : null,
      deliveredAt: toIsoStr(r.delivered_at),
    }));
  }

  async recordDeliveryTransactional(input: {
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
  }> {
    if (!Number.isInteger(input.receivedQty) || input.receivedQty <= 0) {
      throw new Error("Received delivery quantity must be a positive integer.");
    }

    const deliveryId = await withPgTransaction(async (client) => {
      const poRows = await queryRows(
        `SELECT po_number, approval_status FROM purchase_orders WHERE po_id = $1 FOR UPDATE`,
        [input.poId],
        client
      );
      if (!poRows.length) {
        throw new Error("Purchase order not found.");
      }
      if (poRows[0].approval_status !== "APPROVED") {
        throw new Error(
          "Purchase order must be APPROVED before recording supplier deliveries."
        );
      }
      const poNumber = String(poRows[0].po_number);

      const itemRows = await queryRows(
        `SELECT po_item_id, product_id, sku, ordered_qty, received_qty
         FROM purchase_order_items
         WHERE po_item_id = $1 AND po_id = $2
         FOR UPDATE`,
        [input.poItemId, input.poId],
        client
      );
      if (!itemRows.length) {
        throw new Error("Purchase order line item not found.");
      }
      const item = itemRows[0];
      const orderedQty = Number(item.ordered_qty);
      const alreadyReceived = Number(item.received_qty);
      const updatedReceived = alreadyReceived + input.receivedQty;

      if (updatedReceived > orderedQty) {
        throw new Error(
          `Received quantity (${updatedReceived}) exceeds ordered quantity (${orderedQty}).`
        );
      }

      await executeStatement(
        `UPDATE purchase_order_items SET received_qty = $1 WHERE po_item_id = $2`,
        [updatedReceived, input.poItemId],
        client
      );

      let productId = item.product_id ? Number(item.product_id) : null;
      if (!productId && item.sku) {
        const skuMatch = await queryRows(
          `SELECT product_id FROM memorial_products WHERE UPPER(sku) = UPPER($1) LIMIT 1`,
          [String(item.sku)],
          client
        );
        if (skuMatch.length) productId = Number(skuMatch[0].product_id);
      }

      if (productId) {
        const invRows = await queryRows(
          `SELECT qty_on_hand FROM inventory WHERE product_id = $1 FOR UPDATE`,
          [productId],
          client
        );
        if (invRows.length) {
          const prevQty = Number(invRows[0].qty_on_hand);
          const newQty = prevQty + input.receivedQty;
          await executeStatement(
            `UPDATE inventory SET qty_on_hand = $1 WHERE product_id = $2`,
            [newQty, productId],
            client
          );
          await executeStatement(
            `INSERT INTO stock_adjustments
             (product_id, previous_qty, adjustment_qty, new_qty, movement_type, reason_code, notes, adjusted_by, adjusted_by_name)
             VALUES ($1, $2, $3, $4, 'DELIVERY_RECEIPT', 'Supplier Delivery', $5, $6, $7)`,
            [
              productId,
              prevQty,
              input.receivedQty,
              newQty,
              `PO ${poNumber} (${input.deliveryReference.trim()}) — received ${updatedReceived}/${orderedQty}`,
              input.receivedBy ?? null,
              input.receivedByName,
            ],
            client
          );
        }
      }

      const delIns = await executeStatement(
        `INSERT INTO supplier_deliveries
         (po_id, po_item_id, received_qty, delivery_reference, received_by, received_by_name, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING delivery_id`,
        [
          input.poId,
          input.poItemId,
          input.receivedQty,
          input.deliveryReference.trim(),
          input.receivedBy ?? null,
          input.receivedByName,
          input.notes?.trim() || null,
        ],
        client
      );

      // TC-10: Compute aggregate PO delivery status (PARTIAL vs DELIVERED)
      const allItems = await queryRows(
        `SELECT ordered_qty, received_qty FROM purchase_order_items WHERE po_id = $1`,
        [input.poId],
        client
      );
      const allComplete = allItems.every(
        (r) => Number(r.received_qty) >= Number(r.ordered_qty)
      );
      const anyReceived = allItems.some((r) => Number(r.received_qty) > 0);
      const nextStatus = allComplete
        ? "DELIVERED"
        : anyReceived
          ? "PARTIAL"
          : "SENT";

      await executeStatement(
        `UPDATE purchase_orders SET delivery_status = $1 WHERE po_id = $2`,
        [nextStatus, input.poId],
        client
      );

      return Number(delIns.rows[0].delivery_id);
    });

    const purchaseOrder = await this.findById(input.poId);
    const deliveries = await this.listDeliveries(input.poId);
    const delivery = deliveries.find((d) => d.deliveryId === deliveryId);
    if (!purchaseOrder || !delivery) {
      throw new Error("Failed to reload recorded supplier delivery.");
    }
    return { purchaseOrder, delivery };
  }
}
