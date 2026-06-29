import { NextResponse } from "next/server";
import { db } from "@/db";
import { mutualFundAssets } from "@/db/schema";
import { fetchNav } from "@/lib/mutual-fund-api";
import { eq } from "drizzle-orm";

// Max duration for the Vercel cron job to prevent timeouts (Hobby tier is 10s usually, Pro is 60s/300s)
// But App Router allows setting it:
export const maxDuration = 10; // 10 seconds limit for hobby

export async function GET(req: Request) {
  try {
    // Basic authorization for Vercel Cron
    // Typically, Vercel sends an authorization header for cron jobs
    const authHeader = req.headers.get("authorization");
    if (
      process.env.CRON_SECRET &&
      authHeader !== `Bearer ${process.env.CRON_SECRET}`
    ) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Fetch all active mutual funds
    const funds = await db.select().from(mutualFundAssets);

    if (funds.length === 0) {
      return NextResponse.json({ success: true, message: "No funds to sync" });
    }

    // Group by unique fundName to reduce duplicated API calls
    const uniqueFunds = new Map<string, { fundCode: string | null; fundName: string }>();
    for (const f of funds) {
      if (!uniqueFunds.has(f.fundName)) {
        uniqueFunds.set(f.fundName, { fundCode: f.fundCode, fundName: f.fundName });
      }
    }
    
    const updatedNavs = new Map<string, number>();

    // Process in small batches or sequentially with a delay to respect API rate limits / timeout
    for (const fund of uniqueFunds.values()) {
      try {
        const result = await fetchNav(fund.fundCode, fund.fundName);
        if (result && result.nav > 0) {
          updatedNavs.set(fund.fundName, result.nav);
        }
      } catch (err) {
        console.error(`Error syncing ${fund.fundName}:`, err);
      }
      
      // Artificial delay (e.g., 200ms) to be polite to the server
      await new Promise(resolve => setTimeout(resolve, 200));
    }

    if (updatedNavs.size === 0) {
      return NextResponse.json({ success: true, message: "No new NAV data found or scraping skipped." });
    }

    // Batch update the DB for all funds whose NAV we found
    // To do this efficiently, we update individually (since there's no native bulkUpdate in standard SQL syntax for dynamic WHERE)
    // Wrap in a transaction
    await db.transaction(async (tx) => {
      for (const fund of funds) {
        const newNav = updatedNavs.get(fund.fundName);
        if (newNav) {
          await tx
            .update(mutualFundAssets)
            .set({
              currentNav: newNav.toString(),
              navDate: new Date(),
              updatedAt: new Date(),
            })
            .where(eq(mutualFundAssets.id, fund.id));
        }
      }
    });

    return NextResponse.json({
      success: true,
      message: `Successfully synced ${updatedNavs.size} unique funds.`,
    });
  } catch (error: unknown) {
    const errObj = error instanceof Error ? error : new Error(String(error));
    console.error("[CRON_ERROR] Failed to sync mutual funds:", errObj);
    return NextResponse.json(
      { success: false, error: errObj.message },
      { status: 500 }
    );
  }
}
