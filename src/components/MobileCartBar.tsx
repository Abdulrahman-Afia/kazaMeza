import { ChevronLeft, ShoppingBag } from "lucide-react";

type MobileCartBarProps = {
  count: number;
  total: number;
  currency: string;
  pop: boolean;
  bump: number;
  onOpen: () => void;
};

/** شريط سلة ثابت أسفل الشاشة على الموبايل: عدد الأصناف + الإجمالي + زر إتمام الطلب. */
export function MobileCartBar({ count, total, currency, pop, bump, onOpen }: MobileCartBarProps) {
  return (
    <div className="mobile-cart-bar" role="region" aria-label="ملخص السلة">
      <button
        type="button"
        className="mobile-cart-bar-btn"
        onClick={onOpen}
        aria-label={`عرض السلة وإتمام الطلب، ${count} قطعة، الإجمالي ${total} ${currency}`}
      >
        <span key={bump} className={`mobile-cart-bag ${bump > 0 ? "bump" : ""}`} data-cart-target>
          <ShoppingBag size={22} strokeWidth={1.85} />
          <span className={`mobile-cart-count ${pop ? "pop-anim" : ""}`}>{count}</span>
        </span>
        <span className="mobile-cart-info">
          <span className="mobile-cart-label">إجمالي طلبك</span>
          <span className="mobile-cart-total">
            <span className="num">{total}</span> {currency}
          </span>
        </span>
        <span className="mobile-cart-cta">
          إتمام الطلب
          <ChevronLeft size={18} strokeWidth={2} />
        </span>
      </button>
    </div>
  );
}
