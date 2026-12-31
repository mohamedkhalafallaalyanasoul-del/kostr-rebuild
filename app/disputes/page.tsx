import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { openDisputeAction, uploadDisputeEvidenceAction } from "@/app/marketplace/actions";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";
import { resolveLocale } from "@/lib/i18n/get-locale";

type Dispute = {
  id: string; booking_id: string; opened_by: string; category: string;
  description: string; status: string; created_at: string;
  dispute_evidence: { id: string; note: string; created_at: string; storage_path: string }[] | null;
};

export default async function DisputesPage({ searchParams }: { searchParams: Promise<{ lang?: string; error?: string; opened?: string; evidence?: string }> }) {
  const params = await searchParams;
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: bookingRows } = await supabase.from("bookings")
    .select("id,status,trips(origin_city,destination_city),shipments(item_category)")
    .in("status", ["confirmed", "ready_for_handover", "in_progress", "delivered"])
    .order("created_at", { ascending: false });
  const eligibleBookings = (bookingRows ?? []) as unknown as {
    id: string; status: string;
    trips: { origin_city: string; destination_city: string } | null;
    shipments: { item_category: string } | null;
  }[];
  const { data: disputeRows } = await supabase.from("disputes")
    .select("id,booking_id,opened_by,category,description,status,created_at,dispute_evidence(id,note,created_at,storage_path)")
    .order("created_at", { ascending: false });
  const disputes = (disputeRows ?? []) as unknown as Dispute[];
  const locale = resolveLocale(params.lang);
  const messages = getMessages(locale);
  const en = locale === "en";
  const evidenceUrls = new Map<string, string>();
  const evidenceItems = disputes.flatMap((dispute) => dispute.dispute_evidence ?? []);
  const signedEvidence = await Promise.all(evidenceItems.map(async (evidence) => {
    const { data } = await supabase.storage.from("dispute-evidence").createSignedUrl(evidence.storage_path, 60);
    return data?.signedUrl ? [evidence.id, data.signedUrl] as const : null;
  }));
  for (const signed of signedEvidence) {
    if (signed) evidenceUrls.set(signed[0], signed[1]);
  }
  return (
    <main className="home" dir={getDirection(locale)} lang={locale}>
      <SiteHeader locale={locale} messages={messages} pathname="/disputes" />
      <p className="mark">DISPUTE RESOLUTION</p>
      <h1>{en ? "Disputes" : "النزاعات"}</h1>
      {params.opened ? <p className="form-success">{en ? "Dispute opened." : "تم فتح النزاع."}</p> : null}
      {params.evidence ? <p className="form-success">{en ? "Evidence uploaded." : "تم رفع الإثبات."}</p> : null}
      {params.error ? <p className="form-error">{en ? "Could not complete the action. Check booking status and file details." : "تعذر تنفيذ العملية. تحقق من حالة الحجز وبيانات الملف."}</p> : null}
      <section className="section">
        <h2>{en ? "Open a dispute" : "فتح نزاع"}</h2>
        {eligibleBookings.length === 0 ? <p className="muted">{en ? "No eligible bookings are available." : "لا توجد حجوزات مؤهلة لفتح نزاع."}</p> : null}
        {eligibleBookings.map((booking) => (
          <form action={openDisputeAction} className="auth-form market-card" key={booking.id}>
            <input type="hidden" name="bookingId" value={booking.id} />
            <p>{booking.shipments?.item_category ?? (en ? "Shipment" : "شحنة")} · {booking.trips?.origin_city ?? "—"} ← {booking.trips?.destination_city ?? "—"}</p>
            <label className="field">{en ? "Dispute category" : "نوع النزاع"}<input name="category" required minLength={2} maxLength={80} /></label>
            <label className="field">{en ? "Describe the issue" : "اشرح المشكلة"}<textarea name="description" required minLength={10} maxLength={5000} rows={3} /></label>
            <button className="btn" type="submit">{en ? "Open dispute" : "فتح نزاع"}</button>
          </form>
        ))}
      </section>
      <section className="section">
        <h2>{en ? "Your disputes" : "نزاعاتك"}</h2>
        {disputes.length === 0 ? <p className="muted">{en ? "No disputes." : "لا توجد نزاعات."}</p> : null}
        {disputes.map((dispute) => (
          <article className="market-card" key={dispute.id}>
            <h2>{dispute.category} · {dispute.status}</h2>
            <p>{dispute.description}</p>
            <p className="muted">{new Date(dispute.created_at).toLocaleString(en ? "en" : "ar")}</p>
            {(dispute.dispute_evidence ?? []).map((evidence) => (
              <p key={evidence.id}>
                {evidence.note} {evidenceUrls.has(evidence.id) ? <a href={evidenceUrls.get(evidence.id)} target="_blank" rel="noreferrer">{en ? "View evidence" : "عرض الإثبات"}</a> : null}
              </p>
            ))}
            {dispute.status === "open" || dispute.status === "under_review" ? (
              <form action={uploadDisputeEvidenceAction} className="auth-form compact-form">
                <input type="hidden" name="disputeId" value={dispute.id} />
                <label className="field">{en ? "Additional evidence (PDF, PNG or JPEG; max 10 MB)" : "إثبات إضافي (PDF أو PNG أو JPEG؛ الحد 10 ميغابايت)"}
                  <input name="evidence" type="file" accept="application/pdf,image/png,image/jpeg" required />
                </label>
                <label className="field">{en ? "Note" : "ملاحظة"}<input name="note" maxLength={1000} /></label>
                <button className="btn" type="submit">{en ? "Upload evidence" : "رفع الإثبات"}</button>
              </form>
            ) : null}
          </article>
        ))}
      </section>
    </main>
  );
}
