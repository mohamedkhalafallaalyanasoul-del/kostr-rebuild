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
  const ar = locale === "ar";
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href={withLang("/", locale)} className="brand">
          {messages.brand}
        </Link>
        <nav className="site-nav" aria-label={ar ? "التنقل الرئيسي" : "Main navigation"}>
          <Link href={withLang("/dashboard", locale)}>{messages.navDashboard}</Link>
          <Link href={withLang("/trips", locale)}>{ar ? "الرحلات" : "Trips"}</Link>
          <Link href={withLang("/matches", locale)}>{ar ? "المطابقات" : "Matches"}</Link>
          <Link href={withLang("/shipments", locale)}>{ar ? "شحناتي" : "Shipments"}</Link>
          <Link href={withLang("/requests", locale)}>{ar ? "الطلبات والعروض" : "Requests & offers"}</Link>
          <Link href={withLang("/bookings", locale)}>{ar ? "الحجوزات" : "Bookings"}</Link>
          <details className="nav-more">
            <summary>{ar ? "المزيد" : "More"}</summary>
            <div className="nav-more-menu">
              <Link href={withLang("/messages", locale)}>{ar ? "المحادثات" : "Messages"}</Link>
              <Link href={withLang("/notifications", locale)}>{ar ? "الإشعارات" : "Notifications"}</Link>
              <Link href={withLang("/profile", locale)}>{ar ? "ملفي الشخصي" : "Profile"}</Link>
              <Link href={withLang("/verification", locale)}>{ar ? "التحقق من الهوية" : "Verification"}</Link>
              <Link href={withLang("/disputes", locale)}>{ar ? "النزاعات" : "Disputes"}</Link>
              <Link href={withLang("/reviews", locale)}>{ar ? "التقييمات" : "Reviews"}</Link>
              <Link href={withLang("/agency", locale)}>{ar ? "الوكالات" : "Agencies"}</Link>
              <Link href={withLang("/admin", locale)}>{ar ? "الإدارة" : "Admin"}</Link>
              <Link href={withLang("/safety", locale)}>{ar ? "السلامة" : "Safety"}</Link>
            </div>
          </details>
          <Link href={withLang("/login", locale)}>{messages.navLogin}</Link>
          <Link href={withLang("/register", locale)}>{messages.navRegister}</Link>
        </nav>
        <LanguageSwitcher current={locale} pathname={pathname} />
      </div>
    </header>
  );
}
