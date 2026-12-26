import type { Category, Product, ProductVariant, WholesaleTier } from "@/types/store";
import { convertArabicDigits, normalizeArabic } from "./storeUtils";

const ARABIC_COLOR_HEX_MAP: Record<string, string> = {
  ذهبي: "#C9A26B",
  "ذهبي شامبين": "#C9A26B",
  شامبين: "#C9A26B",
  فضي: "#C0C5CE",
  وردي: "#C84B76",
  بينك: "#C84B76",
  "وردي مخملي": "#C84B76",
  روز: "#DF82A3",
  "روز جولد": "#D49B8E",
  اسود: "#1F191C",
  "اسود ناعم": "#1F191C",
  ابيض: "#FDF9FA",
  عاجي: "#FDF9FA",
  بيج: "#E6D5B8",
  كريمي: "#F5ECE0",
  احمر: "#C43E4B",
  بترولي: "#1F4E4A",
  زيتوني: "#6E8371",
  ازرق: "#3B6FA0",
  موف: "#8B649B",
  بني: "#7D523B",
};

const COLLECTION_ALIASES: Record<string, string> = {
  bestseller: "bestseller",
  bestsellers: "bestseller",
  "الاكثر طلبا": "bestseller",
  "الاكثر مبيعا": "bestseller",
  new: "new",
  "new-arrivals": "new",
  جديد: "new",
  "وصل حديثا": "new",
  offers: "offers",
  offer: "offers",
  عروض: "offers",
  "العروض والتوفير": "offers",
  خصم: "offers",
  gifts: "gifts",
  gift: "gifts",
  هدايا: "gifts",
  "ركن الهدايا": "gifts",
  wholesale: "wholesale",
  جمله: "wholesale",
  كميات: "wholesale",
  "الجمله والكميات": "wholesale",
};

const CATEGORY_DEFAULT_VISUAL: Record<string, string> = {
  accessories: "necklace",
  hair: "scrunchie",
  beauty: "lipoil",
  perfumes: "perfume",
  kids: "blocks",
  "watches-glasses": "watch",
  misc: "mirror",
  ramadan: "lantern",
  varieties: "giftbox",
};

/**
 * Normalizes a Google Sheets URL into a direct CSV download URL when possible.
 */
