import type { Metadata } from "next";
import { Alexandria, IBM_Plex_Sans_Arabic, Plus_Jakarta_Sans } from "next/font/google";
import storeData from "@/data/store.json";
import "./globals.css";
import { CursorGlow } from "@/components/CursorGlow";

const alexandria = Alexandria({
  subsets: ["arabic", "latin"],
  weight: ["600", "700"],
  variable: "--font-alexandria",
  display: "swap",
});

const ibmPlexSansArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${storeData.config.storeName} | ${storeData.config.englishName} — ${storeData.config.tagline}`,
  description: storeData.brand.heroDescription,
  icons: {
    icon: "/images/logo.jpeg",
  },
  openGraph: {
    title: `${storeData.config.storeName} | ${storeData.config.englishName} — ${storeData.config.tagline}`,
    description: storeData.brand.heroDescription,
    type: "website",
    locale: "ar_EG",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${alexandria.variable} ${ibmPlexSansArabic.variable} ${plusJakartaSans.variable}`}
    >
      <body>
        <noscript>
          <div className="noscript-bar">
            لتصفح السلة والمنتجات بأفضل شكل يرجى تفعيل JavaScript، أو يمكنك الطلب مباشرة عبر{" "}
            <a
              href={`https://wa.me/${storeData.config.whatsappNumber}`}
              style={{ fontWeight: 700, textDecoration: "underline" }}
            >
              واتساب {storeData.config.storeName}
            </a>
            .
          </div>
        </noscript>
        {children}
        <CursorGlow />
      </body>
    </html>
  );
}
