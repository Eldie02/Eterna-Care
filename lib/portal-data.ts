export interface FuneralPackage {
  id: string;
  name: string;
  price: number;
  priceFormatted: string;
  badge?: string;
  image: string;
  imageAlt: string;
  highlights: readonly string[];
  fullInclusions: readonly string[];
}

export type CatalogCategory = "Caskets" | "Urns" | "Gravestones & Plaques";
export type CatalogMaterial = "Hardwood" | "Metal" | "Marble" | "Granite";

export interface CatalogProduct {
  id: string;
  sku: string;
  name: string;
  category: CatalogCategory;
  material: CatalogMaterial;
  materialDetail: string;
  dimensions: string;
  price: number;
  priceFormatted: string;
  stock: number;
  stockLabel: string;
  limited: boolean;
  engraving: boolean;
  image: string;
  imageAlt: string;
  description: string;
}

export interface InstallmentRow {
  installmentNo: number;
  label: string;
  dueDate: string;
  amount: number;
  amountFormatted: string;
  method: string;
  status: "PAID" | "DUE IN 5 DAYS" | "UPCOMING";
  receiptNo?: string;
}

export const FUNERAL_PACKAGES: readonly FuneralPackage[] = [
  {
    id: "standard-dignity",
    name: "Standard Dignity Package",
    price: 45000,
    priceFormatted: "₱45,000.00",
    image: "/images/gallery-chapel.png",
    imageAlt: "Clean viewing chapel setup for Standard Dignity Package",
    highlights: [
      "Preparation of the deceased",
      "Standard casket",
      "3-day home or chapel setup",
    ],
    fullInclusions: [
      "Professional embalming & dignified preparation by DOH-licensed embalmer",
      "Standard white metal or wood-finish casket with pleated lining",
      "3-day home wake equipment or standard chapel viewing setup",
      "Basic floral stand, candle holders, and guest registry book",
      "Hearse transport within Mati City and interment coordination",
      "P.D. 856 permit verification & R.A. 10173 family privacy record",
    ],
  },
  {
    id: "heritage-memorial",
    name: "Heritage Memorial Package",
    price: 85000,
    priceFormatted: "₱85,000.00",
    badge: "Most Chosen",
    image: "/images/catalog/classic-mahogany-casket.jpg",
    imageAlt: "Classic Mahogany Casket included in Heritage Memorial Package",
    highlights: [
      "Chapel A/B viewing",
      "Mahogany casket",
      "Floral tributes and hearse",
    ],
    fullInclusions: [
      "4-day private viewing in Chapel A or Chapel B at Menzi Complex",
      "Classic Mahogany Hardwood Casket (CSK-MAH-01) with custom nameplate",
      "Fresh white lily & chrysanthemum floral tributes and vigil candles",
      "Dedicated funeral director, licensed embalmer, and ceremonial hearse",
      "Automated Semaphore SMS & SendGrid updates for family members",
      "Installment & PayMongo online settlement support with 80mm OR",
    ],
  },
  {
    id: "memorial-executive",
    name: "Memorial Executive Package",
    price: 145000,
    priceFormatted: "₱145,000.00",
    image: "/images/catalog/premier-executive-chapel.jpg",
    imageAlt: "Premier architectural chapel for Memorial Executive Package",
    highlights: [
      "Premier chapel",
      "Metal or hardwood casket",
      "Full escort and memorial keepsakes",
    ],
    fullInclusions: [
      "5-day exclusive booking of the Premier Executive Sanctuary Chapel",
      "Choice of Narra Heritage Hardwood or Pearl-White Steel Casket",
      "Full curated sanctuary floral architecture and tribute candle table",
      "Dedicated ceremonial escort team, family van, and full interment liturgy",
      "Engraved granite lawn marker or ceramic keepsake urn included",
      "Priority 24/7 concierge desk & complete digital memorial archive",
    ],
  },
];

