import Link from "next/link";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";
import { resolveLocale } from "@/lib/i18n/get-locale";

type PageProps = {
  searchParams?: Promise<{ lang?: string }>;
};

export default async function RegisterPage({ searchParams }: PageProps) {
  const params = searchParams ? await searchParams : {};
  const locale = resolveLocale(params.lang);
  const messages = getMessages(locale);
  const dir = getDirection(locale);
  const loginHref = locale === "ar" ? "/login" : `/login?lang=${locale}`;

  return (
    <main className="home" dir={dir} lang={locale}>
      <SiteHeader locale={locale} messages={messages} pathname="/register" />
      <h1>{messages.registerTitle}</h1>
      <RegisterForm messages={messages} />
      <p className="auth-switch">
        {messages.hasAccount}{" "}
        <Link href={loginHref}>{messages.loginTitle}</Link>
      </p>
    </main>
  );
}
