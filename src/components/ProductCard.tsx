"use client";

import React from "react";
import { Heart, Layers } from "lucide-react";
import type { CartItem, Product } from "@/types/store";
import {
  getDiscountPercent,
  getTotalStock,
  hasWholesaleOptions,
} from "@/lib/storeUtils";
import { ProductVisual } from "./ProductVisual";

interface ProductCardProps {
  product: Product;
  currency: string;
  whatsappNumber: string;
  cart: CartItem[];
  isFavorite: boolean;
  onOpenProduct: (productId: string) => void;
  onToggleFavorite: (productId: string) => void;
  onAddSingle: (productId: string, variantId: string, tierId?: string) => void;
  onUpdateQty: (
    productId: string,
    variantId: string,
    delta: number,
    tierId?: string
  ) => void;
}

export function ProductCard({
  product,
  currency,
  whatsappNumber,
  cart,
  isFavorite,
  onOpenProduct,
  onToggleFavorite,
  onAddSingle,
  onUpdateQty,
}: ProductCardProps) {
  const totalStock = getTotalStock(product);
  const isOOS = totalStock <= 0;
  const discount = getDiscountPercent(product);
  const hasWholesale = hasWholesaleOptions(product);
  const isWholesaleOnly = product.saleMode === "wholesale" && hasWholesale;
  const firstTier = isWholesaleOnly ? product.wholesaleTiers?.[0] : null;

  let badgeEl: React.ReactNode = null;
  if (isOOS) {
    badgeEl = <span className="card-badge oos">نفدت الكمية</span>;
  } else if (discount > 0) {
    badgeEl = (
      <span className="card-badge discount">
        خصم <span className="num">{discount}%</span>
      </span>
    );
  } else if (isWholesaleOnly) {
    badgeEl = <span className="card-badge bestseller">جملة فقط</span>;
  } else if (product.badge === "الأكثر طلباً") {
    badgeEl = <span className="card-badge bestseller">الأكثر طلباً</span>;
  } else if (product.badge === "جديد") {
    badgeEl = <span className="card-badge new">جديد</span>;
  }

  const singleVar = product.variants.length === 1 ? product.variants[0] : null;
  const singleCartItem =
    singleVar && !hasWholesale
      ? cart.find(
          (c) =>
            c.id === product.id &&
            c.variantId === singleVar.id &&
            (c.tierId || "retail") === "retail"
        )
      : undefined;

  const notifyMsg = encodeURIComponent(
    `مرحباً كذا ميزة، أرجو إخباري عند توفر المنتج: ${product.name} (${product.sku})`
  );

  return (
    <article className={`product-card ${isOOS ? "is-oos" : ""}`}>
      <div className="card-media" onClick={() => onOpenProduct(product.id)}>
        {badgeEl}
        <button
          type="button"
          className={`fav-btn ${isFavorite ? "is-fav" : ""}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(product.id);
          }}
          aria-label={isFavorite ? "إزالة من المفضلة" : "إضافة للمفضلة"}
        >
          <Heart
            size={19}
            strokeWidth={1.8}
            fill={isFavorite ? "currentColor" : "none"}
          />
        </button>
        <ProductVisual product={product} />
      </div>

      <div className="card-body">
        <div className="swatches-row">
          {product.variants.length > 1 && (
            <>
              {product.variants.slice(0, 3).map((v) => (
                <span
                  key={v.id}
                  className="swatch-dot"
                  style={{ backgroundColor: v.hex }}
                  title={v.name}
                />
              ))}
              {product.variants.length > 3 && (
                <span className="swatch-more">+{product.variants.length - 3}</span>
              )}
            </>
          )}
        </div>

        <h3 className="card-title" onClick={() => onOpenProduct(product.id)}>
          {product.name}
        </h3>

        <div className="card-price-row">
          <span className="price-current">
            <span className="num">
              {firstTier ? firstTier.price : product.price}
            </span>{" "}
            {currency}
            {firstTier ? (
              <span
                style={{
                  fontSize: "11.5px",
                  fontWeight: 500,
                  color: "var(--text-muted)",
                  marginRight: "4px",
                }}
              >
                / {firstTier.label}
              </span>
            ) : hasWholesale ? (
              <span
                style={{
                  fontSize: "11.5px",
                  fontWeight: 500,
                  color: "var(--text-muted)",
                  marginRight: "4px",
                }}
              >
                / قطعة
              </span>
            ) : null}
          </span>
          {!firstTier && product.oldPrice && (
            <span className="price-old">
              <span className="num">{product.oldPrice}</span> {currency}
            </span>
          )}
        </div>

        {hasWholesale && !isOOS && (
          <span className="wholesale-hint">
            <Layers size={12} strokeWidth={2} />
            <span>
              {isWholesaleOnly
                ? "بيع بالجملة والكميات"
                : "متاح قطاعي وجملة (دستة / نص / ربع)"}
            </span>
          </span>
        )}

        {!isOOS && totalStock <= 3 && (
          <span className="stock-hint">متبقي {totalStock} فقط</span>
        )}

        <div className="card-action">
          {isOOS ? (
            <a
              href={`https://wa.me/${whatsappNumber}?text=${notifyMsg}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-sm btn-full"
            >
              أخبريني عند التوفر
            </a>
          ) : hasWholesale ? (
            <button
              type="button"
              className="btn btn-primary btn-sm btn-full"
              onClick={() => onOpenProduct(product.id)}
            >
              {isWholesaleOnly
                ? "اختاري باقة الجملة"
                : "اختاري (قطاعي / جملة)"}
            </button>
          ) : singleVar ? (
            singleCartItem ? (
              <div className="inline-stepper">
                <button
                  type="button"
                  onClick={() => onUpdateQty(product.id, singleVar.id, -1, "retail")}
                  aria-label="تقليل الكمية"
                >
                  −
                </button>
                <span>{singleCartItem.qty}</span>
                <button
                  type="button"
                  onClick={() => onUpdateQty(product.id, singleVar.id, 1, "retail")}
                  aria-label="زيادة الكمية"
                >
                  +
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-sm btn-full"
                onClick={() => onAddSingle(product.id, singleVar.id, "retail")}
              >
                أضيفي للسلة
              </button>
            )
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-sm btn-full"
              onClick={() => onOpenProduct(product.id)}
            >
              اختاري اللون وأضيفي
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
