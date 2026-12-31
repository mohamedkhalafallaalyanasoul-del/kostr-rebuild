import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { logoutAction } from "@/app/auth/actions";
import { createServerSupabase } from "@/lib/supabase/server";
import { defaultLocale, getDirection } from "@/lib/locales";
import { getMessages } from "@/lib/i18n/messages";

export default async function DashboardPage() {
  let email = "";
  let fullName = "";

  try {
    const supabase = await createServerSupabase();
    const {
      data: { user }
    } = await supabase.auth.getUser();

    if (!user) {
      redirect("/login");
    }

    email = user.email ?? "";
    fullName =
      (user.user_metadata?.full_name as string | undefined) ??
      email.split("@")[0] ??
      "";
  } catch {
    redirect("/login");
  }

  const locale = defaultLocale;
  const messages = getMessages(locale);
  const dir = getDirection(locale);

  return (
    <main className="home" dir={dir} lang={locale}>
      <SiteHeader locale={locale} messages={messages} pathname="/dashboard" />
      <h1>{messages.dashboardTitle}</h1>
      <p>
        {messages.dashboardWelcome}
        {fullName ? `، ${fullName}` : ""}.
      </p>
      {email ? <p className="muted">{email}</p> : null}
      <p>{messages.dashboardHint}</p>
      <form action={logoutAction}>
        <button type="submit" className="btn">
          {messages.navLogout}
        </button>
      </form>
    </main>
  );
}
