import type { Metadata, Viewport } from "next";
import "./globals.css";
import { StructuredData } from "@/components/seo/StructuredData";

const APP_BASE_URL =
  process.env.APP_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  "https://zarpayesh-five.vercel.app";

const SEO_TITLE = "زرپایش | پایش لحظه‌ای دلار، تتر، طلا ۱۸ عیار، سکه و نقره";
const SEO_DESCRIPTION =
  "ایستگاه حرفه‌ای پایش زنده قیمت دلار، تتر، یورو، درهم، طلا ۱۸ عیار، آبشده، نقره، سکه امامی و صندوق‌های طلا از TGJU همراه با نمودار تکنیکال مقایسه‌ای، حباب‌سنج سکه، ماشین‌حساب فاکتور و سبد دارایی.";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#090a0d" },
    { media: "(prefers-color-scheme: light)", color: "#f6f4ef" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(APP_BASE_URL),
  title: {
    default: SEO_TITLE,
    template: "%s | زرپایش (ZarPayesh)",
  },
  description: SEO_DESCRIPTION,
  applicationName: "زرپایش | ZarPayesh",
  category: "finance",
  keywords: [
    "قیمت لحظه ای دلار",
    "قیمت تتر امروز",
    "قیمت طلا ۱۸ عیار",
    "قیمت طلای آبشده",
    "قیمت سکه امامی",
    "حباب سکه",
    "محاسبه فاکتور طلا",
    "محاسبه مظنه و عیار",
    "قیمت نقره ۹۹۹",
    "صندوق طلای عیار",
    "انس جهانی طلا",
    "دلار مستتر در طلا",
    "نمودار تکنیکال دلار و طلا",
    "TGJU",
    "زرپایش",
    "ZarPayesh",
  ],
  authors: [{ name: "ZarPayesh Financial Workstation", url: APP_BASE_URL }],
  creator: "ZarPayesh",
  publisher: "ZarPayesh",
  alternates: {
    canonical: "/",
    languages: {
      "fa-IR": "/",
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "زرپایش",
  },
  formatDetection: {
    telephone: false,
    date: false,
    address: false,
    email: false,
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32", type: "image/x-icon" },
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/pwa-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/pwa-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: ["/favicon.ico"],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    title: SEO_TITLE,
    description: SEO_DESCRIPTION,
    url: "/",
    siteName: "زرپایش | ZarPayesh",
    locale: "fa_IR",
    type: "website",
    images: [
      {
        url: "/og-preview.png",
        width: 1200,
        height: 630,
        type: "image/png",
        alt: "زرپایش؛ پایش لحظه‌ای قیمت دلار، تتر، طلا ۱۸ عیار، سکه امامی و نمودار تکنیکال",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SEO_TITLE,
    description: SEO_DESCRIPTION,
    images: [
      {
        url: "/og-preview.png",
        width: 1200,
        height: 630,
        alt: "زرپایش؛ پایش لحظه‌ای قیمت دلار، طلا ۱۸ عیار و سکه امامی",
      },
    ],
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('zarpayesh.theme');var m=t==='light'?'light':'dark';document.documentElement.setAttribute('data-theme',m);}catch(e){document.documentElement.setAttribute('data-theme','dark');}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fa" dir="rtl" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link
          rel="preload"
          href="/fonts/Vazirmatn-Variable.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <StructuredData />
      </head>
      <body className="zp-grain font-sans text-zp-text antialiased selection:bg-zp-gold-soft selection:text-zp-gold-bright">
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
