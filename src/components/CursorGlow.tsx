"use client";

import { useEffect } from "react";

const SELECTOR = ".product-card, .cat-card, .budget-card, .trust-card, .step-card";

/**
 * بيحدّث متغيّرين (--mx و --my) على الكارت اللي الماوس فوقه، والـ CSS بيرسم منهم توهّج بيتبع الماوس.
 * بيشتغل بس على الأجهزة اللي فيها ماوس، ومفيش أي render للمكوّن نفسه.
 */
export function CursorGlow() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let frame = 0;
    let target: HTMLElement | null = null;
    let x = 0;
    let y = 0;

    const apply = () => {
      frame = 0;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      target.style.setProperty("--mx", `${x - rect.left}px`);
      target.style.setProperty("--my", `${y - rect.top}px`);
    };

    const onMove = (event: PointerEvent) => {
      const el = (event.target as Element | null)?.closest<HTMLElement>(SELECTOR) ?? null;
      target = el;
      if (!el) return;
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(apply);
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      document.removeEventListener("pointermove", onMove);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
