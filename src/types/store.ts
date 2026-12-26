export interface ProductVariant {
  id: string;
  name: string;
  hex: string;
  stock: number;
}

export interface WholesaleTier {
  id: string;
  label: string;
  units: number;
  price: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  subCategory: string;
  collections: string[];
  price: number;
  oldPrice: number | null;
  badge: string | null;
  visualType: string;
  shortDescription: string;
  specs: string[];
  variants: ProductVariant[];
  wholesaleTiers?: WholesaleTier[];
  saleMode?: "retail" | "wholesale" | "both";
  related: string[];
  isActive: boolean;
  images?: string[];
}

export interface MiscTab {
  id: string;
  label: string;
  subs: string[];
}

export interface Category {
  id: string;
  name: string;
  iconName: string;
  seasonal?: boolean;
  /** صورة القسم (اختيارية): مسار من /public مثل /images/categories/hair.jpg أو رابط Google Drive */
  image?: string;
  miscTabs?: MiscTab[];
  subCategories: string[];
}

export interface PaletteToken {
  id: string;
  nameAr: string;
  nameEn: string;
  hex: string;
  cssVar: string;
  role: string;
  usage: string;
  isLight: boolean;
}

export interface GiftBudgetItem {
  maxBudget: number;
  tag: string;
  title: string;
  description: string;
}

export interface StoreData {
  config: {
    whatsappNumber: string;
    storeName: string;
    englishName: string;
    tagline: string;
    currency: string;
    seasonal: {
      ramadanActive: boolean;
    };
    googleSheets: {
      enabled: boolean;
      csvUrl: string;
      cacheSeconds: number;
      fallbackToLocalJson: boolean;
    };
    shippingNote: string;
    exchangeNote: string;
    showReviews: boolean;
    maxWhatsAppItems: number;
    upsellMaxPrice: number;
    copyrightYear: number;
  };
  brand: {
    announcement: string;
    heroEyebrow: string;
    heroTitle: string;
    heroDescription: string;
    heroPrimaryCta: string;
    heroSecondaryCta: string;
    heroHotspots: Array<{
      productId: string;
      label: string;
      price: number;
      position: { top?: string; bottom?: string; left?: string; right?: string };
    }>;
    trustPillars: Array<{
      id: string;
      icon: string;
      title: string;
      description: string;
    }>;
    orderSteps: Array<{
      step: number;
      title: string;
      description: string;
    }>;
    footerDescription: string;
  };
  palette: {
    title: string;
    subtitle: string;
    tokens: PaletteToken[];
  };
  governorates: string[];
  giftsByBudget: GiftBudgetItem[];
  collections: Array<{ id: string; label: string }>;
  bestsellerTabs: Array<{ id: string; label: string }>;
  categories: Category[];
  products: Product[];
}

export interface CartItem {
  id: string;
  variantId: string;
  tierId?: string;
  qty: number;
}

export interface FilterState {
  search: string;
  category: string;
  subCategory: string;
  miscTab: string;
  collection: string | null;
  maxBudget: number | null;
  sort: "default" | "price-asc" | "price-desc";
  inStockOnly: boolean;
}
