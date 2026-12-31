import type { Metadata } from "next";
import { defaultLocale } from "@/lib/locales";
import "./globals.css";

export const metadata: Metadata = {
  title: "KOSTR — سوق مشاركة سعة الأمتعة",
  description:
    "منصة دولية تربط المرسلين بالمسافرين الذين لديهم سعة متاحة في أمتعتهم. العربية والإنجليزية فقط في هذه المرحلة."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const dir = defaultLocale === "ar" ? "rtl" : "ltr";

  return (
    <html lang={defaultLocale} dir={dir}>
      <body>{children}</body>
    </html>
  );
}
