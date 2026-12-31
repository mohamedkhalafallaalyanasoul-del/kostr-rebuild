import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { createReviewAction } from "@/app/marketplace/actions";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";
import { resolveLocale } from "@/lib/i18n/get-locale";

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<{ lang?: string; error?: string; submitted?: string }> }) {
  const params = await searchParams;
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: bookings } = await supabase.from("bookings")
    .select("id,sender_id,traveler_id,weight_kg,trips(origin_city,destination_city),shipments(item_category)")
    .eq("status", "completed").order("created_at", { ascending: false });
  const completedBookings = (bookings ?? []) as unknown as {
    id: string; sender_id: string; traveler_id: string; weight_kg: number;
    trips: { origin_city: string; destination_city: string } | null;
    shipments: { item_category: string } | null;
  }[];
  const { data: existing } = await supabase.from("reviews")
    .select("booking_id").eq("reviewer_id", user.id);
  const reviewed = new Set((existing ?? []).map((row) => row.booking_id));
  const locale = resolveLocale(params.lang);
  const messages = getMessages(locale);
  const en = locale === "en";
  return (
    <main className="home" dir={getDirection(locale)} lang={locale}>
      <SiteHeader locale={locale} messages={messages} pathname="/reviews" />
      <p className="mark">REVIEWS</p>
      <h1>{en ? "Reviews" : "التقييمات"}</h1>
      {params.submitted ? <p className="form-success">{en ? "Review submitted for moderation." : "تم إرسال التقييم للمراجعة."}</p> : null}
      {params.error ? <p className="form-error">{en ? "Could not submit review. It may already exist or the booking may not be completed." : "تعذر إرسال التقييم. ربما سبق تقييم الحجز أو لم يكتمل بعد."}</p> : null}
      {completedBookings.length === 0 ? <p className="section">{en ? "Reviews become available after a booking is completed." : "تتاح التقييمات بعد اكتمال الحجز."}</p> : null}
      {completedBookings.map((booking) => {
        const revieweeId = booking.sender_id === user.id ? booking.traveler_id : booking.sender_id;
        return (
          <article className="market-card" key={booking.id}>
            <h2>{booking.shipments?.item_category ?? (en ? "Shipment" : "شحنة")}</h2>
            <p>{booking.trips?.origin_city ?? "—"} ← {booking.trips?.destination_city ?? "—"} · {booking.weight_kg} kg</p>
            {reviewed.has(booking.id) ? <p className="muted">{en ? "You have already reviewed this booking." : "أرسلت تقييمك لهذا الحجز بالفعل."}</p> : (
              <form action={createReviewAction} className="auth-form compact-form">
                <input type="hidden" name="bookingId" value={booking.id} />
                <input type="hidden" name="revieweeId" value={revieweeId} />
                <label className="field">{en ? "Rating" : "التقييم"}
                  <select name="rating" defaultValue="5">
                    <option value="5">5 — {en ? "Excellent" : "ممتاز"}</option>
                    <option value="4">4 — {en ? "Very good" : "جيد جدًا"}</option>
                    <option value="3">3 — {en ? "Good" : "جيد"}</option>
                    <option value="2">2 — {en ? "Fair" : "مقبول"}</option>
                    <option value="1">1 — {en ? "Poor" : "ضعيف"}</option>
                  </select>
                </label>
                <label className="field">{en ? "Comment" : "تعليق"}<textarea name="comment" rows={3} maxLength={2000} /></label>
                <button className="btn primary" type="submit">{en ? "Submit review" : "إرسال التقييم"}</button>
              </form>
            )}
          </article>
        );
      })}
    </main>
  );
}
