"use client";

import React from "react";
import { X } from "lucide-react";
import type { Product } from "@/types/store";
import { ProductVisual } from "./ProductVisual";

interface FavoritesDrawerProps {
  isOpen: boolean;
  favorites: string[];
  products: Product[];
  currency: string;
  onClose: () => void;
  onOpenProduct: (productId: string) => void;
  onToggleFavorite: (productId: string) => void;
}

export function FavoritesDrawer({
  isOpen,
  favorites,
  products,
  currency,
  onClose,
  onOpenProduct,
  onToggleFavorite,
}: FavoritesDrawerProps) {
  const favProducts = favorites
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));

  return (
    <aside
      className={`drawer ${isOpen ? "open" : ""}`}
      aria-label="المنتجات المفضلة"
      aria-hidden={!isOpen}
    >
      <div className="drawer-header">
        <span className="drawer-title">المفضلة</span>
        <button
          type="button"
          className="icon-btn"
          onClick={onClose}
          aria-label="إغلاق المفضلة"
        >
          <X size={20} strokeWidth={1.8} />
        </button>
      </div>

      <div className="drawer-body">
        {favProducts.length === 0 ? (
          <div className="empty-state" style={{ marginBlock: "auto" }}>
            <p style={{ fontWeight: 700, color: "var(--ink)" }}>
              قائمة المفضلة فارغة
            </p>
            <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>
              اضغطي على علامة القلب على أي منتج لحفظه هنا والرجوع له بسهولة.
            </p>
          </div>
        ) : (
          favProducts.map((p) => (
            <div key={p.id} className="cart-item">
              <div
                className="cart-item-img"
                style={{ cursor: "pointer" }}
                onClick={() => onOpenProduct(p.id)}
              >
                <ProductVisual product={p} />
              </div>
              <div className="cart-item-info">
                <div className="cart-item-title">{p.name}</div>
                <div className="price-current" style={{ fontSize: "14.5px" }}>
                  <span className="num">{p.price}</span> {currency}
                </div>
                <div style={{ display: "flex", gap: "8px", marginTop: "6px" }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onOpenProduct(p.id)}
                  >
                    عرض المنتج
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onToggleFavorite(p.id)}
                  >
                    إزالة
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
