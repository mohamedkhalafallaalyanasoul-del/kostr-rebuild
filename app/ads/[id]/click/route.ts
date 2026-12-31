import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { createAdminSupabase } from "@/lib/supabase/admin";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return Response.redirect(new URL("/trips", request.url), 302);
  }

  try {
    const supabase = createAdminSupabase();
    const { data: campaign, error } = await supabase.from("advertising_campaigns")
      .select("id,destination_url,status,payment_status,starts_at,ends_at")
      .eq("id", id).maybeSingle();
    if (error || !campaign || campaign.status !== "active" || campaign.payment_status !== "paid" ||
        new Date(campaign.starts_at).getTime() > Date.now() ||
        new Date(campaign.ends_at).getTime() <= Date.now()) {
      return Response.redirect(new URL("/trips", request.url), 302);
    }

    const destination = new URL(campaign.destination_url);
    if (destination.protocol !== "https:") {
      return Response.redirect(new URL("/trips", request.url), 302);
    }

    const cookieName = `kostr_ad_click_${id.replaceAll("-", "")}`;
    const alreadyCounted = request.cookies.get(cookieName)?.value === "1";
    if (!alreadyCounted) {
      await supabase.rpc("record_ad_campaign_event", {
        p_campaign_id: id,
        p_event_type: "click",
        p_event_key: randomUUID()
      });
    }

    const response = Response.redirect(destination, 302);
    if (!alreadyCounted) {
      const secure = request.nextUrl.protocol === "https:" ? "; Secure" : "";
      response.headers.append("Set-Cookie", `${cookieName}=1; Max-Age=86400; Path=/; HttpOnly; SameSite=Lax${secure}`);
    }
    return response;
  } catch {
    return Response.redirect(new URL("/trips", request.url), 302);
  }
}
