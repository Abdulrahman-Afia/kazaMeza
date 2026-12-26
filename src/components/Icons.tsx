import React from "react";
import {
  CheckCircle2,
  Gamepad2,
  Gem,
  Layers,
  MessageCircle,
  Moon,
  Package,
  Ribbon,
  Sparkles,
  SprayCan,
  Tag,
  Watch,
  Wrench,
} from "lucide-react";

export function BrandLogoImage({
  alt = "شعار كذا ميزة",
  size = 44,
}: {
  alt?: string;
  size?: number;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/logo.jpeg"
      alt={alt}
      width={size}
      height={size}
    />
  );
}

export function CategoryIcon({ iconName, size = 22 }: { iconName: string; size?: number }) {
  const props = { size, strokeWidth: 1.75, "aria-hidden": true as const };
  switch (iconName) {
    case "gem":
      return <Gem {...props} />;
    case "ribbon":
      return <Ribbon {...props} />;
    case "sparkles":
      return <Sparkles {...props} />;
    case "spray":
      return <SprayCan {...props} />;
    case "gamepad":
      return <Gamepad2 {...props} />;
    case "watch":
      return <Watch {...props} />;
    case "wrench":
      return <Wrench {...props} />;
    case "moon":
      return <Moon {...props} />;
    case "layers":
      return <Layers {...props} />;
    default:
      return <Gem {...props} />;
  }
}

export function TrustIcon({ iconName, size = 22 }: { iconName: string; size?: number }) {
  const props = { size, strokeWidth: 1.75, "aria-hidden": true as const };
  switch (iconName) {
    case "package":
      return <Package {...props} />;
    case "tag":
      return <Tag {...props} />;
    case "message":
      return <MessageCircle {...props} />;
    case "check":
      return <CheckCircle2 {...props} />;
    default:
      return <Package {...props} />;
  }
}
