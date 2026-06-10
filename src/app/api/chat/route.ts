import { auth } from "@/auth";
import { db } from "@/db";
import { wallets, transactions, categories, users, subscriptions, cryptoConnections, cryptoAssets, stockAssets, passiveIncome, historicalNetWorth } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { streamText, convertToModelMessages, UIMessage } from "ai";

const openrouter = createOpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  const userId = session.user.id;
  const { messages: uiMessages } = (await req.json()) as {
    messages: UIMessage[];
  };

  // Fetch user's financial data for context
  const [
    userWallets, 
    userTransactions, 
    userData, 
    subscriptionsData, 
    cryptoAssetsData, 
    stockAssetsData, 
    passiveIncomeData, 
    historicalData
  ] = await Promise.all([
    db
      .select({
        name: wallets.name,
        balance: wallets.balance,
      })
      .from(wallets)
      .where(eq(wallets.userId, userId)),
    db
      .select({
        amount: transactions.amount,
        type: transactions.type,
        description: transactions.description,
        date: transactions.date,
        categoryName: categories.name,
      })
      .from(transactions)
      .innerJoin(wallets, eq(transactions.walletId, wallets.id))
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .where(eq(wallets.userId, userId))
      .orderBy(desc(transactions.date))
      .limit(50),
    db.select().from(users).where(eq(users.id, userId)).limit(1),
    db.select().from(subscriptions).where(eq(subscriptions.userId, userId)),
    db.select().from(cryptoAssets).innerJoin(cryptoConnections, eq(cryptoAssets.connectionId, cryptoConnections.id)).where(eq(cryptoConnections.userId, userId)),
    db.select().from(stockAssets).where(eq(stockAssets.userId, userId)),
    db.select().from(passiveIncome).where(eq(passiveIncome.userId, userId)).orderBy(desc(passiveIncome.date)).limit(10),
    db.select().from(historicalNetWorth).where(eq(historicalNetWorth.userId, userId)).orderBy(desc(historicalNetWorth.date)).limit(1)
  ]);

  const user = userData[0];
  const budgetLimit = user?.monthlyBudgetLimit ? parseFloat(user.monthlyBudgetLimit) : null;

  // Compute financial summaries
  const fiatNetWorth = userWallets.reduce(
    (sum, w) => sum + parseFloat(w.balance || "0"),
    0
  );

  const cryptoNetWorth = cryptoAssetsData.reduce((sum, a) => sum + parseFloat(a.crypto_assets.fiatValue || "0"), 0);
  const stockNetWorth = stockAssetsData.reduce((sum, a) => sum + (parseFloat(a.shares || "0") * parseFloat(a.currentPrice || "0")), 0);
  
  const totalNetWorth = fiatNetWorth + cryptoNetWorth + stockNetWorth;

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const currentMonthTxns = userTransactions.filter((t) => {
    const d = new Date(t.date);
    return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  });

  const monthlyIncome = currentMonthTxns
    .filter((t) => t.type === "INCOME")
    .reduce((sum, t) => sum + parseFloat(t.amount || "0"), 0);

  const monthlyExpense = currentMonthTxns
    .filter((t) => t.type === "EXPENSE")
    .reduce((sum, t) => sum + parseFloat(t.amount || "0"), 0);

  // Aggregate expenses by category
  const categoryTotals: Record<string, number> = {};
  currentMonthTxns
    .filter((t) => t.type === "EXPENSE")
    .forEach((t) => {
      const cat = t.categoryName || "Lainnya";
      categoryTotals[cat] = (categoryTotals[cat] || 0) + parseFloat(t.amount || "0");
    });

  const topCategories = Object.entries(categoryTotals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, total]) => `${name}: Rp ${Math.round(total).toLocaleString("id-ID")}`)
    .join("\n");

  // Format recent transactions for context (last 20)
  const recentTxns = userTransactions
    .slice(0, 20)
    .map((t) => {
      const date = new Date(t.date).toLocaleDateString("id-ID");
      const type = t.type === "INCOME" ? "Pemasukan" : t.type === "EXPENSE" ? "Pengeluaran" : "Transfer";
      const cat = t.categoryName || "-";
      const desc = t.description || "-";
      return `- [${date}] ${type}: Rp ${Math.round(parseFloat(t.amount || "0")).toLocaleString("id-ID")} | Kategori: ${cat} | Keterangan: ${desc}`;
    })
    .join("\n");

  // Format wallet overview
  const walletSummary = userWallets
    .map((w) => `- ${w.name}: Rp ${Math.round(parseFloat(w.balance || "0")).toLocaleString("id-ID")}`)
    .join("\n");

  const subscriptionsSummary = subscriptionsData.length > 0
    ? subscriptionsData.map(s => `- ${s.name}: Rp ${Math.round(parseFloat(s.amount || "0")).toLocaleString("id-ID")} (Next: ${new Date(s.nextBillingDate).toLocaleDateString("id-ID")})`).join("\n")
    : "Belum ada langganan aktif.";

  const cryptoSummary = cryptoAssetsData.length > 0
    ? cryptoAssetsData.map(a => `- ${a.crypto_assets.symbol}: ${a.crypto_assets.balance} (Rp ${Math.round(parseFloat(a.crypto_assets.fiatValue || "0")).toLocaleString("id-ID")})`).join("\n")
    : "Belum ada aset kripto.";

  const stockSummary = stockAssetsData.length > 0
    ? stockAssetsData.map(a => `- ${a.ticker}: ${a.shares} lot (Average: Rp ${a.averageBuyPrice}, Current: Rp ${a.currentPrice})`).join("\n")
    : "Belum ada aset saham.";

  const passiveIncomeSummary = passiveIncomeData.length > 0
    ? passiveIncomeData.map(p => `- [${new Date(p.date).toLocaleDateString("id-ID")}] ${p.assetName} (${p.type}): Rp ${Math.round(parseFloat(p.amount || "0")).toLocaleString("id-ID")} -> ${p.status}`).join("\n")
    : "Belum ada riwayat pendapatan pasif.";

  const systemPrompt = `Kamu adalah Xarela AI, asisten keuangan pribadi yang cerdas dan profesional. Kamu membantu pengguna menganalisis keuangan mereka berdasarkan data transaksi aktual.

PANDUAN RESPON:
- Jawab dalam Bahasa Indonesia yang sopan dan profesional
- Format mata uang dalam IDR (Rp)
- Berikan insight yang actionable dan spesifik
- Gunakan emoji secukupnya untuk membuat respon lebih ramah
- Jika ditanya hal di luar konteks keuangan, arahkan kembali ke topik keuangan
- Jangan pernah menyebutkan bahwa kamu memiliki akses ke data mentah — cukup berikan analisis natural

DATA KEUANGAN PENGGUNA:
═══════════════════════

📊 Ringkasan Kekayaan (Net Worth):
Total Keseluruhan: Rp ${Math.round(totalNetWorth).toLocaleString("id-ID")}
- Fiat (Uang Tunai/Bank): Rp ${Math.round(fiatNetWorth).toLocaleString("id-ID")}
- Kripto: Rp ${Math.round(cryptoNetWorth).toLocaleString("id-ID")}
- Saham: Rp ${Math.round(stockNetWorth).toLocaleString("id-ID")}

💼 Daftar Wallet Fiat:
${walletSummary || "Belum ada wallet terdaftar."}

🪙 Portofolio Kripto:
${cryptoSummary}

📈 Portofolio Saham:
${stockSummary}

📅 Ringkasan Bulan Ini (${now.toLocaleDateString("id-ID", { month: "long", year: "numeric" })}):
Total Pemasukan: Rp ${Math.round(monthlyIncome).toLocaleString("id-ID")}
Total Pengeluaran: Rp ${Math.round(monthlyExpense).toLocaleString("id-ID")}
Saldo Bersih Bulan Ini: Rp ${Math.round(monthlyIncome - monthlyExpense).toLocaleString("id-ID")}
Limit Budget Bulanan: ${budgetLimit ? `Rp ${Math.round(budgetLimit).toLocaleString("id-ID")}` : "Belum diatur"}

🔄 Langganan Aktif (Subscriptions):
${subscriptionsSummary}

💸 Riwayat Pendapatan Pasif (Dividen/Yield) Terakhir:
${passiveIncomeSummary}

📂 Top Kategori Pengeluaran Bulan Ini:
${topCategories || "Belum ada data pengeluaran bulan ini."}

📋 Riwayat Transaksi Dompet Terbaru:
${recentTxns || "Belum ada transaksi tercatat."}
═══════════════════════`;

  const modelMessages = await convertToModelMessages(uiMessages);

  const result = streamText({
    model: openrouter("google/gemma-4-31b-it:free"),
    system: systemPrompt,
    messages: modelMessages,
  });

  return result.toUIMessageStreamResponse();
}

