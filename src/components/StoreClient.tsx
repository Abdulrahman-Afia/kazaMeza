"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  ArrowLeft,
  ChevronLeft,
  Heart,
  Menu,
  MessageCircle,
  Search,
  ShoppingBag,
} from "lucide-react";
import type { FilterState, Product, StoreData } from "@/types/store";
import {
  calculateCartSubtotal,
  getTotalStock,
  hasWholesaleOptions,
  normalizeArabic,
  resolveCartTier,
} from "@/lib/storeUtils";
import {
  normalizeGoogleSheetCsvUrl,
  parseProductsFromCsv,
} from "@/lib/googleSheetsCatalog";
import {
  usePersistedCart,
  usePersistedFavorites,
} from "@/lib/useStorePersistence";
import { BrandLogoImage, CategoryIcon, TrustIcon } from "./Icons";
import { HeroFlatLayVisual } from "./ProductVisual";
import { ProductCard } from "./ProductCard";
import { ProductModal } from "./ProductModal";
import { CartDrawer } from "./CartDrawer";
import { FavoritesDrawer } from "./FavoritesDrawer";
import { MobileNavDrawer } from "./MobileNavDrawer";
import { MobileCartBar } from "./MobileCartBar";
import { ProductSkeletonGrid } from "./ProductSkeleton";
import { flyToCart, spawnBurstAtLastClick, trackLastClick } from "@/lib/burst";
import { CartFab } from "./CartFab";
import { CategoryImage } from "./CategoryImage";

type ActiveOverlay = "none" | "mobileNav" | "favorites" | "cart" | "product";

const INITIAL_FILTERS: FilterState = {
  search: "",
  category: "all",
  subCategory: "all",
  miscTab: "personal",
  collection: null,
  maxBudget: null,
  sort: "default",
  inStockOnly: false,
};

function getSheetCsvUrl(store: StoreData): string {
  const envUrl = process.env.NEXT_PUBLIC_PRODUCTS_SHEET_CSV_URL || "";
  const configuredUrl = store.config.googleSheets?.enabled
    ? store.config.googleSheets.csvUrl
    : "";
  return normalizeGoogleSheetCsvUrl(envUrl || configuredUrl);
}

