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
  const dir = getDirection(locale);

  return (
    <main className="home" dir={dir} lang={locale}>
      <SiteHeader locale={locale} messages={messages} pathname="/dashboard" />
      <h1>{messages.dashboardTitle}</h1>
      <p>{messages.dashboardWelcome}{fullName ? `، ${fullName}` : ""}.</p>
      {email ? <p className="muted">{email}</p> : null}
      {created ? <p className="form-success">{created === "trip" ? "تم نشر الرحلة." : "تم إرسال الشحنة لمراجعة السلامة قبل إتاحتها للمسافرين."}</p> : null}

      <section className="section">
        <h2>ابدأ على KOSTR</h2>
        <p>اختر الدور المناسب لك وانشر بيانات حقيقية لتبدأ المطابقة بين المرسلين والمسافرين.</p>
        <div className="action-grid">
          <Link className="action-card" href="/trips/new">
            <strong>أنا مسافر</strong>
            <span>انشر رحلتك والوزن المتاح في أمتعتك.</span>
          </Link>
          <Link className="action-card" href="/shipments/new">
            <strong>أريد إرسال شحنة</strong>
            <span>أضف تفاصيل الشحنة ومسارها ووزنها.</span>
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