export const CATALOG_PRODUCTS: readonly CatalogProduct[] = [
  {
    id: "classic-mahogany-casket",
    sku: "CSK-MAH-01",
    name: "Classic Mahogany Casket",
    category: "Caskets",
    material: "Hardwood",
    materialDetail: "Mahogany",
    dimensions: "200×70 cm",
    price: 38500,
    priceFormatted: "₱38,500.00",
    stock: 3,
    stockLabel: "Available – 3 in Stock",
    limited: false,
    engraving: true,
    image: "/images/catalog/classic-mahogany-casket.jpg",
    imageAlt: "Classic Mahogany Casket with brushed bronze hardware and cream lining",
    description:
      "Hand-finished solid mahogany hardwood with classic sculpted corners, brushed bronze swing handles, and soft cream pleated interior.",
  },
  {
    id: "white-metal-casket",
    sku: "CSK-MTL-02",
    name: "White Metal Casket",
    category: "Caskets",
    material: "Metal",
    materialDetail: "Steel",
    dimensions: "200×70 cm",
    price: 29500,
    priceFormatted: "₱29,500.00",
    stock: 5,
    stockLabel: "Available – 5 in Stock",
    limited: false,
    engraving: true,
    image: "/images/catalog/white-metal-casket.jpg",
    imageAlt: "Glossy pearl-white steel casket with brushed silver handles",
    description:
      "18-gauge protective steel finished in serene pearl white with brushed silver trim, gasketed seal, and satin pillow set.",
  },
  {
    id: "narra-heritage-casket",
    sku: "CSK-NAR-03",
    name: "Narra Heritage Casket",
    category: "Caskets",
    material: "Hardwood",
    materialDetail: "Narra",
    dimensions: "200×72 cm",
    price: 52000,
    priceFormatted: "₱52,000.00",
    stock: 1,
    stockLabel: "Limited – 1 Left",
    limited: true,
    engraving: true,
    image: "/images/catalog/narra-heritage-casket.jpg",
    imageAlt: "Handcrafted Narra Heritage hardwood casket in sunlit showroom",
    description:
      "Heirloom Philippine narra hardwood showcasing natural warm grain, carved perimeter beading, and antique bronze bars.",
  },
  {
    id: "marble-urn",
    sku: "URN-MRB-02",
    name: "Marble Urn",
    category: "Urns",
    material: "Marble",
    materialDetail: "Marble",
    dimensions: "3.5 L",
    price: 8200,
    priceFormatted: "₱8,200.00",
    stock: 4,
    stockLabel: "Available – 4 in Stock",
    limited: false,
    engraving: true,
    image: "/images/catalog/marble-urn.jpg",
    imageAlt: "Sculpted white Carrara marble cremation urn on pale stone",
    description:
      "Solid turned white marble urn featuring soft cool veining and a precision-fitted sealable lid suitable for columbarium or home remembrance.",
  },
  {
    id: "ceramic-urn",
    sku: "URN-CER-04",
    name: "Ceramic Urn",
    category: "Urns",
    material: "Marble",
    materialDetail: "Ceramic",
    dimensions: "3.5 L",
    price: 4800,
    priceFormatted: "₱4,800.00",
    stock: 11,
    stockLabel: "Available – 11 in Stock",
    limited: false,
    engraving: true,
    image: "/images/catalog/ceramic-urn.jpg",
    imageAlt: "Minimalist pearl-white and slate-blue matte ceramic memorial urn",
    description:
      "Artisan kiln-fired matte ceramic vessel glazed in serene pearl white and misty slate blue with fitted lid.",
  },
  {
    id: "granite-marker",
    sku: "GRV-GRN-01",
    name: "Granite Marker",
    category: "Gravestones & Plaques",
    material: "Granite",
    materialDetail: "Granite",
    dimensions: "60×40 cm",
    price: 9500,
    priceFormatted: "₱9,500.00",
    stock: 1,
    stockLabel: "Limited – 1 Left",
    limited: true,
    engraving: true,
    image: "/images/catalog/granite-marker.jpg",
    imageAlt: "Polished dark charcoal granite lawn memorial marker with white lily",
    description:
      "Weather-resistant mirror-polished charcoal granite lawn plaque with smooth beveled edges, ready for custom sandblasted inscription.",
  },
];

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const FIRST_14_INSTALLMENTS: InstallmentRow[] = [
  {
    installmentNo: 1,
    label: "#1 · Down payment",
    dueDate: "03 Feb 2026",
    amount: 6500,
    amountFormatted: "₱6,500.00",
    method: "Cash",
    status: "PAID",
    receiptNo: "EC-OR-2026-10314",
  },
  {
    installmentNo: 2,
    label: "#2",
    dueDate: "03 Mar 2026",
    amount: 2500,
    amountFormatted: "₱2,500.00",
    method: "QR Ph",
    status: "PAID",
    receiptNo: "EC-OR-2026-10328",
  },
  {
    installmentNo: 3,
    label: "#3",
    dueDate: "03 Apr 2026",
    amount: 2500,
    amountFormatted: "₱2,500.00",
    method: "Maya",
    status: "PAID",
    receiptNo: "EC-OR-2026-10342",
  },
  {
    installmentNo: 4,
    label: "#4",
    dueDate: "03 May 2026",
    amount: 2500,
    amountFormatted: "₱2,500.00",
    method: "GCash",
    status: "PAID",
    receiptNo: "EC-OR-2026-10356",
  },
  {
    installmentNo: 5,
    label: "#5",
    dueDate: "03 Jun 2026",
    amount: 2500,
    amountFormatted: "₱2,500.00",
    method: "Cash",
    status: "PAID",
    receiptNo: "EC-OR-2026-10370",
  },
  {
    installmentNo: 6,
    label: "#6",
    dueDate: "03 Jul 2026",
    amount: 2500,
    amountFormatted: "₱2,500.00",
    method: "QR Ph",
    status: "PAID",
    receiptNo: "EC-OR-2026-10384",
  },
  {
    installmentNo: 7,
    label: "#7",
    dueDate: "03 Aug 2026",
    amount: 2500,
    amountFormatted: "₱2,500.00",
    method: "Maya",
    status: "PAID",
    receiptNo: "EC-OR-2026-10398",
  },
  {
    installmentNo: 8,
    label: "#8",
    dueDate: "03 Sep 2026",
    amount: 2500,
    amountFormatted: "₱2,500.00",
    method: "GCash",
    status: "PAID",
    receiptNo: "EC-OR-2026-10412",
  },
  {
    installmentNo: 9,
    label: "#9",
    dueDate: "03 Oct 2026",
    amount: 2500,
    amountFormatted: "₱2,500.00",
    method: "Cash",
    status: "PAID",
    receiptNo: "EC-OR-2026-10426",
  },
  {
    installmentNo: 10,
    label: "#10",
    dueDate: "03 Nov 2026",
    amount: 2500,
    amountFormatted: "₱2,500.00",
    method: "QR Ph",
    status: "PAID",
    receiptNo: "EC-OR-2026-10440",
  },
  {
    installmentNo: 11,
    label: "#11",
    dueDate: "03 Dec 2026",
    amount: 2500,
    amountFormatted: "₱2,500.00",
    method: "Maya",
    status: "PAID",
    receiptNo: "EC-OR-2026-10454",
  },
  {
    installmentNo: 12,
    label: "#12",
    dueDate: "03 Jan 2027",
    amount: 3500,
    amountFormatted: "₱3,500.00",
    method: "—",
    status: "DUE IN 5 DAYS",
  },
  {
    installmentNo: 13,
    label: "#13",
    dueDate: "03 Feb 2027",
    amount: 2300,
    amountFormatted: "₱2,300.00",
    method: "—",
    status: "UPCOMING",
  },
  {
    installmentNo: 14,
    label: "#14",
    dueDate: "03 Mar 2027",
    amount: 2300,
    amountFormatted: "₱2,300.00",
    method: "—",
    status: "UPCOMING",
  },
];

