"use client";

import React from "react";
import { X } from "lucide-react";
import type { Category } from "@/types/store";

interface MobileNavDrawerProps {
  isOpen: boolean;
  categories: Category[];
  storeName: string;
  onClose: () => void;
  onSelectCollection: (collection: string) => void;
  onSelectCategory: (categoryId: string, subCategory?: string) => void;
}

export function MobileNavDrawer({
  isOpen,
  categories,
  storeName,
  onClose,
  onSelectCollection,
  onSelectCategory,
}: MobileNavDrawerProps) {
  return (
    <aside
      className={`drawer drawer-nav ${isOpen ? "open" : ""}`}
      aria-label="قائمة التنقل"
      aria-hidden={!isOpen}
    >
      <div className="drawer-header">
        <span className="drawer-title">أقسام {storeName}</span>
        <button
          type="button"
          className="icon-btn"
          onClick={onClose}
          aria-label="إغلاق القائمة"
        >
          <X size={20} strokeWidth={1.8} />
        </button>
      </div>

      <div className="drawer-body">
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => onSelectCollection("gifts")}
          >
            ركن الهدايا
          </button>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => onSelectCollection("offers")}
          >
            العروض
          </button>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => onSelectCollection("wholesale")}
          >
            الجملة والكميات
          </button>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => onSelectCollection("new")}
          >
            وصل حديثاً
          </button>
        </div>

        {categories.map((cat) => (
          <details key={cat.id} className="pdp-accordion">
            <summary>{cat.name}</summary>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "6px",
                paddingBottom: "6px",
              }}
            >
              <button
                type="button"
                className="chip-btn"
                onClick={() => onSelectCategory(cat.id, "all")}
              >
                كل {cat.name}
              </button>
              {cat.subCategories.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  className="chip-btn"
                  onClick={() => onSelectCategory(cat.id, sub)}
                >
                  {sub}
                </button>
              ))}
            </div>
          </details>
        ))}
      </div>
    </aside>
  );
}
