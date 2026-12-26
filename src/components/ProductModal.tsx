"use client";

import React, { useState } from "react";
import { Layers, X } from "lucide-react";
import type { Category, Product } from "@/types/store";
import {
  getDiscountPercent,
  hasWholesaleOptions,
  resolveCartTier,
} from "@/lib/storeUtils";
import { ProductVisual } from "./ProductVisual";

interface ProductModalProps {
  product: Product | null;
  categories: Category[];
  allProducts: Product[];
  currency: string;
  whatsappNumber: string;
  shippingNote: string;
  onClose: () => void;
  onSelectRelated: (productId: string) => void;
  onAddToCart: (
    productId: string,
    variantId: string,
    qty: number,
    tierId?: string
  ) => void;
}

export function ProductModal(props: ProductModalProps) {
  if (!props.product) return null;
  return (
    <ProductModalContent
      key={props.product.id}
      {...props}
      product={props.product}
    />
  );
}

function ProductModalContent({
  product,
  categories,
  allProducts,
  currency,
  whatsappNumber,
  shippingNote,
  onClose,
  onSelectRelated,
  onAddToCart,
}: Omit<ProductModalProps, "product"> & { product: Product }) {
  const firstAvail =
    product.variants.find((v) => v.stock > 0) || product.variants[0];
  const hasWholesale = hasWholesaleOptions(product);
  const defaultTierId =
    product.saleMode === "wholesale" && product.wholesaleTiers?.[0]
      ? product.wholesaleTiers[0].id
      : "retail";

  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    firstAvail?.id || ""
  );
  const [selectedTierId, setSelectedTierId] = useState<string>(defaultTierId);
  const [qty, setQty] = useState<number>(1);
  const [activeImageIdx, setActiveImageIdx] = useState<number>(0);

  const productImages =
    product.images && product.images.length > 0 ? product.images : [];
  const currentImageUrl = productImages[activeImageIdx];

  const catObj = categories.find((c) => c.id === product.category);
  const activeVar =
    product.variants.find((v) => v.id === selectedVariantId) ||
    product.variants[0];
  const isOOS = !activeVar || activeVar.stock <= 0;
  const discount = getDiscountPercent(product);
  const activeTier = resolveCartTier(product, selectedTierId);

  const totalLinePrice = activeTier.unitPackPrice * qty;
  const totalPieces = activeTier.units * qty;
  const unitPriceInTier = Math.round(activeTier.unitPackPrice / activeTier.units);
  const wholesaleSavingsPct =
    activeTier.isWholesale && product.price > unitPriceInTier
      ? Math.round(((product.price - unitPriceInTier) / product.price) * 100)
      : 0;

  const askMsg = encodeURIComponent(
    `مرحباً كذا ميزة، عندي استفسار بخصوص المنتج: ${product.name} (${product.sku}) — ${activeTier.label}`
  );
  const relatedProducts = (product.related || [])
    .map((rid) => allProducts.find((p) => p.id === rid))
    .filter((p): p is Product => Boolean(p))
    .slice(0, 3);

  const maxPackQty = activeTier.isWholesale
    ? Math.max(10, activeVar?.stock || 10)
    : activeVar?.stock || 1;

  const handleAdd = () => {
    if (!activeVar || isOOS) return;
    onAddToCart(product.id, activeVar.id, qty, activeTier.tierId);
    onClose();
  };

  return (
    <div
      className="modal open"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdpTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-close-bar">
          <span style={{ fontSize: "12.5px", color: "var(--text-muted)" }}>
            {catObj ? catObj.name : ""} / {product.subCategory}
          </span>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="إغلاق"
          >
            <X size={20} strokeWidth={1.8} />
          </button>
        </div>

        <div className="pdp-grid">
          <div>
            <div className="pdp-main-visual">
              <ProductVisual
                product={product}
                colorHex={activeVar?.hex}
                imageUrl={currentImageUrl}
              />
            </div>
            {productImages.length > 1 && (
              <div
                style={{
                  display: "flex",
                  gap: "8px",
                  marginTop: "10px",
                  overflowX: "auto",
                }}
              >
                {productImages.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    style={{
                      width: "58px",
                      height: "70px",
                      borderRadius: "8px",
                      overflow: "hidden",
                      border:
                        activeImageIdx === idx
                          ? "2px solid var(--primary)"
                          : "1px solid var(--border)",
                      flexShrink: 0,
                      background: "var(--bg-alt)",
                    }}
                    aria-label={`صورة ${idx + 1}`}
                  >
                    <ProductVisual product={product} imageUrl={imgUrl} />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "8px",
              }}
            >
              <span
                style={{
                  fontFamily: "var(--font-num)",
                  fontSize: "12px",
                  color: "var(--text-muted)",
                }}
              >
                كود: {product.sku}
              </span>
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: 600,
                  color: isOOS ? "var(--out-of-stock)" : "var(--success)",
                }}
              >
                {isOOS ? "● غير متوفر حالياً" : `● متوفر (${activeVar.stock} قطعة)`}
              </span>
            </div>

            <h2 id="pdpTitle" style={{ fontSize: "21px", color: "var(--ink)" }}>
              {product.name}
            </h2>

            <div className="card-price-row">
              <span className="price-current" style={{ fontSize: "22px" }}>
                <span className="num">{activeTier.unitPackPrice}</span> {currency}
                {activeTier.isWholesale && (
                  <span
                    style={{
                      fontSize: "13px",
                      color: "var(--text-muted)",
                      fontWeight: 500,
                      marginRight: "6px",
                    }}
                  >
                    ({activeTier.label})
                  </span>
                )}
              </span>
              {!activeTier.isWholesale && product.oldPrice && (
                <span className="price-old" style={{ fontSize: "15px" }}>
                  <span className="num">{product.oldPrice}</span> {currency}
                </span>
              )}
              {!activeTier.isWholesale && discount > 0 && (
                <span className="budget-tag" style={{ margin: 0 }}>
                  وفّري {discount}%
                </span>
              )}
              {wholesaleSavingsPct > 0 && (
                <span className="budget-tag" style={{ margin: 0 }}>
                  وفر جملة {wholesaleSavingsPct}% (القطعة بـ {unitPriceInTier}{" "}
                  {currency})
                </span>
              )}
            </div>

            {/* اختيار نظام الشراء (قطاعي / باقات الجملة) */}
            {hasWholesale && product.wholesaleTiers && (
              <div>
                <p
                  style={{
                    fontSize: "13px",
                    fontWeight: 700,
                    marginBottom: "8px",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    color: "var(--ink)",
                  }}
                >
                  <Layers size={15} color="var(--primary)" />
                  <span>نظام الشراء (قطاعي / جملة):</span>
                </p>
                <div className="tier-grid">
                  {product.saleMode !== "wholesale" && (
                    <button
                      type="button"
                      className={`tier-option-btn ${
                        activeTier.tierId === "retail" ? "active" : ""
                      }`}
                      onClick={() => {
                        setSelectedTierId("retail");
                        setQty(1);
                      }}
                    >
                      <span style={{ fontSize: "12.5px", fontWeight: 700 }}>
                        قطعة (قطاعي)
                      </span>
                      <span
                        style={{
                          fontSize: "12px",
                          color: "var(--primary-dark)",
                          fontWeight: 700,
                        }}
                      >
                        <span className="num">{product.price}</span> {currency}
                      </span>
                    </button>
                  )}

                  {product.wholesaleTiers.map((tier) => {
                    const perPiece = Math.round(tier.price / tier.units);
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        className={`tier-option-btn ${
                          activeTier.tierId === tier.id ? "active" : ""
                        }`}
                        onClick={() => {
                          setSelectedTierId(tier.id);
                          setQty(1);
                        }}
                      >
                        <span style={{ fontSize: "12.5px", fontWeight: 700 }}>
                          {tier.label}
                        </span>
                        <span
                          style={{
                            fontSize: "12px",
                            color: "var(--primary-dark)",
                            fontWeight: 700,
                          }}
                        >
                          <span className="num">{tier.price}</span> {currency}{" "}
                          <span
                            style={{
                              fontSize: "11px",
                              color: "var(--text-muted)",
                              fontWeight: 500,
                            }}
                          >
                            ({perPiece} {currency}/قطعة)
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <p style={{ fontSize: "13px", fontWeight: 600, marginBottom: "8px" }}>
                اللون / النوع:{" "}
                <span style={{ color: "var(--primary-dark)" }}>
                  {activeVar?.name}
                </span>
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                {product.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    className={`variant-chip ${
                      v.id === activeVar?.id ? "active" : ""
                    }`}
                    disabled={v.stock <= 0}
                    onClick={() => {
                      setSelectedVariantId(v.id);
                      setQty(1);
                    }}
                  >
                    <span
                      className="swatch-dot"
                      style={{ backgroundColor: v.hex }}
                    />
                    <span>{v.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {!isOOS && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  flexWrap: "wrap",
                }}
              >
                <span style={{ fontSize: "13px", fontWeight: 600 }}>
                  {activeTier.isWholesale ? "عدد العبوات:" : "الكمية:"}
                </span>
                <div className="inline-stepper" style={{ width: "130px" }}>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="تقليل"
                  >
                    −
                  </button>
                  <span>{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(maxPackQty, q + 1))}
                    aria-label="زيادة"
                  >
                    +
                  </button>
                </div>
                {activeTier.isWholesale && (
                  <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                    (إجمالي{" "}
                    <strong className="num" style={{ color: "var(--ink)" }}>
                      {totalPieces}
                    </strong>{" "}
                    قطعة)
                  </span>
                )}
              </div>
            )}

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                marginTop: "4px",
              }}
            >
              {!isOOS ? (
                <button
                  type="button"
                  className="btn btn-primary btn-full"
                  onClick={handleAdd}
                >
                  أضيفي للسلة — <span className="num">{totalLinePrice}</span>{" "}
                  {currency}
                </button>
              ) : (
                <button type="button" className="btn btn-primary btn-full" disabled>
                  نفدت الكمية
                </button>
              )}

              <a
                href={`https://wa.me/${whatsappNumber}?text=${askMsg}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary btn-full"
              >
                اسألي عن المنتج أو أسعار الجملة على واتساب
              </a>
            </div>

            <details className="pdp-accordion" open>
              <summary>الوصف والمواصفات</summary>
              <p
                style={{
                  fontSize: "13.5px",
                  color: "var(--text-muted)",
                  marginBottom: "8px",
                }}
              >
                {product.shortDescription}
              </p>
              <ul
                style={{
                  paddingRight: "18px",
                  fontSize: "13px",
                  color: "var(--ink)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "4px",
                }}
              >
                {product.specs.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </details>

            <details className="pdp-accordion">
              <summary>الشحن والاستبدال</summary>
              <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>
                {shippingNote}.
              </p>
            </details>

            {relatedProducts.length > 0 && (
              <div style={{ marginTop: "8px" }}>
                <p
                  style={{
                    fontSize: "13.5px",
                    fontWeight: 700,
                    color: "var(--ink)",
                    marginBottom: "10px",
                  }}
                >
                  كمّلي إطلالتك / منتجات مشابهة
                </p>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, 1fr)",
                    gap: "8px",
                  }}
                >
                  {relatedProducts.map((rp) => (
                    <button
                      key={rp.id}
                      type="button"
                      style={{
                        textAlign: "right",
                        border: "1px solid var(--border)",
                        borderRadius: "10px",
                        padding: "6px",
                        background: "var(--bg-page)",
                      }}
                      onClick={() => onSelectRelated(rp.id)}
                    >
                      <div
                        style={{
                          aspectRatio: "4/5",
                          borderRadius: "8px",
                          overflow: "hidden",
                          marginBottom: "6px",
                        }}
                      >
                        <ProductVisual product={rp} />
                      </div>
                      <div
                        style={{
                          fontSize: "11.5px",
                          fontWeight: 600,
                          lineHeight: 1.3,
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                      >
                        {rp.name}
                      </div>
                      <div
                        style={{
                          fontSize: "12px",
                          fontWeight: 700,
                          color: "var(--primary-dark)",
                          marginTop: "2px",
                        }}
                      >
                        <span className="num">{rp.price}</span> {currency}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {!isOOS && (
          <div className="pdp-sticky-mobile">
            <div>
              <div style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>
                الإجمالي ({totalPieces} قطعة)
              </div>
              <div className="price-current">
                <span className="num">{totalLinePrice}</span> {currency}
              </div>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 1 }}
              onClick={handleAdd}
            >
              أضيفي للسلة
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