// Generate remaining rows #15–#36 so total equals ₱90,000.00 cleanly
// Paid (#1–#11) = 6,500 + 10*2,500 = 31,500; #12 = 3,500; remaining 24 months (#13–#36) = 55,000
// #13–#35 = 23 months * 2,300 = 52,900; #36 final = 2,100 -> 52,900 + 2,100 = 55,000 -> Total = 90,000!
function buildAllInstallments(): InstallmentRow[] {
  const rows = [...FIRST_14_INSTALLMENTS];
  for (let i = 15; i <= 36; i++) {
    const monthOffset = i - 1; // #1 is Feb 2026 (index 1)
    const totalMonths = 1 + monthOffset;
    const year = 2026 + Math.floor(totalMonths / 12);
    const monthName = MONTHS[totalMonths % 12];
    const amt = i === 36 ? 2100 : 2300;
    rows.push({
      installmentNo: i,
      label: i === 36 ? "#36 · Final" : `#${i}`,
      dueDate: `03 ${monthName} ${year}`,
      amount: amt,
      amountFormatted: `₱${amt.toLocaleString("en-PH", { minimumFractionDigits: 2 })}`,
      method: "—",
      status: "UPCOMING",
    });
  }
  return rows;
}

export const PRE_NEED_INSTALLMENTS: readonly InstallmentRow[] =
  buildAllInstallments();
