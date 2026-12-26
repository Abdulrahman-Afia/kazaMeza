"use client";

import { useState } from "react";
import { normalizeImageUrl } from "@/lib/googleSheetsCatalog";

/**
 * صورة القسم. لو الصورة مش موجودة أو فشل تحميلها بنرجّع null،
 * فتظهر الخلفية الملوّنة والأيقونة اللي تحتها من غير أي شكل مكسور.
 */
export function CategoryImage({ src }: { src: string }) {
  const url = normalizeImageUrl(src);
  const [failed, setFailed] = useState(false);

  if (!url || failed) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={(el) => {
        // لو الصورة فشلت قبل ما React يربط الحدث (أول تحميل)
        if (el && el.complete && el.naturalWidth === 0) setFailed(true);
      }}
      className="cat-photo"
      src={url}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}
