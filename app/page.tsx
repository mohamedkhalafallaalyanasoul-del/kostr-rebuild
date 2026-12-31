import Link from "next/link";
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
  const en = locale === "en";

  return (
    <main className="home" dir={dir} lang={locale}>
      <SiteHeader locale={locale} messages={messages} pathname="/" />

      <header className="hero">
        <p className="mark">{messages.brand}</p>
        <h1>{messages.tagline}</h1>
        <p className="lead">{messages.lead}</p>
        <div className="action-grid">
          <Link className="action-card" href={locale === "en" ? "/trips?lang=en" : "/trips"}>
            <strong>{en ? "Explore available trips" : "استكشف الرحلات المتاحة"}</strong>
            <span>{en ? "Find travelers with available luggage capacity." : "اعثر على مسافرين لديهم سعة متاحة في الأمتعة."}</span>
          </Link>
          <Link className="action-card" href={locale === "en" ? "/shipments/new?lang=en" : "/shipments/new"}>
            <strong>{en ? "Send a shipment" : "أرسل شحنتك"}</strong>
            <span>{en ? "Describe your shipment and request a match." : "أدخل تفاصيل شحنتك واطلب مطابقتها مع رحلة."}</span>
          </Link>
        </div>
        <p>
          <Link className="btn primary" href={locale === "en" ? "/register?lang=en" : "/register"}>
            {en ? "Create your KOSTR account" : "أنشئ حسابك في KOSTR"}
          </Link>
        </p>
      </header>

      <section className="section">
        <h2>{en ? "How KOSTR works" : "كيف يعمل KOSTR؟"}</h2>
        <div className="action-grid">
          <article className="market-card">
            <h3>{en ? "1. Travelers publish trips" : "١. المسافر ينشر رحلته"}</h3>
            <p>{en ? "Add the route, departure date, available weight and price per kilogram." : "أضف المسار وموعد المغادرة والوزن المتاح والسعر لكل كيلوغرام."}</p>
          </article>
          <article className="market-card">
            <h3>{en ? "2. Senders publish shipments" : "٢. المرسل ينشر شحنته"}</h3>
            <p>{en ? "Describe the contents accurately. Shipments go through safety review before matching." : "صف المحتويات بدقة. تمر الشحنات بمراجعة السلامة قبل إتاحتها للمطابقة."}</p>
          </article>
          <article className="market-card">
            <h3>{en ? "3. Match and agree" : "٣. المطابقة والاتفاق"}</h3>
            <p>{en ? "Review suitable routes, send a request, and discuss an offer through the platform." : "راجع المسارات المناسبة وأرسل طلبًا وناقش العرض عبر المنصة."}</p>
          </article>
          <article className="market-card">
            <h3>{en ? "4. Track the booking" : "٤. متابعة الحجز"}</h3>
            <p>{en ? "Use booking messages, milestone confirmations and delivery evidence." : "استخدم محادثة الحجز وتأكيدات المراحل وإثباتات التسليم."}</p>
          </article>
        </div>
      </section>

      <section className="section">
        <h2>{en ? "Safety first" : "السلامة أولًا"}</h2>
        <p>{en ? "Never send or carry unknown, prohibited or illegal items. Check airline and customs rules for every route." : "لا ترسل أو تحمل أغراضًا مجهولة أو محظورة أو غير قانونية. تحقق من قواعد شركات الطيران والجمارك لكل مسار."}</p>
        <Link href={locale === "en" ? "/safety?lang=en" : "/safety"}>{en ? "Read safety guidance" : "اقرأ إرشادات السلامة"}</Link>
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
