"use client";

import React, { useState } from "react";
import { CheckCircle2, ShoppingBag, X } from "lucide-react";
import type { CartItem, StoreData } from "@/types/store";
import {
  buildWhatsAppOrderMessage,
  calculateCartSubtotal,
  convertArabicDigits,
  copyToClipboard,
  getCartTotalUnits,
  getTotalStock,
  isValidEgyptianPhone,
  resolveCartTier,
} from "@/lib/storeUtils";
import { ProductVisual } from "./ProductVisual";

interface CartDrawerProps {
  isOpen: boolean;
  store: StoreData;
  cart: CartItem[];
  cartStep: 1 | 2 | 3;
  giftWrapEnabled: boolean;
  giftMessage: string;
  onSetCartStep: (step: 1 | 2 | 3) => void;
  onSetGiftWrap: (enabled: boolean) => void;
  onSetGiftMessage: (msg: string) => void;
  onUpdateQty: (
    productId: string,
    variantId: string,
    delta: number,
    tierId?: string
  ) => void;
  onAddSingle: (productId: string, variantId: string, tierId?: string) => void;
  onClearCart: () => void;
  onClose: () => void;
  onShowToast: (msg: string, showCartLink?: boolean) => void;
}

export function CartDrawer({
  isOpen,
  store,
  cart,
  cartStep,
  giftWrapEnabled,
  giftMessage,
  onSetCartStep,
  onSetGiftWrap,
  onSetGiftMessage,
  onUpdateQty,
  onAddSingle,
  onClearCart,
  onClose,
  onShowToast,
}: CartDrawerProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [gov, setGov] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [errName, setErrName] = useState("");
  const [errPhone, setErrPhone] = useState("");
  const [lastOrderMessage, setLastOrderMessage] = useState("");

  const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalPieces = getCartTotalUnits(cart, store.products);
  const subtotal = calculateCartSubtotal(cart, store.products);

  const effectiveStep: 1 | 2 | 3 =
    cart.length === 0 && cartStep !== 3 ? 1 : cartStep;

  const cartIds = new Set(cart.map((c) => c.id));
  const upsells = store.products
    .filter(
      (p) =>
        p.isActive !== false &&
        p.price <= store.config.upsellMaxPrice &&
        getTotalStock(p) > 0 &&
        !cartIds.has(p.id)
    )
    .slice(0, 3);

  const drawerTitle =
    effectiveStep === 2
      ? "بيانات الطلب"
      : effectiveStep === 3
      ? "تأكيد إرسال الطلب"
      : cart.length === 0
      ? "سلة التسوق"
      : `سلة التسوق (${totalCount})`;

  const handleSubmitWhatsApp = () => {
    const cleanName = name.trim();
    const normalizedPhone = convertArabicDigits(phone.trim());
    setPhone(normalizedPhone);

    let valid = true;
    if (cleanName.length < 2) {
      setErrName("⚠ يرجى إدخال الاسم بالكامل");
      valid = false;
    } else {
      setErrName("");
    }

    if (!isValidEgyptianPhone(normalizedPhone)) {
      setErrPhone(
        "⚠ يرجى إدخال رقم موبايل مصري صحيح (11 رقم يبدأ بـ 010/011/012/015)"
      );
      valid = false;
    } else {
      setErrPhone("");
    }

    if (!valid) return;

    const message = buildWhatsAppOrderMessage({
      store,
      cart,
      name: cleanName,
      phone: normalizedPhone,
      gov,
      address: address.trim(),
      notes: notes.trim(),
      giftWrapEnabled,
      giftMessage,
    });

    setLastOrderMessage(message);
    const waUrl = `https://wa.me/${store.config.whatsappNumber}?text=${encodeURIComponent(
      message
    )}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
    onSetCartStep(3);
  };

  const handleCopyFallback = async () => {
    const ok = await copyToClipboard(lastOrderMessage);
    onShowToast(ok ? "تم نسخ نص الطلب بنجاح ✓" : "تعذر النسخ التلقائي", false);
  };

  return (
    <aside
      className={`drawer ${isOpen ? "open" : ""}`}
      aria-label="سلة التسوق"
      aria-hidden={!isOpen}
    >
      <div className="drawer-header">
        <span className="drawer-title">{drawerTitle}</span>
        <button
          type="button"
          className="icon-btn"
          onClick={onClose}
          aria-label="إغلاق السلة"
        >
          <X size={20} strokeWidth={1.8} />
        </button>
      </div>

      <div className="drawer-body">
        {cart.length === 0 && effectiveStep !== 3 && (
          <div className="empty-state" style={{ marginBlock: "auto" }}>
            <ShoppingBag size={44} strokeWidth={1.5} color="var(--primary)" />
            <p style={{ fontWeight: 700, color: "var(--ink)" }}>سلتك لسه فاضية</p>
            <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>
              تفاصيل حلوة كتير مستنياكي — ابدئي التصفح وأضيفي اختياراتك.
            </p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onClose}
            >
              ابدئي التسوق
            </button>
          </div>
        )}

        {cart.length > 0 && effectiveStep === 1 && (
          <>
            {cart.map((item) => {
              const p = store.products.find((prod) => prod.id === item.id);
              const v = p?.variants.find((x) => x.id === item.variantId);
              if (!p || !v) return null;
              const tier = resolveCartTier(p, item.tierId);
              const itemPieces = tier.units * item.qty;

              return (
                <div
                  key={`${item.id}-${item.variantId}-${tier.tierId}`}
                  className="cart-item"
                >
                  <div className="cart-item-img">
                    <ProductVisual product={p} colorHex={v.hex} />
                  </div>
                  <div className="cart-item-info">
                    <div className="cart-item-title">{p.name}</div>
                    <div className="cart-item-meta">
                      {v.name}
                      {tier.isWholesale ? ` • ${tier.label}` : ""} • كود {p.sku}
                      {tier.isWholesale ? ` (${itemPieces} قطعة)` : ""}
                    </div>
                    <div className="cart-item-controls">
                      <div className="mini-stepper">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(p.id, v.id, -1, tier.tierId)}
                          aria-label="تقليل"
                        >
                          −
                        </button>
                        <span>{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(p.id, v.id, 1, tier.tierId)}
                          aria-label="زيادة"
                        >
                          +
                        </button>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <strong className="price-current" style={{ fontSize: "14.5px" }}>
                          <span className="num">{tier.unitPackPrice * item.qty}</span>{" "}
                          {store.config.currency}
                        </strong>
                        <button
                          type="button"
                          style={{ color: "var(--text-muted)", fontSize: "13px" }}
                          onClick={() => onUpdateQty(p.id, v.id, -999, tier.tierId)}
                          aria-label="حذف"
                        >
                          حذف
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            <div
              style={{
                background: "var(--bg-page)",
                border: "1px solid var(--border)",
                borderRadius: "12px",
                padding: "12px",
              }}
            >
              <label
                className="checkbox-label"
                style={{ minHeight: "auto", padding: 0 }}
              >
                <input
                  type="checkbox"
                  checked={giftWrapEnabled}
                  onChange={(e) => onSetGiftWrap(e.target.checked)}
                />
                <span
                  style={{
                    fontSize: "13px",
                    fontWeight: 600,
                    color: "var(--ink)",
                  }}
                >
                  هل الطلب هدية؟ أضيفي رسالة إهداء 🎁
                </span>
              </label>
              {giftWrapEnabled && (
                <textarea
                  className="form-input"
                  rows={2}
                  placeholder="اكتبي جملة الإهداء هنا..."
                  value={giftMessage}
                  onChange={(e) => onSetGiftMessage(e.target.value)}
                  style={{ marginTop: "8px", minHeight: "60px" }}
                />
              )}
            </div>

            {upsells.length > 0 && (
              <div className="upsell-box">
                <div className="upsell-title">
                  كمّلي أوردرك — منتجات تحت{" "}
                  <span className="num">{store.config.upsellMaxPrice}</span>{" "}
                  {store.config.currency}
                </div>
                <div className="upsell-list">
                  {upsells.map((u) => {
                    const firstVar = u.variants.find((v) => v.stock > 0);
                    if (!firstVar) return null;
                    return (
                      <div key={u.id} className="upsell-item">
                        <div>
                          <div style={{ fontSize: "12.5px", fontWeight: 600 }}>
                            {u.name}
                          </div>
                          <div
                            style={{
                              fontSize: "12px",
                              color: "var(--primary-dark)",
                              fontWeight: 700,
                            }}
                          >
                            <span className="num">{u.price}</span>{" "}
                            {store.config.currency}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm btn-secondary"
                          onClick={() => onAddSingle(u.id, firstVar.id)}
                        >
                          + إضافة
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}

        {cart.length > 0 && effectiveStep === 2 && (
          <>
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              style={{ alignSelf: "flex-start" }}
              onClick={() => onSetCartStep(1)}
            >
              → تعديل السلة ({totalCount} صنف / {totalPieces} قطعة • {subtotal}{" "}
              {store.config.currency})
            </button>

            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                handleSubmitWhatsApp();
              }}
              style={{ display: "flex", flexDirection: "column", gap: "12px" }}
            >
              <div className="form-group">
                <label className="form-label" htmlFor="custName">
                  الاسم بالكامل <span style={{ color: "var(--error)" }}>*</span>
                </label>
                <input
                  type="text"
                  id="custName"
                  className={`form-input ${errName ? "has-error" : ""}`}
                  placeholder="مثال: سلمى أحمد"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
                {errName && <div className="field-error">{errName}</div>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="custPhone">
                  رقم الموبايل / واتساب (مصري){" "}
                  <span style={{ color: "var(--error)" }}>*</span>
                </label>
                <input
                  type="tel"
                  id="custPhone"
                  className={`form-input ${errPhone ? "has-error" : ""}`}
                  inputMode="tel"
                  placeholder="010XXXXXXXX"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
                {errPhone && <div className="field-error">{errPhone}</div>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="custGov">
                  المحافظة (اختياري)
                </label>
                <select
                  id="custGov"
                  className="form-input"
                  value={gov}
                  onChange={(e) => setGov(e.target.value)}
                >
                  <option value="">اختاري المحافظة...</option>
                  {store.governorates.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <details
                className="pdp-accordion"
                style={{ borderTop: "1px dashed var(--border)" }}
              >
                <summary style={{ fontSize: "13px" }}>
                  إضافة العنوان والملاحظات (اختياري)
                </summary>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                    paddingTop: "6px",
                  }}
                >
                  <input
                    type="text"
                    className="form-input"
                    placeholder="العنوان بالتفصيل (الشارع، العمارة، علامة مميزة)"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                  <textarea
                    className="form-input"
                    rows={2}
                    placeholder="أي ملاحظات إضافية..."
                    style={{ minHeight: "64px" }}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
              </details>
            </form>
          </>
        )}

        {effectiveStep === 3 && (
          <div
            className="empty-state"
            style={{
              borderStyle: "solid",
              borderColor: "var(--success)",
              background: "var(--success-bg)",
            }}
          >
            <CheckCircle2 size={42} strokeWidth={2} color="var(--success)" />
            <h3 style={{ fontSize: "17px", color: "var(--ink)" }}>
              تم تجهيز طلبك في واتساب!
            </h3>
            <p style={{ fontSize: "13.5px", color: "var(--ink)" }}>
              هل أرسلتِ الرسالة على واتساب بنجاح؟
            </p>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                width: "100%",
                marginTop: "6px",
              }}
            >
              <button
                type="button"
                className="btn btn-ink btn-full"
                onClick={() => {
                  onClearCart();
                  onShowToast(`شكراً لطلبك من ${store.config.storeName} ✨`, false);
                }}
              >
                نعم، فرّغي السلة
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-full"
                onClick={() => onSetCartStep(1)}
              >
                لا، احتفظي بالسلة
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm btn-full"
                onClick={handleCopyFallback}
              >
                نسخ نص الطلب (احتياطي)
              </button>
            </div>
          </div>
        )}
      </div>

      {cart.length > 0 && effectiveStep === 1 && (
        <div className="drawer-footer">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span style={{ fontWeight: 600 }}>الإجمالي المبدئي</span>
            <strong className="price-current" style={{ fontSize: "19px" }}>
              <span className="num">{subtotal}</span> {store.config.currency}
            </strong>
          </div>
          <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>
            {store.config.shippingNote}
          </p>
          <button
            type="button"
            className="btn btn-primary btn-full"
            onClick={() => onSetCartStep(2)}
          >
            أكملي طلبك
          </button>
        </div>
      )}

      {cart.length > 0 && effectiveStep === 2 && (
        <div className="drawer-footer">
          <button
            type="button"
            className="btn btn-whatsapp btn-full"
            onClick={handleSubmitWhatsApp}
          >
            إرسال الطلب عبر واتساب (<span className="num">{subtotal}</span>{" "}
            {store.config.currency})
          </button>
          <p
            style={{
              fontSize: "11.5px",
              color: "var(--text-muted)",
              textAlign: "center",
            }}
          >
            سيفتح واتساب برسالة جاهزة، اضغطي «إرسال» لإتمام الطلب (لا يوجد دفع أونلاين).
          </p>
        </div>
      )}
    </aside>
  );
}
