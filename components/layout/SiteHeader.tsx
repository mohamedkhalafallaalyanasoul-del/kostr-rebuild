import Link from "next/link";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import type { Locale } from "@/lib/locales";
import type { Messages } from "@/lib/i18n/messages";

type SiteHeaderProps = {
  locale: Locale;
  messages: Messages;
  pathname?: string;
};

function withLang(path: string, locale: Locale): string {
  if (locale === "ar") return path;
  const sep = path.includes("?") ? "&" : "?";
  return `${path}${sep}lang=${locale}`;
}

export function SiteHeader({ locale, messages, pathname = "/" }: SiteHeaderProps) {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href={withLang("/", locale)} className="brand">
          {messages.brand}
        </Link>
        <nav className="site-nav" aria-label="Main">
          <Link href={withLang("/trips", locale)}>{locale === "ar" ? "الرحلات" : "Trips"}</Link>
          <Link href={withLang("/matches", locale)}>{locale === "ar" ? "المطابقات" : "Matches"}</Link>
          <Link href={withLang("/shipments", locale)}>{locale === "ar" ? "شحناتي" : "My shipments"}</Link>
          <Link href={withLang("/requests", locale)}>{locale === "ar" ? "الطلبات" : "Requests"}</Link>
          <Link href={withLang("/bookings", locale)}>{locale === "ar" ? "حجوزاتي" : "Bookings"}</Link>
          <Link href={withLang("/messages", locale)}>{locale === "ar" ? "المحادثات" : "Messages"}</Link>
          <Link href={withLang("/notifications", locale)}>{locale === "ar" ? "الإشعارات" : "Notifications"}</Link>
          <Link href={withLang("/profile", locale)}>{locale === "ar" ? "ملفي" : "Profile"}</Link>
          <Link href={withLang("/verification", locale)}>{locale === "ar" ? "التحقق" : "Verification"}</Link>
          <Link href={withLang("/disputes", locale)}>{locale === "ar" ? "النزاعات" : "Disputes"}</Link>
          <Link href={withLang("/reviews", locale)}>{locale === "ar" ? "التقييمات" : "Reviews"}</Link>
          <Link href={withLang("/agency", locale)}>{locale === "ar" ? "الوكالات" : "Agencies"}</Link>
          <Link href={withLang("/admin", locale)}>{locale === "ar" ? "الإدارة" : "Admin"}</Link>
          <Link href={withLang("/safety", locale)}>{locale === "ar" ? "السلامة" : "Safety"}</Link>
          <Link href={withLang("/login", locale)}>{messages.navLogin}</Link>
          <Link href={withLang("/register", locale)}>{messages.navRegister}</Link>
        </nav>
        <LanguageSwitcher current={locale} pathname={pathname} />
      </div>
    </header>
  );
}
