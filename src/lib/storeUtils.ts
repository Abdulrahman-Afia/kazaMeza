import type { CartItem, Product, StoreData, WholesaleTier } from "@/types/store";

const memoryStorage: Record<string, unknown> = {};

export function safeStorageGet<T>(key: string, fallback: T): T {
  try {
    if (typeof window === "undefined") return fallback;
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return memoryStorage[key] !== undefined ? (memoryStorage[key] as T) : fallback;
  }
}

export function safeStorageSet<T>(key: string, value: T): void {
  memoryStorage[key] = value;
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Fallback to memoryStorage in private browsing or restricted In-App Browsers
  }
}

/**
 * Normalizes Arabic text for accurate search matching:
 * strips tashkeel, normalizes alef variants, taa marbuta, and alef maqsura.
 */
export function normalizeArabic(text: string): string {
  return String(text || "")
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .trim();
}

/**
 * Converts Eastern Arabic / Hindi digits (٠-٩) to Western ASCII digits (0-9).
 */
export function convertArabicDigits(str: string): string {
  const map: Record<string, string> = {
    "٠": "0",
    "١": "1",
    "٢": "2",
    "٣": "3",
    "٤": "4",
    "٥": "5",
    "٦": "6",
    "٧": "7",
    "٨": "8",
    "٩": "9",
  };
  return String(str || "")
    .replace(/[٠-٩]/g, (d) => map[d] ?? d)
    .replace(/\s+/g, "");
}

export function isValidEgyptianPhone(phone: string): boolean {
  return /^01[0125][0-9]{8}$/.test(phone);
}

export function getTotalStock(product: Product): number {
  return product.variants.reduce((sum, v) => sum + v.stock, 0);
}

export function getDiscountPercent(product: Product): number {
  if (!product.oldPrice || product.oldPrice <= product.price) return 0;
  return Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100);
}

export function hasWholesaleOptions(product: Product): boolean {
  return Boolean(product.wholesaleTiers && product.wholesaleTiers.length > 0);
}

export function resolveCartTier(
  product: Product,
  tierId?: string
): { tierId: string; label: string; units: number; unitPackPrice: number; isWholesale: boolean } {
  const tiers: WholesaleTier[] = product.wholesaleTiers || [];
  if (tierId && tierId !== "retail") {
    const matched = tiers.find((t) => t.id === tierId);
    if (matched) {
      return {
        tierId: matched.id,
        label: matched.label,
        units: matched.units,
        unitPackPrice: matched.price,
        isWholesale: true,
      };
    }
  }
  if (product.saleMode === "wholesale" && tiers.length > 0) {
    const first = tiers[0];
    return {
      tierId: first.id,
      label: first.label,
      units: first.units,
      unitPackPrice: first.price,
      isWholesale: true,
    };
  }
  return {
    tierId: "retail",
    label: "قطعة (قطاعي)",
    units: 1,
    unitPackPrice: product.price,
    isWholesale: false,
  };
}

export function cleanCartItems(rawCart: unknown, products: Product[]): CartItem[] {
  if (!Array.isArray(rawCart)) return [];
  return rawCart.reduce<CartItem[]>((acc, item) => {
    if (!item || typeof item !== "object") return acc;
    const rec = item as Record<string, unknown>;
    const prod = products.find((p) => p.id === rec.id && p.isActive !== false);
    if (!prod) return acc;
    const variant = prod.variants.find((v) => v.id === rec.variantId);
    if (!variant || variant.stock <= 0) return acc;

    const rawTierId = typeof rec.tierId === "string" ? rec.tierId : "retail";
    const resolvedTier = resolveCartTier(prod, rawTierId);

    const parsedQty =
      typeof rec.qty === "number"
        ? rec.qty
        : parseInt(String(rec.qty ?? "1"), 10);
    const maxPacks = resolvedTier.isWholesale
      ? Math.max(1, variant.stock)
      : variant.stock;
    const safeQty = Math.min(
      Math.max(1, Number.isNaN(parsedQty) ? 1 : parsedQty),
      maxPacks
    );

    acc.push({
      id: prod.id,
      variantId: variant.id,
      tierId: resolvedTier.tierId,
      qty: safeQty,
    });
    return acc;
  }, []);
}