export function normalizeGoogleSheetCsvUrl(rawUrl: string): string {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) return "";

  if (!/^https?:\/\//i.test(trimmed)) return "";

  if (
    trimmed.includes("output=csv") ||
    trimmed.includes("format=csv") ||
    trimmed.includes("tqx=out:csv")
  ) {
    return trimmed;
  }

  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) {
    const gidMatch = trimmed.match(/[?#&]gid=([0-9]+)/);
    const gid = gidMatch?.[1] || "0";
    return `https://docs.google.com/spreadsheets/d/${match[1]}/export?format=csv&gid=${gid}`;
  }

  return trimmed;
}

/**
 * Normalizes a product image value from Google Sheets into a safe image src:
 * - Google Drive links (/file/d/ID, ?id=ID, thumbnail?id=ID) -> https://drive.google.com/thumbnail?id=FILE_ID&sz=w1200
 * - Full http(s) URLs -> returned as-is
 * - Plain filenames (e.g. "km-001.jpg") -> "/images/products/km-001.jpg"
 * - Unsafe protocols (javascript:, data:, etc.) -> null
 */
export function normalizeImageUrl(rawValue: string): string | null {
  const val = String(rawValue || "").trim();
  if (!val) return null;

  const lower = val.toLowerCase();
  if (
    lower.startsWith("javascript:") ||
    lower.startsWith("data:") ||
    lower.startsWith("vbscript:")
  ) {
    return null;
  }

  // Google Drive links:
  // https://drive.google.com/file/d/FILE_ID/view?usp=sharing
  // https://drive.google.com/open?id=FILE_ID
  // https://drive.google.com/uc?id=FILE_ID&export=view
  // https://drive.google.com/thumbnail?id=FILE_ID&sz=w1200
  const driveFileMatch = val.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveFileMatch?.[1]) {
    if (driveFileMatch[1] === "EXAMPLE_ID") return null;
    return `https://drive.google.com/thumbnail?id=${driveFileMatch[1]}&sz=w1200`;
  }

  const driveQueryMatch = val.match(
    /drive\.google\.com\/(?:open|uc|thumbnail)\?[^#]*[?&]?id=([a-zA-Z0-9_-]+)/
  );
  if (driveQueryMatch?.[1]) {
    if (driveQueryMatch[1] === "EXAMPLE_ID") return null;
    return `https://drive.google.com/thumbnail?id=${driveQueryMatch[1]}&sz=w1200`;
  }

  if (/^https?:\/\//i.test(val)) {
    return val;
  }

  if (val.startsWith("/")) {
    return val;
  }

  // Relative filename entered by store owner (e.g. "ring-1.webp" or "products/ring-1.webp")
  const cleanPath = val.replace(/^\.?\//, "").replace(/^images\/products\//, "");
  if (/^[a-zA-Z0-9._\-\/\u0600-\u06FF ]+$/.test(cleanPath)) {
    return `/images/products/${cleanPath}`;
  }

  return null;
}

export const resolveProductImageUrl = normalizeImageUrl;

/**
 * RFC-4180 compliant CSV parser handling quotes, commas inside quotes,
 * newlines inside quotes, and UTF-8 BOM.
 */
export function parseCsvRows(csvText: string): string[][] {
  const clean = csvText.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = "";
      i++;
    } else if (ch === "\n" || ch === "\r") {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    rows.push(row);
  }

  return rows.filter((r) => r.some((c) => c.length > 0));
}

export function parsePrice(raw: string): number | null {
  const digits = convertArabicDigits(raw)
    .replace(/[٬,]/g, "")
    .replace(/[^0-9.]/g, "");
  if (!digits) return null;
  const num = Number(digits);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

const parseNumberField = parsePrice;

function resolveCategoryId(rawCat: string, categories: Category[]): string {
  const norm = normalizeArabic(rawCat);
  if (!norm) return "varieties";

  const exactId = categories.find((c) => c.id.toLowerCase() === rawCat.trim().toLowerCase());
  if (exactId) return exactId.id;

  const exactName = categories.find((c) => normalizeArabic(c.name) === norm);
  if (exactName) return exactName.id;

  const byName = categories.find((c) => normalizeArabic(c.name).includes(norm));
  if (byName) return byName.id;

  if (norm.includes("متنوع")) return "varieties";
  if (norm.includes("اكسسوار") || norm.includes("سلاسل") || norm.includes("اساور")) return "accessories";
  if (norm.includes("توك") || norm.includes("شعر")) return "hair";
  if (norm.includes("تجميل") || norm.includes("مكياج") || norm.includes("عنايه")) return "beauty";
  if (norm.includes("برفان") || norm.includes("عطور") || norm.includes("سبلاش")) return "perfumes";
  if (norm.includes("اطفال") || norm.includes("العاب") || norm.includes("لعب")) return "kids";
  if (norm.includes("ساعات") || norm.includes("نظار")) return "watches-glasses";
  if (norm.includes("رمضان") || norm.includes("فانوس")) return "ramadan";
  if (norm.includes("خردوات")) return "misc";

  return "varieties";
}

function guessHexForColorName(colorName: string): string {
  const norm = normalizeArabic(colorName);
  for (const [key, hex] of Object.entries(ARABIC_COLOR_HEX_MAP)) {
    if (norm.includes(key)) return hex;
  }
  return "#C84B76";
}

function parseVariantsField(raw: string): ProductVariant[] {
  const val = String(raw || "").trim();
  if (!val) {
    return [{ id: "default", name: "الافتراضي", hex: "#C84B76", stock: 10 }];
  }

  // If the store owner typed only a stock number (e.g. "8")
  const pureNum = parseNumberField(val);
  if (pureNum !== null && /^[0-9٠-٩\s]+$/.test(val)) {
    return [
      {
        id: "default",
        name: "الافتراضي",
        hex: "#C84B76",
        stock: Math.floor(pureNum),
      },
    ];
  }

  const parts = val
    .split(/[|،,\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const variants: ProductVariant[] = parts.map((part, idx) => {
    const segments = part.split(":").map((s) => s.trim());
    const name = segments[0] || `لون ${idx + 1}`;

    let hex = "";
    let stock = 10;

    if (segments.length === 2) {
      if (/^#[0-9A-Fa-f]{6}$/.test(segments[1])) {
        hex = segments[1];
      } else {
        const sNum = parseNumberField(segments[1]);
        if (sNum !== null) stock = Math.floor(sNum);
      }
    } else if (segments.length >= 3) {
      if (/^#[0-9A-Fa-f]{6}$/.test(segments[1])) {
        hex = segments[1];
      }
      const sNum = parseNumberField(segments[2]);
      if (sNum !== null) stock = Math.floor(sNum);
    }

    if (!hex) {
      hex = guessHexForColorName(name);
    }

    return {
      id: `var-${idx + 1}`,
      name,
      hex,
      stock,
    };
  });

  return variants.length > 0
    ? variants
    : [{ id: "default", name: "الافتراضي", hex: "#C84B76", stock: 10 }];
}

function inferWholesaleUnitsAndLabel(rawLabel: string): { units: number; label: string } {
  const norm = normalizeArabic(rawLabel);
  const digitsMatch = convertArabicDigits(rawLabel).match(/([0-9]+)/);
  const explicitUnits = digitsMatch ? parseInt(digitsMatch[1], 10) : 0;

  if (norm.includes("ربع") && norm.includes("دست")) {
    const units = explicitUnits || 3;
    return { units, label: rawLabel.includes("قطع") ? rawLabel : `ربع دستة (${units} قطع)` };
  }
  if ((norm.includes("نص") || norm.includes("نصف")) && norm.includes("دست")) {
    const units = explicitUnits || 6;
    return { units, label: rawLabel.includes("قطع") ? rawLabel : `نص دستة (${units} قطع)` };
  }
  if (norm.includes("دست")) {
    const units = explicitUnits || 12;
    return { units, label: rawLabel.includes("قطع") ? rawLabel : `دستة كاملة (${units} قطع)` };
  }
  if (/^[0-9٠-٩\s]+$/.test(rawLabel.trim()) && explicitUnits > 0) {
    if (explicitUnits === 3) return { units: 3, label: "ربع دستة (3 قطع)" };
    if (explicitUnits === 6) return { units: 6, label: "نص دستة (6 قطع)" };
    if (explicitUnits === 12) return { units: 12, label: "دستة كاملة (12 قطعة)" };
    return { units: explicitUnits, label: `عبوة ${explicitUnits} قطع` };
  }

  return {
    units: explicitUnits > 1 ? explicitUnits : 3,
    label: rawLabel.trim(),
  };
}

function parseWholesaleTiers(raw: string): WholesaleTier[] {
  const val = String(raw || "").trim();
  if (!val) return [];

  const parts = val
    .split(/[|،,\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const tiers: WholesaleTier[] = [];
  parts.forEach((part, idx) => {
    const segments = part.split(/[:=]/).map((s) => s.trim()).filter(Boolean);
    if (segments.length === 2) {
      const price = parseNumberField(segments[1]);
      if (price !== null && price > 0) {
        const { units, label } = inferWholesaleUnitsAndLabel(segments[0]);
        tiers.push({
          id: `tier-${idx + 1}-${units}`,
          label,
          units,
          price,
        });
      }
    } else if (segments.length >= 3) {
      const unitsNum = parseNumberField(segments[1]);
      const price = parseNumberField(segments[2]);
      if (price !== null && price > 0) {
        const units = unitsNum && unitsNum >= 2 ? Math.floor(unitsNum) : inferWholesaleUnitsAndLabel(segments[0]).units;
        const label = segments[0].includes("قطع") ? segments[0] : `${segments[0]} (${units} قطع)`;
        tiers.push({
          id: `tier-${idx + 1}-${units}`,
          label,
          units,
          price,
        });
      }
    }
  });

  return tiers;
}

const POSITIONAL_COLUMN_KEYS = [
  "sku",
  "name",
  "category",
  "subCategory",
  "price",
  "oldPrice",
  "badge",
  "collections",
  "images",
  "variants",
  "shortDescription",
  "specs",
  "isActive",
  "wholesaleTiers",
  "saleMode",
] as const;

function mapHeaderKey(header: string, colIndex: number): string {
  const norm = normalizeArabic(header);
  const rawLower = header.trim().toLowerCase();

  if (["id", "product_id", "المعرف", "كود المنتج"].includes(rawLower) || norm === "كود المنتج" || norm === "المعرف") return "id";
  if (["sku", "code", "الكود", "رمز المنتج"].includes(rawLower) || norm === "الكود" || norm === "رمز المنتج") return "sku";
  if (["name", "title", "product_name"].includes(rawLower) || norm === "اسم المنتج" || norm === "الاسم") return "name";
  if (["category", "categoryid", "cat"].includes(rawLower) || norm === "القسم" || norm === "القسم الرئيسي") return "category";
  if (["subcategory", "subcategoryid", "sub"].includes(rawLower) || norm === "القسم الفرعي" || norm === "التصنيف الفرعي") return "subCategory";
  if (["price", "السعر"].includes(rawLower) || norm === "السعر" || norm === "سعر القطعه") return "price";
  if (["oldprice", "old_price", "compare_price"].includes(rawLower) || norm.includes("السعر القديم") || norm.includes("قبل الخصم")) return "oldPrice";
  if (["badge", "tag"].includes(rawLower) || norm === "الشاره") return "badge";
  if (["collections", "collection"].includes(rawLower) || norm === "المجموعات") return "collections";
  if (["images", "image", "img", "photo", "image_url"].includes(rawLower) || norm === "الصور" || norm === "الصوره" || norm === "اسم الصوره" || norm === "رابط الصوره") return "images";
  if (["variants", "colors", "stock", "qty"].includes(rawLower) || norm.includes("الالوان") || norm === "المخزون" || norm === "الكميه") return "variants";
  if (["wholesale", "wholesaletiers", "wholesale_tiers", "packs"].includes(rawLower) || norm.includes("الجمله") || norm.includes("باقات") || norm.includes("كميات")) return "wholesaleTiers";
  if (["salemode", "sale_mode"].includes(rawLower) || norm === "طريقه البيع" || norm === "نوع البيع") return "saleMode";
  if (["shortdescription", "short_description", "description", "desc"].includes(rawLower) || norm === "الوصف" || norm.includes("وصف")) return "shortDescription";
  if (["specs", "features"].includes(rawLower) || norm === "المواصفات") return "specs";
  if (["visualtype", "visual_type"].includes(rawLower) || norm.includes("نوع الرسم")) return "visualType";
  if (["related"].includes(rawLower) || norm.includes("مشابهه")) return "related";
  if (["isactive", "is_active", "active", "enabled"].includes(rawLower) || norm === "مفعل" || norm === "متاح") return "isActive";

  return POSITIONAL_COLUMN_KEYS[colIndex] || rawLower;
}

/**
 * Converts Google Sheets CSV text into sanitized Product[] objects.
 */
export function parseProductsFromCsv(
  csvText: string,
  categories: Category[]
): Product[] {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) return [];

  const headerKeys = rows[0].map((h, idx) => mapHeaderKey(h, idx));
  const products: Product[] = [];

  for (let i = 1; i < rows.length; i++) {
    const cells = rows[i];
    const rowObj: Record<string, string> = {};
    headerKeys.forEach((key, idx) => {
      rowObj[key] = (cells[idx] ?? "").trim();
    });

    const sku = (rowObj.sku || rowObj.id || "").trim();
    const name = (rowObj.name || "").trim();
    // Ignore empty / incomplete rows without both SKU and product name
    if (!sku || !name) continue;

    // Strict active check: only display rows explicitly set to "نعم"
    const rawActive = normalizeArabic(rowObj.isActive || "");
    if (rawActive !== "نعم") continue;

    const wholesaleTiers = parseWholesaleTiers(rowObj.wholesaleTiers || "");
    const rawPrice = parsePrice(rowObj.price || "");
    const price =
      rawPrice !== null && rawPrice > 0
        ? rawPrice
        : wholesaleTiers.length > 0
        ? wholesaleTiers[0].price
        : null;

    if (price === null || price <= 0) continue;

    const id = rowObj.id || sku;
    const category = resolveCategoryId(rowObj.category || "", categories);
    const catObj = categories.find((c) => c.id === category);
    const subCategory =
      rowObj.subCategory || catObj?.subCategories[0] || "منتجات متنوعة";

    const parsedOldPrice = parsePrice(rowObj.oldPrice || "");
    const oldPrice =
      parsedOldPrice !== null && parsedOldPrice > price ? parsedOldPrice : null;

    const rawCollections = (rowObj.collections || "")
      .split(/[|،,\n]+/)
      .map((s) => {
        const n = normalizeArabic(s);
        return COLLECTION_ALIASES[n] || COLLECTION_ALIASES[s.trim().toLowerCase()] || s.trim();
      })
      .filter(Boolean);

    if (wholesaleTiers.length > 0 && !rawCollections.includes("wholesale")) {
      rawCollections.push("wholesale");
    }

    const rawSaleMode = normalizeArabic(rowObj.saleMode || "");
    let saleMode: Product["saleMode"] = "retail";
    if (
      rawSaleMode === "جمله فقط" ||
      rawSaleMode === "جمله" ||
      rawSaleMode === "wholesale" ||
      ((rawPrice === null || rawPrice <= 0) && wholesaleTiers.length > 0)
    ) {
      saleMode = "wholesale";
    } else if (wholesaleTiers.length > 0 || rawSaleMode === "قطاعي وجمله") {
      saleMode = "both";
    }

    const images = (rowObj.images || "")
      .split(/[|،,\n]+/)
      .map(normalizeImageUrl)
      .filter((u): u is string => Boolean(u));

    const specs = (rowObj.specs || "")
      .split(/[|؛\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const related = (rowObj.related || "")
      .split(/[|،,\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const variants = parseVariantsField(rowObj.variants || "");
    const visualType =
      rowObj.visualType || CATEGORY_DEFAULT_VISUAL[category] || "giftbox";

    products.push({
      id,
      sku,
      name,
      category,
      subCategory,
      collections: rawCollections,
      price,
      oldPrice,
      badge: rowObj.badge || null,
      visualType,
      shortDescription:
        rowObj.shortDescription || `${name} من تشكيلة كذا ميزة المختارة بعناية.`,
      specs: specs.length > 0 ? specs : ["جودة مختارة بعناية من كذا ميزة"],
      variants,
      wholesaleTiers: wholesaleTiers.length > 0 ? wholesaleTiers : undefined,
      saleMode,
      related,
      isActive: true,
      images: images.length > 0 ? images : undefined,
    });
  }

  return products;
}
