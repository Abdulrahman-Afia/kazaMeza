/**
 * تأثير "الإضافة للسلة": قلوب ولمعات صغيرة بتطلع من مكان آخر ضغطة.
 * من غير أي state في React، العناصر بتتضاف للـ DOM وبتتشال تلقائي بعد أقل من ثانية.
 */

let lastPoint: { x: number; y: number } | null = null;
let lastImage: string | null = null;

/** بيسجّل مكان آخر ضغطة (أو مركز الزر لو الضغط جه من الكيبورد). بيرجّع دالة لإلغاء التسجيل. */
export function trackLastClick(): () => void {
  const onClick = (e: MouseEvent) => {
    const target = e.target as Element | null;
    if (e.clientX === 0 && e.clientY === 0 && target) {
      const el = target.closest("button") ?? target;
      const rect = el.getBoundingClientRect();
      lastPoint = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    } else {
      lastPoint = { x: e.clientX, y: e.clientY };
    }
    // صورة المنتج اللي اتضغط عليه (عشان تطير للسلة)، ولو مفيش صورة بيطير قلب
    const img = target?.closest(".product-card")?.querySelector("img");
    lastImage = img ? img.currentSrc || img.src || null : null;
  };
  document.addEventListener("click", onClick, true);
  return () => document.removeEventListener("click", onClick, true);
}

const COLORS = ["#C84B76", "#E0668F", "#C9A26B", "#E3C28E"];
const GLYPHS = ["♥", "✦", "♥", "✦", "✧"];
const PARTICLES = 9;

export function spawnBurstAtLastClick(): void {
  if (typeof window === "undefined" || !lastPoint) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const { x, y } = lastPoint;
  for (let i = 0; i < PARTICLES; i++) {
    const angle = (Math.PI * 2 * i) / PARTICLES + Math.random() * 0.6;
    const distance = 34 + Math.random() * 38;
    const el = document.createElement("span");
    el.className = "kz-burst-p";
    el.textContent = GLYPHS[i % GLYPHS.length];
    el.setAttribute("aria-hidden", "true");
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
    el.style.setProperty("--dy", `${Math.sin(angle) * distance - 14}px`);
    el.style.setProperty("--r", `${(Math.random() - 0.5) * 80}deg`);
    el.style.setProperty("--s", `${12 + Math.random() * 9}px`);
    el.style.setProperty("--c", COLORS[i % COLORS.length]);
    el.style.setProperty("--d", `${Math.round(Math.random() * 60)}ms`);
    document.body.appendChild(el);
    window.setTimeout(() => el.remove(), 900);
  }
}

function findCartTarget(): { x: number; y: number } {
  const targets = Array.from(document.querySelectorAll<HTMLElement>("[data-cart-target]"));
  const visible = targets.find((el) => el.getClientRects().length > 0);
  if (visible) {
    const rect = visible.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }
  // لسه مفيش سلة ظاهرة (أول إضافة على الموبايل): نروح لركن الشريط السفلي
  return { x: window.innerWidth - 40, y: window.innerHeight - 40 };
}

const FLY_SIZE = 56;

/**
 * صورة المنتج (أو قلب) بتطير من مكان الضغطة للسلة في قوس، وبعدها بننادي onArrive
 * عشان السلة تعمل حركتها. لو الحركة متاحة مش مفعّلة بننادي onArrive على طول.
 */
export function flyToCart(onArrive: () => void): void {
  if (
    typeof window === "undefined" ||
    !lastPoint ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    onArrive();
    return;
  }

  const start = lastPoint;
  const end = findCartTarget();
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lift = Math.min(150, 70 + Math.abs(dy) * 0.18);

  const el = document.createElement("div");
  el.className = "kz-fly";
  el.setAttribute("aria-hidden", "true");
  el.style.left = `${start.x - FLY_SIZE / 2}px`;
  el.style.top = `${start.y - FLY_SIZE / 2}px`;
  if (lastImage) {
    el.style.backgroundImage = `url("${lastImage.replace(/"/g, "%22")}")`;
  } else {
    el.textContent = "♥";
  }
  document.body.appendChild(el);

  let arrived = false;
  const finish = () => {
    if (arrived) return;
    arrived = true;
    el.remove();
    onArrive();
  };

  const animation = el.animate(
    [
      { transform: "translate(0, 0) scale(0.6)", opacity: 0.9, offset: 0 },
      { transform: "translate(0, 0) scale(1)", opacity: 1, offset: 0.12 },
      {
        transform: `translate(${dx * 0.55}px, ${dy * 0.45 - lift}px) scale(0.85)`,
        opacity: 1,
        offset: 0.55,
      },
      { transform: `translate(${dx}px, ${dy}px) scale(0.22)`, opacity: 0.75, offset: 1 },
    ],
    { duration: 780, easing: "cubic-bezier(0.45, 0, 0.25, 1)", fill: "forwards" }
  );
  animation.onfinish = finish;
  animation.oncancel = finish;
}
