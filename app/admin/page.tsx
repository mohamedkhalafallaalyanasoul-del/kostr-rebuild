import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { reviewAgencyApplicationAction, reviewAdCampaignAction, reviewVerificationAction, moderateReviewAction, resolveDisputeAction, reviewShipmentModerationAction } from "@/app/marketplace/actions";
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
  const [agencyResult, campaignResult, auditResult, verificationResult, reviewResult, disputeResult, shipmentResult] = await Promise.all([
    supabase.from("agencies").select("id,legal_name,display_name,registration_country,contact_email,created_at").eq("status", "pending").order("created_at", { ascending: true }).limit(100),
    supabase.from("advertising_campaigns").select("id,title,description,budget,currency_code,starts_at,ends_at,agency_id").eq("status", "pending_review").order("created_at", { ascending: true }).limit(100),
    supabase.from("admin_audit_logs").select("id,action,entity_type,entity_id,details,created_at").order("created_at", { ascending: false }).limit(100),
    supabase.from("user_verifications").select("id,user_id,document_type,document_path,submitted_at").eq("status", "pending").order("submitted_at", { ascending: true }).limit(100),
    supabase.from("reviews").select("id,booking_id,reviewer_id,reviewee_id,rating,comment,created_at").eq("status", "pending").order("created_at", { ascending: true }).limit(100),
    supabase.from("disputes").select("id,booking_id,opened_by,category,description,status,created_at").in("status", ["open", "under_review"]).order("created_at", { ascending: true }).limit(100),
    supabase.from("shipments").select("id,sender_id,origin_country,origin_city,destination_country,destination_city,weight_kg,item_category,item_description,created_at").eq("status", "open").eq("moderation_status", "pending").order("created_at", { ascending: true }).limit(100)
  ]);
  const verificationUrls = new Map<string, string>();
  const signedVerifications = await Promise.all((verificationResult.data ?? []).map(async (verification) => {
    const { data } = await supabase.storage.from("identity-documents").createSignedUrl(verification.document_path, 60);
    return data?.signedUrl ? [verification.id, data.signedUrl] as const : null;
  }));
  for (const signed of signedVerifications) {
    if (signed) verificationUrls.set(signed[0], signed[1]);
  }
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
        <h2>{en ? "Campaigns awaiting content review" : "الحملات الإعلانية بانتظار مراجعة المحتوى"}</h2>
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
        <h2>{en ? "Shipment safety review" : "مراجعة سلامة الشحنات"}</h2>
        {(shipmentResult.data ?? []).length === 0 ? <p className="muted">{en ? "No shipments awaiting moderation." : "لا توجد شحنات بانتظار المراجعة."}</p> : null}
        {(shipmentResult.data ?? []).map((shipment) => (
          <article className="market-card" key={shipment.id}>
            <h2>{shipment.origin_city}، {shipment.origin_country} ← {shipment.destination_city}، {shipment.destination_country}</h2>
            <p>{shipment.item_category} · {shipment.weight_kg} kg</p>
            <p>{shipment.item_description}</p>
            <p className="muted">{en ? "Sender ID" : "معرّف المرسل"}: {shipment.sender_id}</p>
            <form action={reviewShipmentModerationAction} className="auth-form compact-form">
              <input type="hidden" name="shipmentId" value={shipment.id} />
              <label className="field">{en ? "Moderation note" : "ملاحظة المراجعة"}<textarea name="note" rows={2} maxLength={1500} /></label>
              <div className="action-grid">
                <button className="btn primary" name="decision" value="approved" type="submit">{en ? "Approve and publish" : "موافقة ونشر"}</button>
                <button className="btn" name="decision" value="requires_changes" type="submit">{en ? "Request changes" : "طلب تعديل"}</button>
                <button className="btn" name="decision" value="rejected" type="submit">{en ? "Reject" : "رفض"}</button>
              </div>
            </form>
          </article>
        ))}
      </section>
      <section className="section">
        <h2>{en ? "Identity verification queue" : "طلبات التحقق من الهوية"}</h2>
        {(verificationResult.data ?? []).length === 0 ? <p className="muted">{en ? "No pending identity documents." : "لا توجد مستندات بانتظار المراجعة."}</p> : null}
        {(verificationResult.data ?? []).map((record) => (
          <article className="market-card" key={record.id}>
            <h2>{record.document_type}</h2>
            <p>{en ? "User ID" : "معرّف المستخدم"}: {record.user_id}</p>
            {verificationUrls.has(record.id) ? <p><a href={verificationUrls.get(record.id)} target="_blank" rel="noreferrer">{en ? "Open private document" : "فتح المستند الخاص"}</a></p> : null}
            <form action={reviewVerificationAction} className="auth-form compact-form">
              <input type="hidden" name="verificationId" value={record.id} />
              <label className="field">{en ? "Review note" : "ملاحظة المراجعة"}<textarea name="note" rows={2} maxLength={1000} /></label>
              <div className="action-grid">
                <button className="btn primary" name="decision" value="approved" type="submit">{en ? "Approve" : "موافقة"}</button>
                <button className="btn" name="decision" value="rejected" type="submit">{en ? "Reject" : "رفض"}</button>
                <button className="btn" name="decision" value="requires_resubmission" type="submit">{en ? "Request resubmission" : "طلب إعادة الإرسال"}</button>
              </div>
            </form>
          </article>
        ))}
      </section>
      <section className="section">
        <h2>{en ? "Reviews awaiting moderation" : "التقييمات بانتظار المراجعة"}</h2>
        {(reviewResult.data ?? []).length === 0 ? <p className="muted">{en ? "No reviews awaiting moderation." : "لا توجد تقييمات معلقة."}</p> : null}
        {(reviewResult.data ?? []).map((review) => (
          <article className="market-card" key={review.id}>
            <h2>{review.rating}/5</h2>
            <p>{review.comment || (en ? "No comment." : "دون تعليق.")}</p>
            <p className="muted">{review.reviewer_id} → {review.reviewee_id}</p>
            <form action={moderateReviewAction} className="auth-form compact-form">
              <input type="hidden" name="reviewId" value={review.id} />
              <label className="field">{en ? "Moderation note" : "ملاحظة الإدارة"}<textarea name="note" rows={2} maxLength={1000} /></label>
              <div className="action-grid">
                <button className="btn primary" name="decision" value="publish" type="submit">{en ? "Publish" : "نشر"}</button>
                <button className="btn" name="decision" value="hide" type="submit">{en ? "Hide" : "إخفاء"}</button>
              </div>
            </form>
          </article>
        ))}
      </section>
      <section className="section">
        <h2>{en ? "Dispute resolution queue" : "قائمة مراجعة النزاعات"}</h2>
        {(disputeResult.data ?? []).length === 0 ? <p className="muted">{en ? "No open disputes." : "لا توجد نزاعات مفتوحة."}</p> : null}
        {(disputeResult.data ?? []).map((dispute) => (
          <article className="market-card" key={dispute.id}>
            <h2>{dispute.category} · {dispute.status}</h2>
            <p>{dispute.description}</p>
            <p className="muted">{en ? "Booking" : "الحجز"}: {dispute.booking_id} · {en ? "Opened by" : "بواسطة"}: {dispute.opened_by}</p>
            <form action={resolveDisputeAction} className="auth-form compact-form">
              <input type="hidden" name="disputeId" value={dispute.id} />
              <label className="field">{en ? "Decision and resolution" : "القرار وملخص الحل"}<textarea name="resolution" rows={3} minLength={5} maxLength={5000} required /></label>
              <div className="action-grid">
                <button className="btn" name="decision" value="under_review" type="submit">{en ? "Keep under review" : "قيد المراجعة"}</button>
                <button className="btn primary" name="decision" value="resolved" type="submit">{en ? "Resolve" : "حل النزاع"}</button>
                <button className="btn" name="decision" value="rejected" type="submit">{en ? "Reject" : "رفض"}</button>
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
