import type { Metadata, Viewport } from "next";
import { Cairo, Tajawal } from "next/font/google";
import "./globals.css";
import { BookmarksProvider } from "@/components/BookmarksProvider";
import { NewsExperienceProvider } from "@/components/NewsExperienceProvider";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["500", "600", "700", "800", "900"],
  variable: "--font-cairo",
  display: "swap",
});

const tajawal = Tajawal({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "700"],
  variable: "--font-tajawal",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "يوسفية بلس | بوابة الأخبار المحلية والوطنية",
    template: "%s | يوسفية بلس",
  },
  description:
    "منصة يوسفية بلس الإخبارية — تغطية شاملة ومستقلة لأخبار قضاء اليوسفية، بغداد، العراق والعالم، تقارير مصورة وفيديو لحظة بلحظة.",
  openGraph: {
    title: "يوسفية بلس | بوابة الأخبار المحلية والوطنية",
    description:
      "منصة يوسفية بلس الإخبارية — تغطية شاملة لأخبار قضاء اليوسفية، بغداد، العراق والعالم.",
    type: "website",
    locale: "ar_IQ",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#0b1628" },
    { media: "(prefers-color-scheme: dark)", color: "#070d18" },
  ],
};

const themeInitScript = `
(function () {
  try {
    var stored = localStorage.getItem('yp_theme');
    if (stored === 'dark' || stored === 'light') {
      document.documentElement.setAttribute('data-theme', stored);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.setAttribute('data-theme', 'light');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${cairo.variable} ${tajawal.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <BookmarksProvider>
          <NewsExperienceProvider>{children}</NewsExperienceProvider>
        </BookmarksProvider>
      </body>
    </html>
  );
}
