import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { reviewAgencyApplicationAction, reviewAdCampaignAction, reviewVerificationAction, moderateReviewAction, resolveDisputeAction } from "@/app/marketplace/actions";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";
import { resolveLocale } from "@/lib/i18n/get-locale";

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ lang?: string; error?: string; updated?: string }> }) {
  const params = await searchParams;
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: adminRole } = await supabase.from("user_roles")
    .select("role").eq("user_id", user.id).eq("role", "admin").maybeSingle();
  if (!adminRole) redirect("/dashboard");
  const [agencyResult, campaignResult, auditResult, verificationResult, reviewResult, disputeResult] = await Promise.all([
    supabase.from("agencies").select("id,legal_name,display_name,registration_country,contact_email,created_at").eq("status", "pending").order("created_at", { ascending: true }).limit(100),
    supabase.from("advertising_campaigns").select("id,title,description,budget,currency_code,starts_at,ends_at,agency_id").eq("status", "pending_review").order("created_at", { ascending: true }).limit(100),
    supabase.from("admin_audit_logs").select("id,action,entity_type,entity_id,details,created_at").order("created_at", { ascending: false }).limit(100)
  ]);
  const locale = resolveLocale(params.lang);
  const en = locale === "en";
  const messages = getMessages(locale);
  return (
    <main className="home" dir={getDirection(locale)} lang={locale}>
      <SiteHeader locale={locale} messages={messages} pathname="/admin" />
      <p className="mark">PLATFORM OPERATIONS</p>
      <h1>{en ? "Administration" : "إدارة المنصة"}</h1>
      {params.updated ? <p className="form-success">{en ? "Review decision saved." : "تم حفظ قرار المراجعة."}</p> : null}
      {params.error ? <p className="form-error">{en ? "The operation could not be completed." : "تعذر تنفيذ العملية."}</p> : null}
      <section className="section">
        <h2>{en ? "Agency applications awaiting review" : "طلبات الوكالات بانتظار المراجعة"}</h2>
        {(agencyResult.data ?? []).length === 0 ? <p className="muted">{en ? "No pending agency applications." : "لا توجد طلبات وكالات معلقة."}</p> : null}
        {(agencyResult.data ?? []).map((agency) => (
          <article className="market-card" key={agency.id}>
            <h2>{agency.display_name}</h2>
            <p>{agency.legal_name} · {agency.registration_country}</p>
            <p>{agency.contact_email}</p>
            <form action={reviewAgencyApplicationAction} className="auth-form compact-form">
              <input type="hidden" name="agencyId" value={agency.id} />
              <label className="field">{en ? "Review note" : "ملاحظة المراجعة"}<textarea name="note" rows={2} maxLength={1000} /></label>
              <div className="action-grid">
                <button className="btn primary" name="decision" value="approve" type="submit">{en ? "Approve" : "موافقة"}</button>
                <button className="btn" name="decision" value="reject" type="submit">{en ? "Reject" : "رفض"}</button>
              </div>
            </form>
          </article>
        ))}
      </section>
      <section className="section">
        <h2>{en ? "Paid campaigns awaiting review" : "الحملات المدفوعة بانتظار المراجعة"}</h2>
        {(campaignResult.data ?? []).length === 0 ? <p className="muted">{en ? "No campaigns awaiting review." : "لا توجد حملات بانتظار المراجعة."}</p> : null}
        {(campaignResult.data ?? []).map((campaign) => (
          <article className="market-card" key={campaign.id}>
            <h2>{campaign.title}</h2>
            <p>{campaign.description}</p>
            <p>{campaign.budget} {campaign.currency_code} · {new Date(campaign.starts_at).toLocaleString(en ? "en" : "ar")} — {new Date(campaign.ends_at).toLocaleString(en ? "en" : "ar")}</p>
            <form action={reviewAdCampaignAction} className="auth-form compact-form">
              <input type="hidden" name="campaignId" value={campaign.id} />
              <label className="field">{en ? "Review note" : "ملاحظة المراجعة"}<textarea name="note" rows={2} maxLength={1000} /></label>
              <div className="action-grid">
                <button className="btn primary" name="decision" value="approve" type="submit">{en ? "Approve" : "موافقة"}</button>
                <button className="btn" name="decision" value="reject" type="submit">{en ? "Reject" : "رفض"}</button>
              </div>
            </form>
          </article>
        ))}
      </section>
      <section className="section">
        <h2>{en ? "Recent audit activity" : "سجل الإدارة الأخير"}</h2>
        {(auditResult.data ?? []).map((entry) => (
          <article className="market-card" key={entry.id}>
            <p>{entry.action} · {entry.entity_type} · {entry.entity_id}</p>
            <p className="muted">{new Date(entry.created_at).toLocaleString(en ? "en" : "ar")}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
