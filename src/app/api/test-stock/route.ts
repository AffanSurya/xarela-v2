import { NextResponse } from "next/server";
import { fetchStockPrice } from "@/lib/stock-api";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await fetchStockPrice("BBCA.JK");
    return NextResponse.json({ success: true, data });
  } catch (e: unknown) {
    return NextResponse.json({ success: false, error: e.message, stack: e.stack });
  }
}
