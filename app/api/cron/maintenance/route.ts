import { createAdminSupabase } from "@/lib/supabase/admin";

async function runScheduledMaintenance(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");
  if (!secret || authorization !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = createAdminSupabase();
    const [expiry, campaigns] = await Promise.all([
      supabase.rpc("expire_unpaid_bookings", { p_limit: 100 }),
      supabase.rpc("refresh_ad_campaign_statuses")
    ]);
    if (expiry.error || campaigns.error) {
      // Keep database/provider diagnostics in server logs; never expose internal
      // RPC names, schema details, or database messages through a public endpoint.
      console.error("KOSTR scheduled maintenance failed", {
        bookingExpiry: expiry.error?.code ?? "unknown",
        campaignRefresh: campaigns.error?.code ?? "unknown"
      });
      return Response.json({ error: "Scheduled maintenance failed" }, { status: 500 });
    }
    return Response.json({
      expiredBookings: expiry.data ?? 0,
      activatedCampaigns: campaigns.data ?? 0
    });
  } catch {
    return Response.json({ error: "Server maintenance is not configured" }, { status: 503 });
  }
}

export const GET = runScheduledMaintenance;
export const POST = runScheduledMaintenance;
