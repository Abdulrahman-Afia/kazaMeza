"use client";

import React, { useState } from "react";
import type { Product } from "@/types/store";

interface ProductVisualProps {
  product: Product;
  colorHex?: string;
  imageUrl?: string;
}

export function ProductVisual({ product, colorHex, imageUrl }: ProductVisualProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const realImage = imageUrl || product.images?.[0];

  if (realImage && failedUrl !== realImage) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={realImage}
        alt={product.name}
        width={320}
        height={400}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailedUrl(realImage)}
      />
    );
  }

  const accent = colorHex || product.variants[0]?.hex || "#C84B76";

  const renderShape = () => {
    switch (product.visualType) {
      case "necklace":
        return (
          <>
            <path d="M90 60 Q160 190 230 60" fill="none" stroke={accent} strokeWidth="5" />
            <circle cx="160" cy="140" r="24" fill="#FDF9FA" stroke={accent} strokeWidth="3" />
            <path
              d="M160 140 c-6-8-14-10-16-4 s0 10 7 12 c-3 4 0 8 5 8 c3 0 4-4 4-6"
              fill="#C84B76"
            />
            <path
              d="M160 140 c6-8 14-10 16-4 s0 10-7 12 c3 4 0 8-5 8 c-3 0-4-4-4-6"
              fill="#C84B76"
            />
          </>
        );
      case "bracelet":
        return (
          <>
            <circle cx="160" cy="200" r="68" fill="none" stroke={accent} strokeWidth="8" />
            <circle cx="160" cy="132" r="10" fill="#FDF9FA" stroke="#ECDCE2" strokeWidth="2" />
            <circle cx="220" cy="170" r="9" fill="#FDF9FA" stroke="#ECDCE2" strokeWidth="2" />
            <circle cx="100" cy="170" r="9" fill="#FDF9FA" stroke="#ECDCE2" strokeWidth="2" />
          </>
        );
      case "earring":
        return (
          <>
            <circle cx="125" cy="195" r="42" fill="none" stroke={accent} strokeWidth="9" />
            <circle cx="195" cy="215" r="42" fill="none" stroke={accent} strokeWidth="9" />
          </>
        );
      case "scrunchie":
        return (
          <>
            <circle
              cx="160"
              cy="200"
              r="64"
              fill="none"
              stroke={accent}
              strokeWidth="34"
              strokeDasharray="18 7"
            />
            <circle cx="160" cy="200" r="32" fill="#F7ECF0" />
          </>
        );
      case "clips":
        return (
          <>
            <rect x="95" y="135" width="130" height="24" rx="12" fill={accent} />
            <rect x="95" y="185" width="130" height="24" rx="12" fill="#1F191C" opacity="0.88" />
            <rect x="95" y="235" width="130" height="24" rx="12" fill="#C9A26B" opacity="0.92" />
          </>
        );
      case "lipoil":
        return (
          <>
            <rect x="132" y="95" width="56" height="65" rx="10" fill="#1F191C" />
            <rect x="132" y="150" width="56" height="10" fill="#C9A26B" />
            <rect x="130" y="160" width="60" height="140" rx="16" fill={accent} opacity="0.88" />
            <rect x="142" y="185" width="10" height="90" rx="5" fill="#FFFFFF" opacity="0.45" />
          </>
        );
      case "brush":
        return (
          <>
            <rect x="148" y="175" width="24" height="140" rx="12" fill={accent} />
            <rect x="144" y="145" width="32" height="34" rx="4" fill="#C9A26B" />
            <path d="M132 145 Q160 70 188 145 Z" fill="#1F191C" opacity="0.88" />
          </>
        );
      case "sponge":
        return (
          <path
            d="M160 115 C195 160 212 225 196 262 C184 288 136 288 124 262 C108 225 125 160 160 115 Z"
            fill={accent}
          />
        );
      case "perfume":
        return (
          <>
            <rect x="135" y="88" width="50" height="36" rx="8" fill="#1F191C" />
            <rect x="147" y="124" width="26" height="18" fill="#C9A26B" />
            <rect
              x="100"
              y="142"
              width="120"
              height="158"
              rx="22"
              fill="#FFFFFF"
              stroke="#ECDCE2"
              strokeWidth="3"
            />
            <rect x="120" y="182" width="80" height="72" rx="10" fill={accent} opacity="0.22" />
            <text
              x="160"
              y="224"
              textAnchor="middle"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontSize="14"
              fontWeight="700"
              fill="#1F191C"
            >
              KAZA MEEZA
            </text>
          </>
        );
      case "blocks":
        return (
          <>
            <rect x="92" y="195" width="66" height="66" rx="10" fill={accent} />
            <rect x="164" y="195" width="66" height="66" rx="10" fill="#C9A26B" opacity="0.92" />
            <rect x="128" y="125" width="66" height="66" rx="10" fill="#1F191C" />
          </>
        );
      case "car":
        return (
          <>
            <rect x="82" y="195" width="156" height="52" rx="16" fill={accent} />
            <path d="M110 195 L130 155 L195 155 L215 195 Z" fill={accent} opacity="0.85" />
            <circle cx="118" cy="248" r="20" fill="#1F191C" />
            <circle cx="202" cy="248" r="20" fill="#1F191C" />
          </>
        );
      case "watch":
        return (
          <>
            <rect x="138" y="70" width="44" height="260" rx="14" fill={accent} />
            <circle cx="160" cy="200" r="54" fill="#FDF9FA" stroke="#C9A26B" strokeWidth="6" />
            <line
              x1="160"
              y1="200"
              x2="160"
              y2="168"
              stroke="#1F191C"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <line
              x1="160"
              y1="200"
              x2="184"
              y2="212"
              stroke="#C84B76"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </>
        );
      case "glasses":
        return (
          <>
            <rect x="72" y="175" width="76" height="52" rx="22" fill={accent} opacity="0.85" />
            <rect x="172" y="175" width="76" height="52" rx="22" fill={accent} opacity="0.85" />
            <path d="M148 195 Q160 185 172 195" fill="none" stroke="#C9A26B" strokeWidth="5" />
          </>
        );
      case "comb":
        return (
          <>
            <ellipse
              cx="160"
              cy="155"
              rx="52"
              ry="70"
              fill={accent}
              stroke="#C9A26B"
              strokeWidth="3"
            />
            <rect x="148" y="220" width="24" height="105" rx="12" fill="#1F191C" />
          </>
        );
      case "mirror":
        return (
          <>
            <circle cx="160" cy="195" r="72" fill={accent} stroke="#C9A26B" strokeWidth="4" />
            <circle cx="160" cy="195" r="58" fill="#FFFFFF" opacity="0.92" />
            <line
              x1="130"
              y1="165"
              x2="155"
              y2="190"
              stroke="#F7ECF0"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </>
        );
      case "sewing":
        return (
          <>
            <rect x="112" y="135" width="38" height="125" rx="8" fill={accent} />
            <rect x="170" y="135" width="38" height="125" rx="8" fill="#C84B76" opacity="0.88" />
            <rect x="104" y="128" width="54" height="14" rx="5" fill="#1F191C" />
            <rect x="162" y="128" width="54" height="14" rx="5" fill="#1F191C" />
          </>
        );
      case "lantern":
        return (
          <>
            <path d="M160 80 L195 130 L125 130 Z" fill="#1F191C" />
            <rect x="122" y="130" width="76" height="125" rx="8" fill={accent} />
            <rect x="142" y="152" width="36" height="80" rx="18" fill="#FDF4E3" />
            <rect x="112" y="255" width="96" height="22" rx="6" fill="#1F191C" />
          </>
        );
      case "lights":
        return (
          <>
            <path d="M60 140 Q160 220 260 140" fill="none" stroke="#1F191C" strokeWidth="3" />
            <circle cx="100" cy="166" r="14" fill={accent} />
            <circle cx="160" cy="182" r="16" fill={accent} />
            <circle cx="220" cy="166" r="14" fill={accent} />
          </>
        );
      case "giftbox":
      default:
        return (
          <>
            <rect x="85" y="155" width="150" height="135" rx="16" fill={accent} />
            <rect x="77" y="135" width="166" height="32" rx="10" fill="#1F191C" />
            <rect x="148" y="135" width="24" height="155" fill="#C9A26B" />
            <path
              d="M160 135 C135 100 105 122 140 135 M160 135 C185 100 215 122 180 135"
              fill="none"
              stroke="#C9A26B"
              strokeWidth="7"
              strokeLinecap="round"
            />
          </>
        );
    }
  };

  return (
    <svg viewBox="0 0 320 400" width="320" height="400" aria-hidden="true">
      <rect width="320" height="400" fill="#F7ECF0" />
      <circle cx="160" cy="200" r="115" fill="#FDF9FA" opacity="0.78" />
      {renderShape()}
    </svg>
  );
}

