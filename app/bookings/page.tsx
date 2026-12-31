import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { confirmBookingHandoverAction, confirmBookingDeliveryAction, cancelUnpaidBookingAction, uploadBookingProofAction } from "@/app/marketplace/actions";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";
import { resolveLocale } from "@/lib/i18n/get-locale";

type Booking = {
  id: string; sender_id: string; traveler_id: string; status: string;
  weight_kg: number; amount: number; currency_code: string; created_at: string;
  trips: { origin_city: string; destination_city: string; departure_at: string } | null;
  shipments: { item_category: string; origin_city: string; destination_city: string } | null;
  tracking_events: { id: number; event_type: string; country: string | null; city: string | null; description: string; created_at: string }[] | null;
  booking_delivery_proofs: { id: string; proof_type: string; object_path: string; file_name: string; created_at: string; note: string }[] | null;
  booking_milestones: {
    sender_handover_at: string | null;
    traveler_handover_at: string | null;
    traveler_delivery_at: string | null;
    sender_received_at: string | null;
  }[] | null;
};

export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ lang?: string; error?: string; updated?: string }> }) {
  const params = await searchParams;
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await supabase.from("bookings")
    .select("id,sender_id,traveler_id,status,weight_kg,amount,currency_code,created_at,trips(origin_city,destination_city,departure_at),shipments(item_category,origin_city,destination_city),tracking_events(id,event_type,country,city,description,created_at),booking_delivery_proofs(id,proof_type,object_path,file_name,created_at,note),booking_milestones(sender_handover_at,traveler_handover_at,traveler_delivery_at,sender_received_at)")
    .order("created_at", { ascending: false }).limit(100);
  const bookings = (data ?? []) as unknown as Booking[];
  const proofUrls = new Map<string, string>();
  const proofs = bookings.flatMap((booking) => booking.booking_delivery_proofs ?? []);
  const signedProofs = await Promise.all(proofs.map(async (proof) => {
    const { data } = await supabase.storage.from("delivery-proofs").createSignedUrl(proof.object_path, 60);
    return data?.signedUrl ? [proof.id, data.signedUrl] as const : null;
  }));
  for (const signed of signedProofs) {
    if (signed) proofUrls.set(signed[0], signed[1]);
  }
  const locale = resolveLocale(params.lang);
  const en = locale === "en";
  const messages = getMessages(locale);
  return (
    <main className="home" dir={getDirection(locale)} lang={locale}>
      <SiteHeader locale={locale} messages={messages} pathname="/bookings" />
      <p className="mark">BOOKINGS & TRACKING</p>
      <h1>{en ? "My bookings" : "حجوزاتي"}</h1>
      <p className="muted">{en ? "Awaiting payment does not mean payment has been made or funds are held by KOSTR. Handover and delivery are confirmed by both booking parties." : "حالة «بانتظار الدفع» لا تعني أن الدفع تم أو أن الأموال محفوظة لدى المنصة. يتطلب تأكيد الاستلام والتسليم تأكيد طرفي الحجز."}</p>
      {params.updated ? <p className="form-success">{en ? "Booking milestone saved." : "تم تسجيل تحديث الحجز."}</p> : null}
      {params.error ? <p className="form-error">{en ? "Could not update the booking. Check its status and your role." : "تعذر تحديث الحجز. تحقق من حالته وصلاحيات حسابك."}</p> : null}
      {bookings.length === 0 ? <p className="section">{en ? "No bookings yet." : "لا توجد حجوزات حتى الآن."}</p> : null}
      {bookings.map((booking) => (
        <article className="market-card" key={booking.id}>
          <h2>{booking.trips?.origin_city ?? "—"} ← {booking.trips?.destination_city ?? "—"}</h2>
          <p>{en ? "Shipment" : "الشحنة"}: {booking.shipments?.item_category ?? "—"}</p>
          <p>{en ? "Weight" : "الوزن"}: {booking.weight_kg} kg · {en ? "Agreed amount" : "القيمة المتفق عليها"}: {booking.amount} {booking.currency_code}</p>
          <p>{en ? "Status" : "الحالة"}: <strong>{booking.status}</strong></p>
          {booking.trips?.departure_at ? <p>{en ? "Departure" : "المغادرة"}: {new Date(booking.trips.departure_at).toLocaleString(en ? "en" : "ar")}</p> : null}
          <p className="muted">{en ? "Booking ID" : "رقم الحجز"}: {booking.id}</p>
          {(() => {
            const milestone = booking.booking_milestones?.[0];
            if (!milestone) return null;
            const items = [
              [en ? "Sender handover" : "تسليم المرسل", milestone.sender_handover_at],
              [en ? "Traveler handover" : "استلام المسافر", milestone.traveler_handover_at],
              [en ? "Traveler delivery" : "تسليم المسافر", milestone.traveler_delivery_at],
              [en ? "Sender receipt" : "استلام المرسل", milestone.sender_received_at]
            ] as const;
            return (
              <section className="tracking-history" aria-label={en ? "Booking confirmations" : "تأكيدات الحجز"}>
                <h3>{en ? "Confirmation milestones" : "مراحل التأكيد"}</h3>
                {items.map(([label, timestamp]) => (
                  <p key={label}>
                    <strong>{timestamp ? "✓" : "○"} {label}</strong>
                    {timestamp ? ` · ${new Date(timestamp).toLocaleString(en ? "en" : "ar")}` : ` · ${en ? "Waiting for confirmation" : "بانتظار التأكيد"}`}
                  </p>
                ))}
              </section>
            );
          })()}

          {booking.status === "awaiting_payment" ? (
            <form action={cancelUnpaidBookingAction} className="auth-form compact-form">
              <input type="hidden" name="bookingId" value={booking.id} />
              <p className="muted">{en ? "You may cancel before payment is confirmed. Reserved capacity and matching requests will be restored." : "يمكنك الإلغاء قبل تأكيد الدفع. ستُعاد السعة والطلبات المتاحة للمطابقة."}</p>
              <button className="btn" type="submit">{en ? "Cancel unpaid booking" : "إلغاء الحجز غير المدفوع"}</button>
            </form>
          ) : null}

          {["confirmed", "ready_for_handover"].includes(booking.status) ? (
            <form action={confirmBookingHandoverAction} className="auth-form compact-form">
              <input type="hidden" name="bookingId" value={booking.id} />
              <h3>{en ? "Confirm handover" : "تأكيد تسليم الشحنة للمسافر"}</h3>
              <p className="muted">{en ? "Both sender and traveler must confirm. The shipment then moves to in transit." : "يجب أن يؤكد المرسل والمسافر معًا. بعد ذلك تنتقل الشحنة إلى حالة قيد النقل."}</p>
              <label className="field">{en ? "Country (optional)" : "الدولة (اختياري)"}<input name="country" maxLength={120} /></label>
              <label className="field">{en ? "City (optional)" : "المدينة (اختياري)"}<input name="city" maxLength={120} /></label>
              <label className="field">{en ? "Note" : "ملاحظة"}<textarea name="note" rows={2} maxLength={1500} /></label>
              <button className="btn primary" type="submit">{en ? "Confirm handover" : "تأكيد التسليم"}</button>
            </form>
          ) : null}

          {booking.status === "in_progress" && booking.traveler_id === user.id ? (
            <form action={confirmBookingDeliveryAction} className="auth-form compact-form">
              <input type="hidden" name="bookingId" value={booking.id} />
              <h3>{en ? "Confirm delivery to recipient" : "تأكيد تسليم الشحنة للمستلم"}</h3>
              <label className="field">{en ? "Country (optional)" : "الدولة (اختياري)"}<input name="country" maxLength={120} /></label>
              <label className="field">{en ? "City (optional)" : "المدينة (اختياري)"}<input name="city" maxLength={120} /></label>
              <label className="field">{en ? "Delivery note" : "ملاحظة التسليم"}<textarea name="note" rows={2} maxLength={1500} /></label>
              <button className="btn primary" type="submit">{en ? "Confirm delivery" : "تأكيد التسليم"}</button>
            </form>
          ) : null}

          {booking.status === "delivered" && booking.sender_id === user.id ? (
            <form action={confirmBookingDeliveryAction} className="auth-form compact-form">
              <input type="hidden" name="bookingId" value={booking.id} />
              <h3>{en ? "Confirm receipt" : "تأكيد استلام الشحنة"}</h3>
              <p className="muted">{en ? "Confirm only after the recipient has received the shipment." : "أكد الاستلام بعد وصول الشحنة إلى المستلم فعليًا."}</p>
              <label className="field">{en ? "Receipt note" : "ملاحظة الاستلام"}<textarea name="note" rows={2} maxLength={1500} /></label>
              <button className="btn primary" type="submit">{en ? "Confirm receipt and complete booking" : "تأكيد الاستلام وإكمال الحجز"}</button>
            </form>
          ) : null}

          <section className="proof-section">
            <h3>{en ? "Handover and delivery evidence" : "إثباتات الاستلام والتسليم"}</h3>
            {(booking.booking_delivery_proofs ?? []).map((proof) => (
              <p key={proof.id}>
                <strong>{proof.proof_type === "handover" ? (en ? "Handover" : "استلام المسافر") : (en ? "Delivery" : "التسليم")}</strong>
                {" · "}{proof.file_name}
                {proofUrls.has(proof.id) ? <> · <a href={proofUrls.get(proof.id)} target="_blank" rel="noreferrer">{en ? "Open private proof" : "فتح الإثبات الخاص"}</a></> : null}
                {proof.note ? <span> · {proof.note}</span> : null}
              </p>
            ))}
            {["confirmed", "ready_for_handover", "in_progress"].includes(booking.status) ? (
              <form action={uploadBookingProofAction} className="auth-form compact-form">
                <input type="hidden" name="bookingId" value={booking.id} />
                <input type="hidden" name="proofType" value="handover" />
                <label className="field">{en ? "Handover proof (PDF/JPG/PNG)" : "إثبات التسليم للمسافر (PDF/JPG/PNG)"}<input type="file" name="file" accept="application/pdf,image/jpeg,image/png" required /></label>
                <label className="field">{en ? "Note (optional)" : "ملاحظة (اختياري)"}<textarea name="note" rows={2} maxLength={1500} /></label>
                <button className="btn" type="submit">{en ? "Upload handover proof" : "رفع إثبات الاستلام"}</button>
              </form>
            ) : null}
            {["in_progress", "delivered", "completed"].includes(booking.status) ? (
              <form action={uploadBookingProofAction} className="auth-form compact-form">
                <input type="hidden" name="bookingId" value={booking.id} />
                <input type="hidden" name="proofType" value="delivery" />
                <label className="field">{en ? "Delivery proof (PDF/JPG/PNG)" : "إثبات التسليم النهائي (PDF/JPG/PNG)"}<input type="file" name="file" accept="application/pdf,image/jpeg,image/png" required /></label>
                <label className="field">{en ? "Note (optional)" : "ملاحظة (اختياري)"}<textarea name="note" rows={2} maxLength={1500} /></label>
                <button className="btn" type="submit">{en ? "Upload delivery proof" : "رفع إثبات التسليم"}</button>
              </form>
            ) : null}
          </section>

          {(booking.tracking_events ?? []).length > 0 ? (
            <section className="tracking-history">
              <h3>{en ? "Tracking history" : "سجل التتبع"}</h3>
              {(booking.tracking_events ?? []).map((event) => (
                <div className="tracking-event" key={event.id}>
                  <strong>{event.event_type}</strong>
                  <span>{[event.city, event.country].filter(Boolean).join(", ")}</span>
                  {event.description ? <p>{event.description}</p> : null}
                  <small>{new Date(event.created_at).toLocaleString(en ? "en" : "ar")}</small>
                </div>
              ))}
            </section>
          ) : null}
        </article>
      ))}
      <Link href="/requests">{en ? "Back to requests and offers" : "العودة إلى الطلبات والعروض"}</Link>
    </main>
  );
}
