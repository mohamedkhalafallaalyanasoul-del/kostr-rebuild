import Link from "next/link";
import { createShipmentAction } from "@/app/marketplace/actions";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";
import { resolveLocale } from "@/lib/i18n/get-locale";

export default async function NewShipmentPage({ searchParams }: { searchParams: Promise<{ error?: string; lang?: string }> }) {
  const { error, lang } = await searchParams;
  const locale = resolveLocale(lang);
  const messages = getMessages(locale);
  return (
    <main className="home" dir={getDirection(locale)} lang={locale}>
      <SiteHeader locale={locale} messages={messages} pathname="/shipments/new" />
      <p className="mark">SENDER</p>
      <h1>إنشاء شحنة جديدة</h1>
      <p className="muted">صف الغرض بوضوح، ولا تُدرج أي مواد محظورة أو غير قانونية. <Link href="/safety">راجع إرشادات الأغراض المحظورة والمقيدة.</Link></p>
      {error ? <p className="form-error">تعذر إنشاء الشحنة. راجع البيانات وتأكد من إعداد قاعدة البيانات وصلاحيات الحساب.</p> : null}
      <form action={createShipmentAction} className="auth-form">
        <label className="field">بلد الاستلام<input name="originCountry" required maxLength={120} /></label>
        <label className="field">مدينة الاستلام<input name="originCity" required maxLength={120} /></label>
        <label className="field">بلد التسليم<input name="destinationCountry" required maxLength={120} /></label>
        <label className="field">مدينة التسليم<input name="destinationCity" required maxLength={120} /></label>
        <label className="field">موعد التسليم للمسافر (UTC، اختياري)<input name="requestedHandoverAt" type="datetime-local" /></label>
        <label className="field">الوزن بالكيلوغرام<input name="weightKg" type="number" min="0.001" max="500" step="0.001" required /></label>
        <label className="field">فئة الغرض<input name="itemCategory" required maxLength={500} /></label>
        <label className="field">وصف دقيق للغرض<textarea name="itemDescription" required rows={4} maxLength={500} /></label>
        <label className="field">القيمة المعلنة (اختياري)<input name="declaredValue" type="number" min="0" step="0.01" /></label>
        <label className="field">العملة (مثال USD)<input name="currencyCode" defaultValue="USD" minLength={3} maxLength={3} required /></label>
        <label className="field checkbox"><input type="checkbox" name="confirmContentsKnown" required /> أؤكد أنني أعرف محتويات الشحنة، وصفي صحيح، ولا تحتوي على مواد محظورة أو غير قانونية.</label>
        <button className="btn primary" type="submit">نشر الشحنة</button>
      </form>
      <Link href="/dashboard">العودة إلى لوحة التحكم</Link>
    </main>
  );
}
