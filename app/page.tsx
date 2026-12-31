import { SiteHeader } from "@/components/layout/SiteHeader";
import {
  defaultLocale,
  getDirection,
  getLocaleLabel,
  locales
} from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";
import { resolveLocale } from "@/lib/i18n/get-locale";

type HomePageProps = {
  searchParams?: Promise<{ lang?: string }>;
};

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = searchParams ? await searchParams : {};
  const locale = resolveLocale(params.lang);
  const messages = getMessages(locale);
  const dir = getDirection(locale);

  return (
    <main className="home" dir={dir} lang={locale}>
      <SiteHeader locale={locale} messages={messages} pathname="/" />

      <header className="hero">
        <p className="mark">{messages.brand}</p>
        <h1>{messages.tagline}</h1>
        <p className="lead">{messages.lead}</p>
      </header>

      <section className="section">
        <h2>{messages.ideaTitle}</h2>
        <p>{messages.ideaBody}</p>
      </section>

      <section className="section">
        <h2>{messages.statusTitle}</h2>
        <p>{messages.statusIntro}</p>
        <ul>
          {messages.statusItems.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p>{messages.statusNext}</p>
      </section>

      <section className="section">
        <h2>{messages.languagesTitle}</h2>
        <p>
          {messages.defaultLanguage}: {getLocaleLabel(defaultLocale)}
        </p>
        <p>
          {messages.supportedLanguages}: {locales.map(getLocaleLabel).join(" · ")}
        </p>
        <p className="muted">{messages.outOfScopeLanguages}</p>
      </section>

      <footer className="footer">
        <p>{messages.footer}</p>
      </footer>
    </main>
  );
}
