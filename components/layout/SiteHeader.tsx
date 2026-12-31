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
          <Link href={withLang("/trips", locale)}>الرحلات</Link>\n          <Link href={withLang("/shipments", locale)}>شحناتي</Link>\n          <Link href={withLang("/requests", locale)}>الطلبات</Link>\n          <Link href={withLang("/bookings", locale)}>حجوزاتي</Link>\n          <Link href={withLang("/messages", locale)}>المحادثات</Link>\n          <Link href={withLang("/notifications", locale)}>الإشعارات</Link>\n          <Link href={withLang("/profile", locale)}>ملفي</Link>\n          <Link href={withLang("/login", locale)}>{messages.navLogin}</Link>
          <Link href={withLang("/register", locale)}>{messages.navRegister}</Link>
        </nav>
        <LanguageSwitcher current={locale} pathname={pathname} />
      </div>
    </header>
  );
}