export function calculateCartSubtotal(cart: CartItem[], products: Product[]): number {
  return cart.reduce((sum, item) => {
    const prod = products.find((p) => p.id === item.id);
    if (!prod) return sum;
    const tier = resolveCartTier(prod, item.tierId);
    return sum + tier.unitPackPrice * item.qty;
  }, 0);
}

export function getCartTotalUnits(cart: CartItem[], products: Product[]): number {
  return cart.reduce((sum, item) => {
    const prod = products.find((p) => p.id === item.id);
    if (!prod) return sum;
    const tier = resolveCartTier(prod, item.tierId);
    return sum + tier.units * item.qty;
  }, 0);
}

export function buildWhatsAppOrderMessage(params: {
  store: StoreData;
  cart: CartItem[];
  name: string;
  phone: string;
  gov: string;
  address: string;
  notes: string;
  giftWrapEnabled: boolean;
  giftMessage: string;
}): string {
  const { store, cart, name, phone, gov, address, notes, giftWrapEnabled, giftMessage } = params;
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const rand = Math.floor(1000 + Math.random() * 9000);
  const refId = `KM-${yy}${mm}${dd}-${rand}`;

  let hasWholesaleLine = false;
  const itemsToSend = cart.slice(0, store.config.maxWhatsAppItems);
  const lines = itemsToSend
    .map((item, idx) => {
      const p = store.products.find((prod) => prod.id === item.id);
      const v = p?.variants.find((variant) => variant.id === item.variantId);
      if (!p || !v) return "";
      const tier = resolveCartTier(p, item.tierId);
      const lineTotal = tier.unitPackPrice * item.qty;
      const totalUnits = tier.units * item.qty;
      if (tier.isWholesale || totalUnits >= 3) hasWholesaleLine = true;
      const tierLabel = tier.isWholesale
        ? ` | ${tier.label} × ${item.qty} (إجمالي ${totalUnits} قطعة)`
        : ` × ${item.qty}`;
      return `${idx + 1}. ${p.name} (${p.sku}) — ${v.name}${tierLabel} = ${lineTotal} ${store.config.currency}`;
    })
    .filter(Boolean);

  const subtotal = calculateCartSubtotal(cart, store.products);
  const totalPieces = getCartTotalUnits(cart, store.products);

  let msg = `${hasWholesaleLine ? "طلب جملة / كميات جديد" : "طلب جديد"} من متجر ${store.config.storeName} (${store.config.englishName})\n`;
  msg += `مرجع المحادثة: ${refId}\n`;
  msg += `الاسم: ${name}\n`;
  msg += `رقم الموبايل: ${phone}\n`;
  if (gov) msg += `المحافظة: ${gov}\n`;
  if (address) msg += `العنوان: ${address}\n`;
  if (notes) msg += `ملاحظات: ${notes}\n`;
  if (giftWrapEnabled) {
    msg += `🎁 الطلب هدية${giftMessage.trim() ? ` — رسالة الإهداء: ${giftMessage.trim()}` : ""}\n`;
  }
  msg += `------------------\nالمنتجات (إجمالي ${totalPieces} قطعة):\n${lines.join("\n")}\n`;
  if (cart.length > store.config.maxWhatsAppItems) {
    msg += `(... ومنتجات إضافية في السلة)\n`;
  }
  msg += `------------------\nالإجمالي المبدئي: ${subtotal} ${store.config.currency}\n`;
  msg += `برجاء تأكيد التوفر وتكلفة الشحن وموعد التوصيل.`;
  return msg;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
