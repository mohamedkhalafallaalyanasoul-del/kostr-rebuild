import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdCampaignAction, submitAdCampaignAction } from "@/app/marketplace/actions";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";
import { resolveLocale } from "@/lib/i18n/get-locale";

export default async function AgencyAdsPage({ searchParams }: { searchParams: Promise<{ lang?: string; error?: string; created?: string; submitted?: string }> }) {
  const params = await searchParams;
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: agency } = await supabase.from("agencies")
    .select("id,status,display_name").eq("owner_id", user.id).maybeSingle();
  if (!agency || agency.status !== "approved") redirect("/agency");
  const { data: campaigns } = await supabase.from("advertising_campaigns")
    .select("id,title,description,budget,currency_code,starts_at,ends_at,status,payment_status,impressions,clicks,review_note")
    .eq("agency_id", agency.id).order("created_at", { ascending: false }).limit(100);
  const locale = resolveLocale(params.lang);
  const en = locale === "en";
  const messages = getMessages(locale);
  return (
    <main className="home" dir={getDirection(locale)} lang={locale}>
      <SiteHeader locale={locale} messages={messages} pathname="/agency/ads" />
      <p className="mark">PAID ADVERTISING</p>
      <h1>{en ? "Campaign manager" : "إدارة الحملات الإعلانية"}</h1>
      <p className="muted">{en ? "Campaigns are paid promotions, not part of ordinary free listings. A campaign only becomes visible after approval, verified payment, and its scheduled start." : "الحملات ترويج مدفوع وليست جزءًا من النشر العادي المجاني. لا يظهر الإعلان إلا بعد الموافقة وتأكيد الدفع وبدء موعد الحملة."}</p>
      {params.created ? <p className="form-success">{en ? "Draft campaign created." : "تم إنشاء مسودة الحملة."}</p> : null}
      {params.submitted ? <p className="form-success">{en ? "Campaign submitted for moderation." : "تم إرسال الحملة للمراجعة."}</p> : null}
      {params.error ? <p className="form-error">{en ? "Could not complete campaign action." : "تعذر تنفيذ العملية على الحملة."}</p> : null}
      <section className="section">
        <h2>{en ? "Create a campaign draft" : "إنشاء مسودة حملة"}</h2>
        <form action={createAdCampaignAction} className="auth-form">
          <input type="hidden" name="agencyId" value={agency.id} />
          <label className="field">{en ? "Campaign title" : "عنوان الحملة"}<input name="title" required minLength={3} maxLength={120} /></label>
          <label className="field">{en ? "Ad description" : "وصف الإعلان"}<textarea name="description" rows={3} required minLength={10} maxLength={1000} /></label>
          <label className="field">{en ? "Destination URL (HTTPS)" : "رابط الوجهة (HTTPS)"}<input name="destinationUrl" type="url" required maxLength={1000} /></label>
          <label className="field">{en ? "Campaign budget" : "ميزانية الحملة"}<input name="budget" type="number" min="0.01" max="100000000" step="0.01" required /></label>
          <label className="field">{en ? "Currency (e.g. USD)" : "العملة (مثال USD)"}<input name="currencyCode" defaultValue="USD" minLength={3} maxLength={3} required /></label>
          <label className="field">{en ? "Start date/time (UTC)" : "بداية الحملة (UTC)"}<input name="startsAt" type="datetime-local" required /></label>
          <label className="field">{en ? "End date/time (UTC)" : "نهاية الحملة (UTC)"}<input name="endsAt" type="datetime-local" required /></label>
          <button className="btn primary" type="submit">{en ? "Save draft" : "حفظ المسودة"}</button>
        </form>
      </section>
      <section className="section">
        <h2>{en ? "Your campaigns" : "حملاتك"}</h2>
        {(campaigns ?? []).length === 0 ? <p className="muted">{en ? "No campaigns yet." : "لا توجد حملات حتى الآن."}</p> : null}
        {(campaigns ?? []).map((campaign) => (
          <article className="market-card" key={campaign.id}>
            <h2>{campaign.title}</h2>
            <p>{campaign.description}</p>
            <p>{en ? "Budget" : "الميزانية"}: {campaign.budget} {campaign.currency_code}</p>
            <p>{en ? "Schedule" : "الجدول"}: {new Date(campaign.starts_at).toLocaleString(en ? "en" : "ar")} — {new Date(campaign.ends_at).toLocaleString(en ? "en" : "ar")}</p>
            <p>{en ? "Status" : "الحالة"}: {campaign.status} · {en ? "Payment" : "الدفع"}: {campaign.payment_status}</p>
            <p>{en ? "Impressions" : "مرات الظهور"}: {campaign.impressions} · {en ? "Clicks" : "النقرات"}: {campaign.clicks}</p>
            {campaign.review_note ? <p>{campaign.review_note}</p> : null}
            {["draft", "rejected"].includes(campaign.status) ? (
              <form action={submitAdCampaignAction}>
                <input type="hidden" name="campaignId" value={campaign.id} />
                <button className="btn" type="submit">{en ? "Submit for review" : "إرسال للمراجعة"}</button>
              </form>
            ) : null}
          </article>
        ))}
      </section>
    </main>
  );
}
