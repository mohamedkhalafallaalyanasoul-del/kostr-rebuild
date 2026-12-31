import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAgencyApplicationAction } from "@/app/marketplace/actions";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";
import { resolveLocale } from "@/lib/i18n/get-locale";

export default async function AgencyPage({ searchParams }: { searchParams: Promise<{ lang?: string; error?: string; submitted?: string }> }) {
  const params = await searchParams;
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: agency } = await supabase.from("agencies")
    .select("id,legal_name,display_name,registration_country,status,review_note,created_at")
    .eq("owner_id", user.id).maybeSingle();
  const locale = resolveLocale(params.lang);
  const en = locale === "en";
  const messages = getMessages(locale);
  return (
    <main className="home" dir={getDirection(locale)} lang={locale}>
      <SiteHeader locale={locale} messages={messages} pathname="/agency" />
      <p className="mark">AGENCY PARTNER</p>
      <h1>{en ? "Agency account" : "حساب الوكالة"}</h1>
      {params.submitted ? <p className="form-success">{en ? "Application submitted for review." : "تم إرسال طلب الوكالة للمراجعة."}</p> : null}
      {params.error ? <p className="form-error">{en ? "Could not submit the application. Check your details or existing application." : "تعذر إرسال الطلب. تحقق من البيانات أو من وجود طلب سابق."}</p> : null}
      {agency ? (
        <section className="market-card">
          <h2>{agency.display_name}</h2>
          <p>{en ? "Legal name" : "الاسم القانوني"}: {agency.legal_name}</p>
          <p>{en ? "Country" : "الدولة"}: {agency.registration_country}</p>
          <p>{en ? "Application status" : "حالة الطلب"}: {agency.status}</p>
          {agency.review_note ? <p>{agency.review_note}</p> : null}
          {agency.status === "approved" ? <p><Link className="btn primary" href="/agency/ads">{en ? "Manage paid advertisements" : "إدارة الإعلانات المدفوعة"}</Link></p> : null}
        </section>
      ) : (
        <form action={createAgencyApplicationAction} className="auth-form">
          <p className="muted">{en ? "Submit your agency details. An administrator must review and approve the application before you can create paid campaigns." : "أرسل بيانات الوكالة. يجب أن تراجع الإدارة الطلب وتوافق عليه قبل إنشاء الحملات الإعلانية المدفوعة."}</p>
          <label className="field">{en ? "Legal name" : "الاسم القانوني"}<input name="legalName" required minLength={2} maxLength={180} /></label>
          <label className="field">{en ? "Public display name" : "الاسم الظاهر للجمهور"}<input name="displayName" required minLength={2} maxLength={120} /></label>
          <label className="field">{en ? "Registration country" : "بلد التسجيل"}<input name="registrationCountry" required maxLength={120} /></label>
          <label className="field">{en ? "Registration number (optional)" : "رقم التسجيل (اختياري)"}<input name="registrationNumber" maxLength={120} /></label>
          <label className="field">{en ? "Contact email" : "البريد الإلكتروني للتواصل"}<input name="contactEmail" type="email" required maxLength={254} /></label>
          <label className="field">{en ? "Contact phone" : "رقم الهاتف"}<input name="contactPhone" type="tel" maxLength={32} /></label>
          <label className="field">{en ? "Website (HTTPS)" : "الموقع الإلكتروني (HTTPS)"}<input name="websiteUrl" type="url" maxLength={500} /></label>
          <button className="btn primary" type="submit">{en ? "Submit agency application" : "إرسال طلب الوكالة"}</button>
        </form>
      )}
      <Link href="/dashboard">{en ? "Dashboard" : "لوحة التحكم"}</Link>
    </main>
  );
}
