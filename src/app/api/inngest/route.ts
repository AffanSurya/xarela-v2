import { serve } from "inngest/next";
import { inngest } from "@/inngest/client";
import { processSubscriptions, syncCryptoBalances, syncStockPrices, captureHistoricalNetWorth, checkCategoryBudget } from "@/inngest/functions";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [processSubscriptions, syncCryptoBalances, syncStockPrices, captureHistoricalNetWorth, checkCategoryBudget],
});
