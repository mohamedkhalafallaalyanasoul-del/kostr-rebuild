import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { logoutAction } from "@/app/auth/actions";
import { createServerSupabase } from "@/lib/supabase/server";
import { getDirection } from "@/lib/locales";
import { resolveLocale } from "@/lib/i18n/get-locale";
import { getMessages } from "@/lib/i18n/messages";

export default async function DashboardPage({
  searchParams
}: {
  searchParams: Promise<{ created?: string; lang?: string }>;
}) {
  const { created, lang } = await searchParams;
  let email = "";
  let fullName = "";

  try {
    const supabase = await createServerSupabase();
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (!user) redirect("/login");
    email = user.email ?? "";
    fullName =
      (user.user_metadata?.full_name as string | undefined) ??
      email.split("@")[0] ??
      "";
  } catch {
    redirect("/login");
  }

  const locale = resolveLocale(lang);
  const messages = getMessages(locale);
  const en = locale === "en";

  const createdMessage = created === "trip"
    ? (en ? "Your trip has been published." : "تم نشر الرحلة.")
    : created === "shipment_pending"
      ? (en ? "Your shipment was submitted for safety review." : "تم إرسال الشحنة لمراجعة السلامة.")
      : null;

  return (
    <main className="home" dir={getDirection(locale)} lang={locale}>
      <SiteHeader locale={locale} messages={messages} pathname="/dashboard" />
      <h1>{messages.dashboardTitle}</h1>
      <p>{messages.dashboardWelcome}{fullName ? `, ${fullName}` : ""}.</p>
      {email ? <p className="muted">{email}</p> : null}
      {createdMessage ? <p className="form-success">{createdMessage}</p> : null}

      <section className="section">
        <h2>{en ? "Get started with KOSTR" : "ابدأ على KOSTR"}</h2>
        <p>{en ? "Choose how you want to use the marketplace." : "اختر الطريقة التي تريد استخدام السوق بها."}</p>
        <div className="action-grid">
          <Link className="action-card" href={en ? "/trips/new?lang=en" : "/trips/new"}>
            <strong>{en ? "I am a traveler" : "أنا مسافر"}</strong>
            <span>{en ? "Publish your trip and available luggage capacity." : "انشر رحلتك والوزن المتاح في أمتعتك."}</span>
          </Link>
          <Link className="action-card" href={en ? "/shipments/new?lang=en" : "/shipments/new"}>
            <strong>{en ? "I want to send a shipment" : "أريد إرسال شحنة"}</strong>
            <span>{en ? "Describe your shipment and submit it for safety review." : "أضف تفاصيل الشحنة وأرسلها لمراجعة السلامة."}</span>
          </Link>
        </div>
      </section>

      <section className="section">
        <h2>{en ? "Manage your activity" : "إدارة نشاطك"}</h2>
        <div className="action-grid">
          <Link className="action-card" href={en ? "/matches?lang=en" : "/matches"}>
            <strong>{en ? "Shipment matches" : "مطابقات الشحنات"}</strong>
            <span>{en ? "Find trips that match your approved shipments." : "اعثر على الرحلات المناسبة لشحناتك المعتمدة."}</span>
          </Link>
          <Link className="action-card" href={en ? "/requests?lang=en" : "/requests"}>
            <strong>{en ? "Requests and offers" : "الطلبات والعروض"}</strong>
            <span>{en ? "Review requests and traveler offers." : "راجع طلبات المطابقة وعروض المسافرين."}</span>
          </Link>
          <Link className="action-card" href={en ? "/bookings?lang=en" : "/bookings"}>
            <strong>{en ? "Bookings and tracking" : "الحجوزات والتتبع"}</strong>
            <span>{en ? "Manage bookings, milestones and delivery proofs." : "أدر الحجوزات ومراحل التسليم وإثباتات التسليم."}</span>
          </Link>
          <Link className="action-card" href={en ? "/messages?lang=en" : "/messages"}>
            <strong>{en ? "Messages" : "المحادثات"}</strong>
            <span>{en ? "Contact the other party in a private booking chat." : "تواصل مع الطرف الآخر عبر محادثة الحجز الخاصة."}</span>
          </Link>
        </div>
      </section>

      <p className="muted">{messages.dashboardHint}</p>
      <form action={logoutAction}>
        <button type="submit" className="btn">{messages.navLogout}</button>
      </form>
    </main>
  );
}
