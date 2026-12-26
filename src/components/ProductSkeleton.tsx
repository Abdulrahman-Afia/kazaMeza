/** هيكل تحميل وردي بيظهر مكان كروت المنتجات لحد ما الشيت يخلّص تحميل. */
export function ProductSkeletonGrid({ count = 8 }: { count?: number }) {
  return (
    <div
      className="products-grid"
      role="status"
      aria-busy="true"
      aria-label="جارٍ تحميل المنتجات"
    >
      {Array.from({ length: count }, (_, i) => (
        <div className="skeleton-card" key={i} aria-hidden="true">
          <div className="skeleton-media" />
          <div className="skeleton-body">
            <div className="skeleton-line is-long" />
            <div className="skeleton-line is-short" />
            <div className="skeleton-line is-price" />
            <div className="skeleton-btn" />
          </div>
        </div>
      ))}
    </div>
  );
}
