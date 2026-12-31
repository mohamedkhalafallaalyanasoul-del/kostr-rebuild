import Link from "next/link";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { LoginForm } from "@/components/auth/LoginForm";
import { getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";
import { resolveLocale } from "@/lib/i18n/get-locale";

type PageProps = {
  searchParams?: Promise<{ lang?: string }>;
};

export default async function LoginPage({ searchParams }: PageProps) {
  const params = searchParams ? await searchParams : {};
  const locale = resolveLocale(params.lang);
  const messages = getMessages(locale);
  const dir = getDirection(locale);
  const registerHref = locale === "ar" ? "/register" : `/register?lang=${locale}`;

  return (
    <main className="home" dir={dir} lang={locale}>
      <SiteHeader locale={locale} messages={messages} pathname="/login" />
      <h1>{messages.loginTitle}</h1>
      <LoginForm messages={messages} />
      <p className="auth-switch">
        {messages.noAccount}{" "}
        <Link href={registerHref}>{messages.registerTitle}</Link>
      </p>
    </main>
  );
}
