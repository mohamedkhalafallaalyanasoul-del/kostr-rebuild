import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { markNotificationReadAction } from "@/app/marketplace/actions";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";
import { resolveLocale } from "@/lib/i18n/get-locale";

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<{ error?: string; lang?: string }> }) {
  const { error, lang } = await searchParams;
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data } = await supabase.from("notifications")
    .select("id,notification_type,title,body,target_path,read_at,created_at")
    .order("created_at", { ascending: false }).limit(100);
  const notifications = data ?? [];
  const locale = resolveLocale(lang);
  const dictionary = getMessages(locale);
  const en = locale === "en";
  return (
    <main className="home" dir={getDirection(locale)} lang={locale}>
      <SiteHeader locale={locale} messages={dictionary} pathname="/notifications" />
      <p className="mark">NOTIFICATIONS</p>
      <h1>{en ? "Notifications" : "الإشعارات"}</h1>
      {error ? <p className="form-error">{en ? "Could not update notification." : "تعذر تحديث الإشعار."}</p> : null}
      {notifications.length === 0 ? <p className="section">{en ? "No notifications yet." : "لا توجد إشعارات حتى الآن."}</p> : null}
      {notifications.map((notification) => (
        <article className={notification.read_at ? "market-card notification-read" : "market-card"} key={notification.id}>
          <h2>{notification.title}</h2>
          <p>{notification.body}</p>
          <p className="muted">{new Date(notification.created_at).toLocaleString(en ? "en" : "ar")}</p>
          {notification.target_path ? <Link href={notification.target_path}>{en ? "Open" : "فتح"}</Link> : null}
          {!notification.read_at ? (
            <form action={markNotificationReadAction}>
              <input type="hidden" name="notificationId" value={notification.id} />
              <button className="btn" type="submit">{en ? "Mark as read" : "تحديد كمقروء"}</button>
            </form>
          ) : <p className="muted">{en ? "Read" : "مقروء"}</p>}
        </article>
      ))}
    </main>
  );
}
