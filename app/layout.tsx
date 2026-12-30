import type { Metadata } from "next";
import { defaultLocale } from "@/lib/locales";
import "./globals.css";

export const metadata: Metadata = {
  title: "KOSTR",
  description: "أساس إعادة بناء سوق سعة الأمتعة. العربية والإنجليزية فقط. الميزات لم تُبنَ بعد."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const dir = defaultLocale === "ar" ? "rtl" : "ltr";

  return (
    <html lang={defaultLocale} dir={dir}>
      <body>{children}</body>
    </html>
  );
}
