import { NextResponse, type NextRequest } from "next/server";
import { getRepositories } from "@/lib/db/database-provider";
import { extractClientIp, requireApiAuth } from "@/lib/auth/auth-service";
import {
  handleApiError,
  requireEnum,
  requireNonNegativeNumber,
  requirePositiveInt,
  requirePositiveNumber,
  requireString,
} from "@/lib/validations/validators";
import type { ProductCategory, ProductMaterial } from "@/types/domain";

const CATEGORIES: readonly ProductCategory[] = [
  "Caskets",
  "Urns",
  "Gravestones & Plaques",
];
const MATERIALS: readonly ProductMaterial[] = [
  "Hardwood",
  "Metal",
  "Marble",
  "Granite",
];

export async function GET(request: NextRequest) {
  try {
    const search = request.nextUrl.searchParams.get("search") || undefined;
    const catParam = request.nextUrl.searchParams.get("category");
    const matParam = request.nextUrl.searchParams.get("material");
    const inStockOnly =
      request.nextUrl.searchParams.get("inStockOnly") === "true";

    const category =
      catParam && CATEGORIES.includes(catParam as ProductCategory)
        ? (catParam as ProductCategory)
        : undefined;
    const material =
      matParam && MATERIALS.includes(matParam as ProductMaterial)
        ? (matParam as ProductMaterial)
        : undefined;

    const products = await getRepositories().products.listProducts({
      search,
      category,
      material,
      inStockOnly,
    });

    return NextResponse.json({ ok: true, products });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireApiAuth(request, {
      allowedActors: ["ACT-04", "ACT-05"],
    });
    if (!auth.ok) return auth.response;

    const body = (await request.json()) as Record<string, unknown>;
    const sku = requireString(body.sku, "SKU", 40);
    const productName = requireString(body.productName, "Product name", 150);
    const category = requireEnum(body.category, CATEGORIES, "Category");
    const material = requireEnum(body.material, MATERIALS, "Material");
    const materialDetail = requireString(
      body.materialDetail || material,
      "Material detail",
      80
    );
    const dimensions = requireString(
      body.dimensions || "Standard Memorial Size",
      "Dimensions",
      80
    );
    const unitPrice = requirePositiveNumber(body.unitPrice, "Unit price");
    const initialQty = Math.floor(
      requireNonNegativeNumber(body.initialQty ?? 0, "Initial stock")
    );
    const reorderThreshold = body.reorderThreshold
      ? requirePositiveInt(body.reorderThreshold, "Reorder threshold")
      : 2;
    const warehouseBin = requireString(
      body.warehouseBin || "MENZI-A1",
      "Warehouse bin",
      40
    );
    const imagePath = requireString(
      body.imagePath || "/images/portal/casket-mahogany.jpg",
      "Image path",
      255
    );
    const description = requireString(
      body.description || `${productName} stocked at MCC Menzi Warehouse.`,
      "Description",
      800
    );

    const repos = getRepositories();
    const created = await repos.products.createProduct({
      sku,
      productName,
      category,
      material,
      materialDetail,
      dimensions,
      unitPrice,
      engravingAvailable: body.engravingAvailable !== false,
      imagePath,
      description,
      initialQty,
      reorderThreshold,
      warehouseBin,
    });

    await repos.auditLogs.appendAuditLog({
      userId: auth.session.user.userId,
      actorName: auth.session.user.fullName,
      actorCode: auth.session.user.actorCode,
      actionCode: "MEMORIAL_PRODUCT_CREATED",
      entityTable: "memorial_products",
      entityRef: created.sku,
      details: { productName, unitPrice, initialQty },
      ipAddress: extractClientIp(request),
    });

    return NextResponse.json({ ok: true, product: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
