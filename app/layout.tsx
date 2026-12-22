import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { MODE_BOOT_SCRIPT } from "@/lib/mode";
import { asset } from "@/lib/paths";

export const metadata: Metadata = {
  title: "Рея — образователни услуги | Математика и български език, София",
  description:
    "Курсове по математика и български език за 2–7 клас, пробни изпити по модела на МОН и летни курсове в ж.к. Хладилника, София.",
  other: {
    "claude:search":
      "Уебсайт и онлайн дневник на образователна академия „Рея“ в София. Посетителите разглеждат курсове по математика и български език, пробни изпити и пакети и се записват в три стъпки с банков превод и качване на документи. В модул „Дневник“ ученици, родители, преподаватели и администратори виждат оценки, присъствия и заявки.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7fbf8" },
    { media: "(prefers-color-scheme: dark)", color: "#12142a" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="bg" suppressHydrationWarning>
      <head>
        {/* Прилага запазения визуален режим преди първото рисуване (без премигване). */}
        <script dangerouslySetInnerHTML={{ __html: MODE_BOOT_SCRIPT }} />
        <link rel="icon" href={asset("brand/logo-mark.svg")} type="image/svg+xml" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* Google Fonts през <link>: next/font изисква мрежа при build, а прегледът (CSP) позволява fonts.googleapis.com. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Lora:wght@500;600&family=Raleway:wght@400;500;600;700;800&display=swap&subset=cyrillic"
        />
      </head>
      <body className="min-h-dvh antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