export function HeroFlatLayVisual() {
  return (
    <svg
      viewBox="0 0 600 480"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      aria-label="تشكيلة منتجات كذا ميزة"
    >
      <defs>
        <radialGradient id="satinBg" cx="50%" cy="45%" r="65%">
          <stop offset="0%" stopColor="#FDF9FA" />
          <stop offset="100%" stopColor="#F5DCE5" />
        </radialGradient>
      </defs>
      <rect width="600" height="480" fill="url(#satinBg)" />
      <circle cx="490" cy="95" r="135" fill="#C84B76" opacity="0.1" />
      <circle cx="110" cy="400" r="145" fill="#C9A26B" opacity="0.14" />

      {/* بوكس هدية وردي مخملي بشريط شامبين */}
      <g transform="translate(340, 230)">
        <rect x="0" y="30" width="170" height="140" rx="16" fill="#C84B76" />
        <rect x="-8" y="14" width="186" height="32" rx="10" fill="#1F191C" stroke="#C9A26B" strokeWidth="2" />
        <rect x="74" y="14" width="22" height="156" fill="#C9A26B" />
        <path
          d="M85 14 C65 -14 40 4 70 14 M85 14 C105 -14 130 4 100 14"
          fill="none"
          stroke="#C9A26B"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </g>

      {/* زجاجة برفان فاخرة */}
      <g transform="translate(95, 115)">
        <rect x="26" y="0" width="38" height="28" rx="6" fill="#1F191C" />
        <rect x="35" y="28" width="20" height="14" fill="#C9A26B" />
        <rect x="0" y="42" width="90" height="122" rx="18" fill="#FFFFFF" stroke="#ECDCE2" strokeWidth="3" />
        <rect x="14" y="72" width="62" height="58" rx="8" fill="#F7ECF0" stroke="#C9A26B" strokeWidth="2" />
        <text
          x="45"
          y="105"
          textAnchor="middle"
          fontFamily="Plus Jakarta Sans, sans-serif"
          fontSize="11"
          fontWeight="700"
          fill="#1F191C"
        >
          KM
        </text>
      </g>

      {/* عقد فراشة ذهبي */}
      <g transform="translate(245, 70)">
        <path d="M15 0 Q85 110 155 0" fill="none" stroke="#C9A26B" strokeWidth="3.5" />
        <circle cx="85" cy="58" r="18" fill="#FDF9FA" stroke="#C9A26B" strokeWidth="2.5" />
        <path d="M85 58 c-4-6-10-8-12-4 s0 8 5 9 c-2 3 0 6 4 6 c2 0 3-3 3-5" fill="#C84B76" />
        <path d="M85 58 c4-6 10-8 12-4 s0 8-5 9 c2 3 0 6-4 6 c-2 0-3-3-3-5" fill="#C84B76" />
      </g>

      {/* توكة ساتان وردية */}
      <g transform="translate(110, 315)">
        <circle
          cx="48"
          cy="48"
          r="42"
          fill="none"
          stroke="#C84B76"
          strokeWidth="22"
          strokeDasharray="14 6"
          opacity="0.82"
        />
        <circle cx="48" cy="48" r="22" fill="#F7ECF0" />
      </g>

      {/* ليب أويل أسود ووردي */}
      <g transform="translate(230, 305) rotate(-14)">
        <rect x="0" y="0" width="26" height="42" rx="6" fill="#1F191C" />
        <rect x="0" y="38" width="26" height="5" fill="#C9A26B" />
        <rect x="0" y="43" width="26" height="67" rx="8" fill="#C84B76" opacity="0.9" />
      </g>
    </svg>
  );
}
