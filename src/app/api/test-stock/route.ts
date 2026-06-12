import { NextResponse } from "next/server";
import { fetchStockPrice } from "@/lib/stock-api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await fetchStockPrice("BBCA.JK");
    return NextResponse.json({ success: true, data });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : String(e);
    const stack = e instanceof Error ? e.stack : undefined;
    return NextResponse.json({ success: false, error: message, stack });
  }
}
