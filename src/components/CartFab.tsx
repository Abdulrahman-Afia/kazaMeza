import { ShoppingBag } from "lucide-react";

type CartFabProps = {
  count: number;
  total: number;
  currency: string;
  bump: number;
  onOpen: () => void;
};

/** سلة عائمة كبيرة على يمين الشاشة (للكمبيوتر والتابلت). على الموبايل بيعمل نفس الدور شريط السلة السفلي. */
export function CartFab({ count, total, currency, bump, onOpen }: CartFabProps) {
  return (
    <button
      type="button"
      className={`cart-fab ${count > 0 ? "has-items" : ""}`}
      onClick={onOpen}
      aria-label={
        count > 0
          ? `فتح السلة، ${count} قطعة، الإجمالي ${total} ${currency}`
          : "فتح السلة"
      }
    >
      <span
        key={bump}
        className={`cart-fab-bag ${bump > 0 ? "bump" : ""}`}
        data-cart-target
      >
        <ShoppingBag size={34} strokeWidth={1.8} />
        {count > 0 && <span className="cart-fab-count">{count}</span>}
      </span>
      {count > 0 && (
        <span className="cart-fab-total">
          <span className="cart-fab-label">إجمالي طلبك</span>
          <span className="cart-fab-amount">
            <span className="num">{total}</span> {currency}
          </span>
        </span>
      )}
    </button>
  );
}