export function StoreClient({ store }: { store: StoreData }) {
  const [sheetProducts, setSheetProducts] = useState<Product[] | null>(null);
  // true لحد ما الشيت يخلّص تحميل (بنعرض هيكل تحميل بدل منتجات store.json التجريبية)
  const [sheetLoading, setSheetLoading] = useState<boolean>(() =>
    Boolean(getSheetCsvUrl(store))
  );
  const showSkeleton = sheetLoading && !sheetProducts;

  const liveStore = useMemo<StoreData>(
    () => (sheetProducts ? { ...store, products: sheetProducts } : store),
    [store, sheetProducts]
  );

  const [cart, setCart] = usePersistedCart(liveStore.products);
  const [favorites, setFavorites] = usePersistedFavorites(liveStore.products);
  const [cartStep, setCartStep] = useState<1 | 2 | 3>(1);
  const [giftWrapEnabled, setGiftWrapEnabled] = useState(false);
  const [giftMessage, setGiftMessage] = useState("");

  const [bestsellerCat, setBestsellerCat] = useState("all");
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);

  const [activeOverlay, setActiveOverlay] = useState<ActiveOverlay>("none");
  const [activeProductId, setActiveProductId] = useState<string | null>(null);
  const [megaOpen, setMegaOpen] = useState(false);
  const [cartBadgePop, setCartBadgePop] = useState(false);
  // بيزيد مع كل إضافة للسلة عشان حركة السلة تتكرر كل مرة
  const [cartBump, setCartBump] = useState(0);

  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    showCartLink: boolean;
  }>({ visible: false, message: "", showCartLink: false });

  const searchInputRef = useRef<HTMLInputElement>(null);
  const catalogRef = useRef<HTMLElement>(null);
  const megaRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Live Google Sheets sync with lightweight session cache (fallback to store.json on error)
  useEffect(() => {
    const envUrl = process.env.NEXT_PUBLIC_PRODUCTS_SHEET_CSV_URL || "";
    const configuredUrl = store.config.googleSheets?.enabled
      ? store.config.googleSheets.csvUrl
      : "";
    const rawUrl = envUrl || configuredUrl;
    const csvUrl = normalizeGoogleSheetCsvUrl(rawUrl);

    if (!csvUrl) return;

    const cacheKey = "km_sheet_cache_v1";
    const cacheTtlMs = (store.config.googleSheets?.cacheSeconds ?? 300) * 1000;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    let cancelled = false;

    const syncFromSheet = async () => {
      try {
        const cachedRaw = window.sessionStorage.getItem(cacheKey);
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw) as {
            url: string;
            ts: number;
            products: Product[];
          };
          if (
            cached.url === csvUrl &&
            Array.isArray(cached.products) &&
            cached.products.length > 0
          ) {
            setSheetProducts(cached.products);
            if (Date.now() - cached.ts < cacheTtlMs) {
              clearTimeout(timeoutId);
              setSheetLoading(false);
              return;
            }
          }
        }
      } catch {
        // Ignore sessionStorage restrictions
      }

      try {
        const res = await fetch(csvUrl, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const csvText = await res.text();
        const parsed = parseProductsFromCsv(csvText, store.categories);
        if (parsed.length > 0) {
          setSheetProducts(parsed);
          try {
            window.sessionStorage.setItem(
              cacheKey,
              JSON.stringify({ url: csvUrl, ts: Date.now(), products: parsed })
            );
          } catch {
            // Ignore sessionStorage quota/private mode errors
          }
        }
      } catch {
        // Fallback smoothly to store.json products if sheet fetch fails
      } finally {
        clearTimeout(timeoutId);
        if (!cancelled) setSheetLoading(false);
      }
    };

    void syncFromSheet();

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [store.config.googleSheets, store.categories]);

  // تتبّع مكان آخر ضغطة عشان تأثير الإضافة للسلة يطلع منها
  useEffect(() => trackLastClick(), []);

  // Body scroll lock & Escape key
  useEffect(() => {
    document.body.style.overflow = activeOverlay !== "none" ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [activeOverlay]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveOverlay("none");
        setMegaOpen(false);
      }
    };
    const onDocClick = (e: MouseEvent) => {
      if (megaRef.current && !megaRef.current.contains(e.target as Node)) {
        setMegaOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("click", onDocClick);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("click", onDocClick);
    };
  }, []);

  const activeProducts = useMemo(
    () => liveStore.products.filter((p) => p.isActive !== false),
    [liveStore.products]
  );

  const visibleCategories = useMemo(
    () =>
      liveStore.categories
        .filter((c) => !c.seasonal || liveStore.config.seasonal.ramadanActive)
        .map((cat) => {
          const liveSubs = Array.from(
            new Set(
              activeProducts
                .filter((p) => p.category === cat.id)
                .map((p) => p.subCategory)
                .filter(Boolean)
            )
          );
          if (liveSubs.length === 0) return cat;
          const mergedSubs = Array.from(new Set([...liveSubs]));
          return { ...cat, subCategories: mergedSubs };
        }),
    [liveStore.categories, liveStore.config.seasonal.ramadanActive, activeProducts]
  );

  const bestsellerProducts = useMemo(() => {
    const base =
      bestsellerCat === "all"
        ? activeProducts.filter((p) => p.collections.includes("bestseller"))
        : activeProducts.filter((p) => p.category === bestsellerCat);
    return base.slice(0, 4);
  }, [activeProducts, bestsellerCat]);

  const filteredCatalog = useMemo(() => {
    const q = normalizeArabic(filters.search);
    const list = activeProducts.filter((p) => {
      if (!liveStore.config.seasonal.ramadanActive && p.category === "ramadan") {
        return false;
      }
      if (filters.category !== "all" && p.category !== filters.category) {
        return false;
      }
      if (filters.subCategory !== "all" && p.subCategory !== filters.subCategory) {
        return false;
      }
      if (filters.collection) {
        if (filters.collection === "offers") {
          if (!p.oldPrice || p.oldPrice <= p.price) return false;
        } else if (filters.collection === "wholesale") {
          if (!p.collections.includes("wholesale") && !hasWholesaleOptions(p)) {
            return false;
          }
        } else if (!p.collections.includes(filters.collection)) {
          return false;
        }
      }
      if (filters.maxBudget && p.price > filters.maxBudget) return false;
      if (filters.inStockOnly && getTotalStock(p) <= 0) return false;
      if (q) {
        const hay = normalizeArabic(
          `${p.name} ${p.subCategory} ${p.shortDescription} ${p.sku}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (filters.sort === "price-asc") {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (filters.sort === "price-desc") {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [activeProducts, filters, liveStore.config.seasonal.ramadanActive]);

  const selectedCategoryObj = visibleCategories.find(
    (c) => c.id === filters.category
  );

  const subCategoryList = useMemo(() => {
    if (!selectedCategoryObj) return [];
    const liveSubsForCat = Array.from(
      new Set(
        activeProducts
          .filter((p) => p.category === selectedCategoryObj.id)
          .map((p) => p.subCategory)
          .filter(Boolean)
      )
    );
    if (selectedCategoryObj.id === "misc" && selectedCategoryObj.miscTabs) {
      const activeTab =
        selectedCategoryObj.miscTabs.find((t) => t.id === filters.miscTab) ||
        selectedCategoryObj.miscTabs[0];
      if (liveSubsForCat.length > 0) {
        const matchedTabSubs = activeTab.subs.filter((s) =>
          liveSubsForCat.includes(s)
        );
        return matchedTabSubs.length > 0 ? matchedTabSubs : liveSubsForCat;
      }
      return activeTab.subs;
    }
    return liveSubsForCat.length > 0
      ? liveSubsForCat
      : selectedCategoryObj.subCategories;
  }, [selectedCategoryObj, filters.miscTab, activeProducts]);

  const activeFilterParts = useMemo(() => {
    const parts: string[] = [];
    if (filters.collection) {
      const colObj = liveStore.collections.find((c) => c.id === filters.collection);
      parts.push(colObj ? colObj.label : filters.collection);
    }
    if (filters.maxBudget) {
      parts.push(`تحت ${filters.maxBudget} ${liveStore.config.currency}`);
    }
    if (filters.category !== "all" && selectedCategoryObj) {
      parts.push(selectedCategoryObj.name);
    }
    if (filters.subCategory !== "all") {
      parts.push(filters.subCategory);
    }
    return parts;
  }, [
    filters.collection,
    filters.maxBudget,
    filters.category,
    filters.subCategory,
    selectedCategoryObj,
    liveStore.collections,
    liveStore.config.currency,
  ]);

  const activeModalProduct: Product | null = useMemo(
    () =>
      activeOverlay === "product" && activeProductId
        ? activeProducts.find((p) => p.id === activeProductId) ?? null
        : null,
    [activeOverlay, activeProductId, activeProducts]
  );

  const cartItemCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => calculateCartSubtotal(cart, liveStore.products),
    [cart, liveStore.products]
  );

  const showToast = (message: string, showCartLink = false) => {
    setToast({ visible: true, message, showCartLink });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 2800);
  };

  const triggerCartPop = () => {
    setCartBadgePop(false);
    requestAnimationFrame(() => setCartBadgePop(true));
    setTimeout(() => setCartBadgePop(false), 300);
  };

  const addToCart = (
    productId: string,
    variantId: string,
    qty = 1,
    showToastMsg = true,
    tierId = "retail"
  ) => {
    const prod = activeProducts.find((p) => p.id === productId);
    if (!prod) return;
    const variant =
      prod.variants.find((v) => v.id === variantId) ||
      prod.variants.find((v) => v.stock > 0);
    if (!variant || variant.stock <= 0) return;

    const resolvedTier = resolveCartTier(prod, tierId);
    const maxPacks = resolvedTier.isWholesale
      ? Math.max(10, variant.stock)
      : variant.stock;

    const existing = cart.find(
      (c) =>
        c.id === prod.id &&
        c.variantId === variant.id &&
        (c.tierId || "retail") === resolvedTier.tierId
    );
    if (existing && existing.qty >= maxPacks) {
      showToast(`الحد الأقصى المتاح من هذا الخيار هو ${maxPacks}`, false);
      return;
    }

    setCart((prev) => {
      const idx = prev.findIndex(
        (c) =>
          c.id === prod.id &&
          c.variantId === variant.id &&
          (c.tierId || "retail") === resolvedTier.tierId
      );
      if (idx > -1) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          qty: Math.min(next[idx].qty + qty, maxPacks),
        };
        return next;
      }
      return [
        ...prev,
        {
          id: prod.id,
          variantId: variant.id,
          tierId: resolvedTier.tierId,
          qty: Math.min(qty, maxPacks),
        },
      ];
    });

    triggerCartPop();
    spawnBurstAtLastClick();
    flyToCart(() => setCartBump((n) => n + 1));
    if (showToastMsg) {
      showToast("تمت الإضافة للسلة بنجاح", true);
    }
  };

  const updateCartQty = (
    productId: string,
    variantId: string,
    delta: number,
    tierId = "retail"
  ) => {
    const prod = activeProducts.find((p) => p.id === productId);
    const variant = prod?.variants.find((v) => v.id === variantId);
    if (!prod || !variant) return;

    const resolvedTier = resolveCartTier(prod, tierId);
    const maxPacks = resolvedTier.isWholesale
      ? Math.max(10, variant.stock)
      : variant.stock;

    setCart((prev) => {
      const idx = prev.findIndex(
        (c) =>
          c.id === productId &&
          c.variantId === variantId &&
          (c.tierId || "retail") === resolvedTier.tierId
      );
      if (idx === -1) return prev;
      const nextQty = prev[idx].qty + delta;
      if (nextQty <= 0) {
        return prev.filter((_, i) => i !== idx);
      }
      const next = [...prev];
      next[idx] = { ...next[idx], qty: Math.min(nextQty, maxPacks) };
      return next;
    });
  };

  const toggleFavorite = (productId: string) => {
    setFavorites((prev) => {
      const exists = prev.includes(productId);
      showToast(
        exists ? "تمت الإزالة من المفضلة" : "تمت الإضافة للمفضلة ♥",
        false
      );
      return exists
        ? prev.filter((id) => id !== productId)
        : [...prev, productId];
    });
  };

  const scrollToCatalog = () => {
    catalogRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const applyQuickFilter = (opts: {
    category?: string;
    subCategory?: string;
    collection?: string | null;
    maxBudget?: number | null;
  }) => {
    setFilters((prev) => ({
      ...prev,
      category: opts.category ?? "all",
      subCategory: opts.subCategory ?? "all",
      collection: opts.collection ?? null,
      maxBudget: opts.maxBudget ?? null,
    }));
    setActiveOverlay("none");
    setMegaOpen(false);
    scrollToCatalog();
  };

  const openProductModal = (productId: string) => {
    setActiveProductId(productId);
    setActiveOverlay("product");
    setMegaOpen(false);
  };

  const waGeneralLink = `https://wa.me/${
    liveStore.config.whatsappNumber
  }?text=${encodeURIComponent(
    `مرحباً ${liveStore.config.storeName}، عندي استفسار عن المنتجات ✨`
  )}`;

  return (
    <>
      {/* 1. شريط الإعلانات العلوي */}
      <div className="announcement-bar">{liveStore.brand.announcement}</div>

      {/* 2. الهيدر الثابت (Sticky Header) */}
      <header className="site-header">
        <div className="container header-inner">
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setActiveOverlay("mobileNav")}
              aria-label="فتح القائمة"
            >
              <Menu size={22} strokeWidth={1.75} />
            </button>

            <a href="#top" className="brand-link">
              <span className="brand-seal">
                <BrandLogoImage alt={liveStore.config.storeName} size={44} />
              </span>
              <span className="brand-text">
                <span className="brand-name">{liveStore.config.storeName}</span>
                <span className="brand-sub">{liveStore.config.tagline}</span>
              </span>
            </a>
          </div>

          {/* قائمة الديسكتوب + Mega Menu */}
          <nav className="desktop-nav" aria-label="التنقل الرئيسي">
            <a href="#top" className="nav-link active">
              الرئيسية
            </a>

            <div
              className={`mega-wrapper ${megaOpen ? "open" : ""}`}
              ref={megaRef}
            >
              <button
                type="button"
                className="nav-link"
                aria-expanded={megaOpen}
                onClick={(e) => {
                  e.stopPropagation();
                  setMegaOpen((o) => !o);
                }}
              >
                <span>الأقسام</span>
                <ChevronDown size={16} strokeWidth={1.75} />
              </button>

              <div className="mega-menu" role="menu">
                {visibleCategories.map((cat) => (
                  <div key={cat.id}>
                    <button
                      type="button"
                      className="mega-col-title"
                      onClick={() =>
                        applyQuickFilter({ category: cat.id, subCategory: "all" })
                      }
                    >
                      {cat.name}
                    </button>
                    <ul className="mega-sub-list">
                      {cat.subCategories.slice(0, 6).map((sub) => (
                        <li key={sub}>
                          <button
                            type="button"
                            className="mega-sub-btn"
                            onClick={() =>
                              applyQuickFilter({
                                category: cat.id,
                                subCategory: sub,
                              })
                            }
                          >
                            {sub}
                          </button>
                        </li>
                      ))}
                      {cat.subCategories.length > 6 && (
                        <li>
                          <button
                            type="button"
                            className="mega-sub-btn"
                            style={{ color: "var(--primary-dark)", fontWeight: 600 }}
                            onClick={() =>
                              applyQuickFilter({
                                category: cat.id,
                                subCategory: "all",
                              })
                            }
                          >
                            + عرض الكل ({cat.subCategories.length})
                          </button>
                        </li>
                      )}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="nav-link"
              onClick={() => applyQuickFilter({ collection: "gifts" })}
            >
              ركن الهدايا
            </button>
            <button
              type="button"
              className="nav-link"
              onClick={() => applyQuickFilter({ collection: "offers" })}
            >
              العروض
            </button>
            <button
              type="button"
              className="nav-link"
              onClick={() => applyQuickFilter({ collection: "wholesale" })}
            >
              الجملة والكميات
            </button>
            {liveStore.config.seasonal.ramadanActive && (
              <button
                type="button"
                className="nav-link ramadan-link"
                onClick={() => applyQuickFilter({ category: "ramadan" })}
              >
                شغل رمضان 🌙
              </button>
            )}
            <a href="#how-to-order" className="nav-link">
              كيف أطلب؟
            </a>
          </nav>

          {/* أيقونات البحث والمفضلة والسلة */}
          <div className="header-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={() => {
                scrollToCatalog();
                setTimeout(() => searchInputRef.current?.focus(), 350);
              }}
              aria-label="بحث في المنتجات"
            >
              <Search size={21} strokeWidth={1.75} />
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={() => setActiveOverlay("favorites")}
              aria-label="المفضلة"
            >
              <Heart size={21} strokeWidth={1.75} />
              {favorites.length > 0 && (
                <span className="badge-count ink">{favorites.length}</span>
              )}
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={() => {
                if (cartStep === 3 && cart.length > 0) setCartStep(1);
                setActiveOverlay("cart");
              }}
              aria-label="سلة التسوق"
            >
              <ShoppingBag size={21} strokeWidth={1.75} />
              {cartItemCount > 0 && (
                <span
                  className={`badge-count ${cartBadgePop ? "pop-anim" : ""}`}
                >
                  {cartItemCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* 3. القسم الترحيبي (Asymmetric Editorial Bento Hero) */}
        <section className="hero-section">
          <div className="container hero-grid">
            <div className="hero-visual-card">
              <HeroFlatLayVisual />

              {liveStore.brand.heroHotspots.map((spot) => (
                <button
                  key={spot.productId}
                  type="button"
                  className="hotspot-chip"
                  style={spot.position}
                  onClick={() => openProductModal(spot.productId)}
                >
                  <span className="hotspot-dot" />
                  <span>{spot.label}</span>
                  <span className="hotspot-price num">
                    {spot.price} {liveStore.config.currency}
                  </span>
                </button>
              ))}
            </div>

            <div className="hero-content">
              <span className="hero-eyebrow">{liveStore.brand.heroEyebrow}</span>
              <h1 className="hero-title">{liveStore.brand.heroTitle}</h1>
              <p className="hero-desc">{liveStore.brand.heroDescription}</p>
              <div className="hero-ctas">
                <a href="#catalog" className="btn btn-primary">
                  {liveStore.brand.heroPrimaryCta}
                </a>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => applyQuickFilter({ collection: "gifts" })}
                >
                  {liveStore.brand.heroSecondaryCta}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 4. الأقسام الثمانية الرئيسية */}
        <section className="section section-alt" id="categories">
          <div className="container">
            <div className="section-head">
              <div>
                <h2 className="section-title">تسوّقي حسب القسم</h2>
                <p className="section-subtitle">
                  كل الأقسام في مكان واحد — اضغطي على أي قسم لعرض تصنيفاته الفرعية
                </p>
              </div>
            </div>

            <div className="categories-track">
              {visibleCategories.map((cat) => {
                const count = activeProducts.filter(
                  (p) => p.category === cat.id
                ).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    className={`cat-card ${
                      filters.category === cat.id ? "active" : ""
                    }`}
                    onClick={() =>
                      applyQuickFilter({ category: cat.id, subCategory: "all" })
                    }
                  >
                    <span className="cat-media" aria-hidden="true">
                      <span className="cat-media-fallback">
                        <CategoryIcon iconName={cat.iconName} size={56} />
                      </span>
                      {cat.image && <CategoryImage src={cat.image} />}
                    </span>
                    {cat.seasonal && <span className="cat-sticker">موسمي</span>}
                    <span className="cat-label">
                      <span className="cat-icon-box">
                        <CategoryIcon iconName={cat.iconName} size={20} />
                      </span>
                      <span className="cat-text">
                        <span className="cat-name">{cat.name}</span>
                        <span className="cat-count">
                          <span className="num">{count}</span> منتج
                        </span>
                      </span>
                      <span className="cat-go" aria-hidden="true">
                        <ArrowLeft size={18} strokeWidth={2.2} />
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. الأكثر طلباً */}
        <section className="section" id="bestsellers">
          <div className="container">
            <div className="section-head">
              <div>
                <h2 className="section-title">الأكثر طلباً</h2>
                <p className="section-subtitle">
                  القطع اللي عميلاتنا بيختاروها دايماً
                </p>
              </div>
              <div className="chips-row">
                {liveStore.bestsellerTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className={`chip-btn ${
                      bestsellerCat === tab.id ? "active" : ""
                    }`}
                    onClick={() => setBestsellerCat(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {showSkeleton ? (
              <ProductSkeletonGrid count={4} />
            ) : (
            <div className="products-grid">
              {bestsellerProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  currency={liveStore.config.currency}
                  whatsappNumber={liveStore.config.whatsappNumber}
                  cart={cart}
                  isFavorite={favorites.includes(product.id)}
                  onOpenProduct={openProductModal}
                  onToggleFavorite={toggleFavorite}
                  onAddSingle={(pid, vid, tid) => addToCart(pid, vid, 1, true, tid)}
                  onUpdateQty={updateCartQty}
                />
              ))}
            </div>
            )}
          </div>
        </section>

        {/* 6. هدايا حسب الميزانية */}
        <section className="section section-alt" id="gifts-budget">
          <div className="container">
            <div className="section-head">
              <div>
                <h2 className="section-title">هدايا حسب الميزانية</h2>
                <p className="section-subtitle">
                  محتارة تجيبي إيه؟ اختاري الميزانية المناسبة وشوفي أجمل الاختيارات
                </p>
              </div>
            </div>

            <div className="budget-grid">
              {liveStore.giftsByBudget.map((item) => (
                <button
                  key={item.maxBudget}
                  type="button"
                  className="budget-card"
                  onClick={() =>
                    applyQuickFilter({ maxBudget: item.maxBudget })
                  }
                >
                  <div>
                    <span className="budget-tag">{item.tag}</span>
                    <div className="budget-title">
                      هدايا تحت{" "}
                      <span className="num">{item.maxBudget}</span>{" "}
                      {liveStore.config.currency}
                    </div>
                    <p className="budget-desc">{item.description}</p>
                  </div>
                  <ChevronLeft
                    size={22}
                    strokeWidth={1.75}
                    color="var(--primary)"
                  />
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 7. الكتالوج التفاعلي الكامل والبحث بتطبيع العربية */}
        <section className="section" id="catalog" ref={catalogRef}>
          <div className="container">
            <div className="section-head">
              <div>
                <h2 className="section-title">كل المنتجات</h2>
                <p className="section-subtitle">
                  {showSkeleton
                    ? "جارٍ تحميل المنتجات..."
                    : `تم العثور على ${filteredCatalog.length} منتج`}
                </p>
              </div>
              <div className="chips-row">
                {liveStore.collections
                  .filter((c) => c.id !== "bestseller")
                  .map((col) => (
                    <button
                      key={col.id}
                      type="button"
                      className={`chip-btn ${
                        filters.collection === col.id ? "active" : ""
                      }`}
                      onClick={() =>
                        applyQuickFilter({
                          collection:
                            filters.collection === col.id ? null : col.id,
                        })
                      }
                    >
                      {col.label}
                    </button>
                  ))}
              </div>
            </div>

            <div className="filter-toolbar">
              <div className="filter-top-row">
                <div className="search-box">
                  <Search
                    size={18}
                    strokeWidth={1.75}
                    className="search-box-icon"
                  />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={filters.search}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, search: e.target.value }))
                    }
                    placeholder="ابحثي باسم المنتج أو القسم (مثال: اساور، برفان، فانوس...)"
                    aria-label="بحث في المنتجات"
                  />
                </div>

                <select
                  className="filter-select"
                  value={filters.sort}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      sort: e.target.value as FilterState["sort"],
                    }))
                  }
                  aria-label="ترتيب المنتجات"
                >
                  <option value="default">الترتيب: الافتراضي</option>
                  <option value="price-asc">السعر: من الأقل للأعلى</option>
                  <option value="price-desc">السعر: من الأعلى للأقل</option>
                </select>

                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={filters.inStockOnly}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        inStockOnly: e.target.checked,
                      }))
                    }
                  />
                  <span>المتوفر فقط</span>
                </label>
              </div>

              {/* شريط الأقسام الرئيسية */}
              <div className="chips-row">
                <button
                  type="button"
                  className={`chip-btn ${
                    filters.category === "all" ? "active" : ""
                  }`}
                  onClick={() =>
                    setFilters((prev) => ({
                      ...prev,
                      category: "all",
                      subCategory: "all",
                    }))
                  }
                >
                  كل الأقسام
                </button>
                {visibleCategories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`chip-btn ${
                      filters.category === c.id ? "active" : ""
                    }`}
                    onClick={() =>
                      setFilters((prev) => ({
                        ...prev,
                        category: c.id,
                        subCategory: "all",
                      }))
                    }
                  >
                    {c.name}
                  </button>
                ))}
              </div>

              {/* شريط تبويبات الخردوات */}
              {selectedCategoryObj?.id === "misc" &&
                selectedCategoryObj.miscTabs && (
                  <div className="misc-tabs-row">
                    {selectedCategoryObj.miscTabs.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        className={`misc-tab-btn ${
                          filters.miscTab === t.id ? "active" : ""
                        }`}
                        onClick={() =>
                          setFilters((prev) => ({
                            ...prev,
                            miscTab: t.id,
                            subCategory: "all",
                          }))
                        }
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                )}

              {/* شريط التصنيفات الفرعية */}
              {selectedCategoryObj && (
                <div className="chips-row">
                  <button
                    type="button"
                    className={`chip-btn ${
                      filters.subCategory === "all" ? "active" : ""
                    }`}
                    onClick={() =>
                      setFilters((prev) => ({ ...prev, subCategory: "all" }))
                    }
                  >
                    الكل
                  </button>
                  {subCategoryList.map((sub) => (
                    <button
                      key={sub}
                      type="button"
                      className={`chip-btn ${
                        filters.subCategory === sub ? "active" : ""
                      }`}
                      onClick={() =>
                        setFilters((prev) => ({ ...prev, subCategory: sub }))
                      }
                    >
                      {sub}
                    </button>
                  ))}
                </div>
              )}

              {/* بانر الفلتر النشط */}
              {activeFilterParts.length > 0 && (
                <div className="active-filter-banner">
                  <span>الفلاتر المفعّلة: {activeFilterParts.join(" • ")}</span>
                  <button
                    type="button"
                    className="btn btn-sm btn-ghost"
                    onClick={() => setFilters(INITIAL_FILTERS)}
                  >
                    مسح الفلاتر
                  </button>
                </div>
              )}
            </div>

            {showSkeleton ? (
              <ProductSkeletonGrid count={8} />
            ) : filteredCatalog.length === 0 ? (
              <div className="empty-state">
                <p style={{ fontWeight: 700, color: "var(--ink)" }}>
                  لم نعثر على منتجات مطابقة للبحث
                </p>
                <p style={{ fontSize: "13.5px", color: "var(--text-muted)" }}>
                  جربي كلمة بحث أخرى أو امسحي الفلاتر لتصفح كل المنتجات.
                </p>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setFilters(INITIAL_FILTERS)}
                >
                  عرض كل المنتجات
                </button>
              </div>
            ) : (
              <div className="products-grid">
                {filteredCatalog.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    currency={liveStore.config.currency}
                    whatsappNumber={liveStore.config.whatsappNumber}
                    cart={cart}
                    isFavorite={favorites.includes(product.id)}
                    onOpenProduct={openProductModal}
                    onToggleFavorite={toggleFavorite}
                    onAddSingle={(pid, vid, tid) => addToCart(pid, vid, 1, true, tid)}
                    onUpdateQty={updateCartQty}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 8. لماذا كذا ميزة؟ */}
        <section className="section section-alt">
          <div className="container">
            <div className="section-head">
              <div>
                <h2 className="section-title">ليه تختاري كذا ميزة؟</h2>
                <p className="section-subtitle">
                  تجربة تسوق بسيطة، واضحة، ومريحة من أول نظرة
                </p>
              </div>
            </div>

            <div className="trust-grid">
              {liveStore.brand.trustPillars.map((pillar) => (
                <div key={pillar.id} className="trust-card">
                  <span className="trust-icon">
                    <TrustIcon iconName={pillar.icon} size={22} />
                  </span>
                  <h3 className="trust-title">{pillar.title}</h3>
                  <p className="trust-desc">{pillar.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 9. كيف تطلبين؟ */}
        <section className="section" id="how-to-order">
          <div className="container">
            <div className="section-head">
              <div>
                <h2 className="section-title">إزاي تطلبي في 3 خطوات؟</h2>
                <p className="section-subtitle">
                  لا يوجد دفع أونلاين أو تسجيل حساب — التأكيد مباشرة على واتساب
                </p>
              </div>
            </div>

            <div className="steps-grid">
              {liveStore.brand.orderSteps.map((s) => (
                <div key={s.step} className="step-card">
                  <span className="step-num">{s.step}</span>
                  <div>
                    <h3 className="trust-title">{s.title}</h3>
                    <p className="trust-desc">{s.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* 10. التذييل (Footer) */}
      <footer className="site-footer" id="policies">
        <div className="container">
          <div className="footer-grid">
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  marginBottom: "12px",
                }}
              >
                <span className="brand-seal">
                  <BrandLogoImage alt={liveStore.config.storeName} size={44} />
                </span>
                <span
                  style={{
                    fontFamily: "var(--font-heading)",
                    fontWeight: 700,
                    fontSize: "19px",
                  }}
                >
                  {liveStore.config.storeName} | {liveStore.config.englishName}
                </span>
              </div>
              <p
                style={{
                  fontSize: "13.5px",
                  color: "rgba(253,249,250,0.82)",
                  maxWidth: "300px",
                }}
              >
                {liveStore.brand.footerDescription}
              </p>
            </div>

            <div>
              <h3 className="footer-heading">أقسام سريعة</h3>
              <ul className="footer-links">
                {visibleCategories.slice(0, 5).map((cat) => (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() =>
                        applyQuickFilter({ category: cat.id, subCategory: "all" })
                      }
                    >
                      {cat.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="footer-heading">الثقة والسياسات</h3>
              <ul className="footer-links">
                <li>
                  <a href="#how-to-order">كيفية الطلب عبر واتساب</a>
                </li>
                <li>
                  <span>{liveStore.config.shippingNote}</span>
                </li>
                <li>
                  <span>{liveStore.config.exchangeNote}</span>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="footer-heading">تواصلي معنا</h3>
              <p
                style={{
                  fontSize: "13px",
                  color: "rgba(253,249,250,0.82)",
                  marginBottom: "12px",
                }}
              >
                عندك استفسار عن منتج أو هدية؟ ابعتيلنا مباشرة على واتساب.
              </p>
              <a
                href={waGeneralLink}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp btn-sm"
              >
                تواصلي عبر واتساب
              </a>
            </div>
          </div>

          <div className="footer-bottom">
            <span>
              © <span className="num">{liveStore.config.copyrightYear}</span>{" "}
              {liveStore.config.storeName} ({liveStore.config.englishName}) — جميع
              الحقوق محفوظة.
            </span>
            <span>الأسعار بالجنيه المصري ({liveStore.config.currency})</span>
          </div>
        </div>
      </footer>

      {/* زر واتساب العائم */}
      <a
        href={waGeneralLink}
        target="_blank"
        rel="noopener noreferrer"
        className={`floating-wa ${activeOverlay === "cart" ? "hidden-wa" : ""}`}
        aria-label="اسألي عن منتج عبر واتساب"
        title="اسألي عن منتج"
      >
        <MessageCircle size={26} strokeWidth={1.85} />
      </a>

      {/* الخلفية المعتمة للـ Drawers */}
      <div
        className={`overlay-backdrop ${
          activeOverlay === "mobileNav" ||
          activeOverlay === "favorites" ||
          activeOverlay === "cart" ||
          activeOverlay === "product"
            ? "open"
            : ""
        }`}
        onClick={() => setActiveOverlay("none")}
      />

      {/* قائمة الموبايل الجانبية */}
      <MobileNavDrawer
        isOpen={activeOverlay === "mobileNav"}
        categories={visibleCategories}
        storeName={liveStore.config.storeName}
        onClose={() => setActiveOverlay("none")}
        onSelectCollection={(col) => applyQuickFilter({ collection: col })}
        onSelectCategory={(catId, sub) =>
          applyQuickFilter({ category: catId, subCategory: sub || "all" })
        }
      />

      {/* سلة المفضلة */}
      <FavoritesDrawer
        isOpen={activeOverlay === "favorites"}
        favorites={favorites}
        products={activeProducts}
        currency={liveStore.config.currency}
        onClose={() => setActiveOverlay("none")}
        onOpenProduct={openProductModal}
        onToggleFavorite={toggleFavorite}
      />

      {/* سلة التسوق ونموذج واتساب */}
      <CartDrawer
        isOpen={activeOverlay === "cart"}
        store={liveStore}
        cart={cart}
        cartStep={cartStep}
        giftWrapEnabled={giftWrapEnabled}
        giftMessage={giftMessage}
        onSetCartStep={setCartStep}
        onSetGiftWrap={setGiftWrapEnabled}
        onSetGiftMessage={setGiftMessage}
        onUpdateQty={updateCartQty}
        onAddSingle={(pid, vid, tid) => addToCart(pid, vid, 1, true, tid)}
        onClearCart={() => {
          setCart([]);
          setCartStep(1);
          setGiftWrapEnabled(false);
          setGiftMessage("");
        }}
        onClose={() => setActiveOverlay("none")}
        onShowToast={showToast}
      />

      {/* نافذة تفاصيل المنتج (PDP) */}
      <ProductModal
        product={activeModalProduct}
        categories={visibleCategories}
        allProducts={activeProducts}
        currency={liveStore.config.currency}
        whatsappNumber={liveStore.config.whatsappNumber}
        shippingNote={liveStore.config.shippingNote}
        onClose={() => setActiveOverlay("none")}
        onSelectRelated={openProductModal}
        onAddToCart={(pid, vid, qty, tid) => addToCart(pid, vid, qty, true, tid)}
      />

      {/* شريط السلة الثابت على الموبايل */}
      {cartItemCount > 0 && activeOverlay === "none" && (
        <MobileCartBar
          count={cartItemCount}
          total={cartSubtotal}
          currency={liveStore.config.currency}
          pop={cartBadgePop}
          bump={cartBump}
          onOpen={() => {
            setCartStep(1);
            setActiveOverlay("cart");
          }}
        />
      )}

      {/* سلة عائمة كبيرة على اليمين */}
      <CartFab
        count={cartItemCount}
        total={cartSubtotal}
        currency={liveStore.config.currency}
        bump={cartBump}
        onOpen={() => {
          setCartStep(1);
          setActiveOverlay("cart");
        }}
      />

      {/* إشعار Toast */}
      <div
        className={`toast ${toast.visible ? "show" : ""}`}
        role="status"
        aria-live="polite"
      >
        <span>{toast.message}</span>
        {toast.showCartLink && (
          <button
            type="button"
            className="toast-action"
            onClick={() => {
              setCartStep(1);
              setActiveOverlay("cart");
            }}
          >
            عرض السلة
          </button>
        )}
      </div>
    </>
  );
}
