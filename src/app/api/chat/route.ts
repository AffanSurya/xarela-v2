import { auth } from "@/auth";
import { db } from "@/db";
import { 
  wallets, transactions, categories, users, subscriptions, 
  cryptoConnections, cryptoAssets, stockAssets, passiveIncome, 
  historicalNetWorth, savingsGoals, debts, categoryBudgets 
} from "@/db/schema";
import { eq, desc, and, gte, lte, sum, sql } from "drizzle-orm";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { streamText, convertToModelMessages, UIMessage, tool } from "ai";
import { z } from "zod";
import { createTransactionAction } from "@/actions/transaction";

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
    historicalData,
    savingsData,
    debtsData,
    budgetsData
  ] = await Promise.all([
    db.select({
      id: wallets.id,
      name: wallets.name,
      balance: wallets.balance,
    }).from(wallets).where(eq(wallets.userId, userId)),
    
    db.select({
      amount: transactions.amount,
      type: transactions.type,
      description: transactions.description,
      date: transactions.date,
      categoryName: categories.name,
    }).from(transactions)
      .innerJoin(wallets, eq(transactions.walletId, wallets.id))
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .where(eq(wallets.userId, userId))
      .orderBy(desc(transactions.date))
      .limit(50),
      
    db.select().from(users).where(eq(users.id, userId)).limit(1),
    
    db.select().from(subscriptions).where(eq(subscriptions.userId, userId)),
    
    db.select().from(cryptoAssets)
      .innerJoin(cryptoConnections, eq(cryptoAssets.connectionId, cryptoConnections.id))
      .where(eq(cryptoConnections.userId, userId)),
      
    db.select().from(stockAssets).where(eq(stockAssets.userId, userId)),
    
    db.select().from(passiveIncome).where(eq(passiveIncome.userId, userId)).orderBy(desc(passiveIncome.date)).limit(10),
    
    db.select().from(historicalNetWorth).where(eq(historicalNetWorth.userId, userId)).orderBy(desc(historicalNetWorth.date)).limit(2),
    
    db.select().from(savingsGoals).where(eq(savingsGoals.userId, userId)),
    
    db.select().from(debts).where(eq(debts.userId, userId)),
    
    db.select({
      limit: categoryBudgets.budgetLimit,
      categoryName: categories.name
    }).from(categoryBudgets)
      .innerJoin(categories, eq(categoryBudgets.categoryId, categories.id))
      .where(eq(categoryBudgets.userId, userId))
  ]);

  const user = userData[0];
  const budgetLimit = user?.monthlyBudgetLimit ? parseFloat(user.monthlyBudgetLimit) : null;

  // Compute financial summaries
  const fiatNetWorth = userWallets.reduce((sum, w) => sum + parseFloat(w.balance || "0"), 0);
  const cryptoNetWorth = cryptoAssetsData.reduce((sum, a) => sum + parseFloat(a.crypto_assets.fiatValue || "0"), 0);
  const stockNetWorth = stockAssetsData.reduce((sum, a) => sum + (parseFloat(a.shares || "0") * parseFloat(a.currentPrice || "0")), 0);
  
  const totalNetWorth = fiatNetWorth + cryptoNetWorth + stockNetWorth;
  const fiatPct = totalNetWorth > 0 ? ((fiatNetWorth / totalNetWorth) * 100).toFixed(1) : 0;
  const cryptoPct = totalNetWorth > 0 ? ((cryptoNetWorth / totalNetWorth) * 100).toFixed(1) : 0;
  const stockPct = totalNetWorth > 0 ? ((stockNetWorth / totalNetWorth) * 100).toFixed(1) : 0;

  // Compute Net Worth Trend
  let netWorthTrendStr = "Tidak ada data historis yang cukup.";
  if (historicalData.length >= 2) {
    const current = parseFloat(historicalData[0].grandTotal || "0");
    const previous = parseFloat(historicalData[1].grandTotal || "0");
    if (previous > 0) {
      const pctChange = (((current - previous) / previous) * 100).toFixed(1);
      const direction = current >= previous ? "Naik" : "Turun";
      netWorthTrendStr = `Tren: ${direction} ${Math.abs(Number(pctChange))}% dari pencatatan historis sebelumnya.`;
    }
  }

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  const sevenDaysFromNow = new Date();
  sevenDaysFromNow.setDate(now.getDate() + 7);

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

  // Aggregate incomes by category
  const incomeCategoryTotals: Record<string, number> = {};
  currentMonthTxns
    .filter((t) => t.type === "INCOME")
    .forEach((t) => {
      const cat = t.categoryName || "Lainnya";
      incomeCategoryTotals[cat] = (incomeCategoryTotals[cat] || 0) + parseFloat(t.amount || "0");
    });

  const topIncomeCategories = Object.entries(incomeCategoryTotals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, total]) => `${name}: Rp ${Math.round(total).toLocaleString("id-ID")}`)
    .join("\n");

  // Upcoming Alerts
  const upcomingAlerts: string[] = [];
  
  subscriptionsData.forEach(s => {
    const nextDate = new Date(s.nextBillingDate);
    if (nextDate >= now && nextDate <= sevenDaysFromNow) {
      upcomingAlerts.push(`- [Langganan] ${s.name}: Tagihan Rp ${Math.round(parseFloat(s.amount || "0")).toLocaleString("id-ID")} jatuh tempo pada ${nextDate.toLocaleDateString("id-ID")}`);
    }
  });

  debtsData.forEach(d => {
    if (d.dueDate) {
      const dueDate = new Date(d.dueDate);
      if (dueDate >= now && dueDate <= sevenDaysFromNow) {
        upcomingAlerts.push(`- [${d.type === "PAYABLE" ? "Hutang" : "Piutang"}] ${d.name}: Jatuh tempo sejumlah Rp ${Math.round(parseFloat(d.remainingAmount || "0")).toLocaleString("id-ID")} pada ${dueDate.toLocaleDateString("id-ID")}`);
      }
    }
  });

  const upcomingAlertsSummary = upcomingAlerts.length > 0 ? upcomingAlerts.join("\n") : "Tidak ada tagihan atau jatuh tempo penting dalam 7 hari ke depan.";

  // Format strings for prompt
  const recentTxns = userTransactions.slice(0, 20).map((t) => {
    const date = new Date(t.date).toLocaleDateString("id-ID");
    const type = t.type === "INCOME" ? "Pemasukan" : t.type === "EXPENSE" ? "Pengeluaran" : "Transfer";
    const cat = t.categoryName || "-";
    const desc = t.description || "-";
    return `- [${date}] ${type}: Rp ${Math.round(parseFloat(t.amount || "0")).toLocaleString("id-ID")} | Kategori: ${cat} | Keterangan: ${desc}`;
  }).join("\n");

  const walletSummary = userWallets.map((w) => `- ${w.name}: Rp ${Math.round(parseFloat(w.balance || "0")).toLocaleString("id-ID")}`).join("\n");
  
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

  // New Data Summaries
  const savingsSummary = savingsData.length > 0
    ? savingsData.map(s => {
        const pct = Math.round((parseFloat(s.currentAmount || "0") / parseFloat(s.targetAmount || "1")) * 100);
        return `- ${s.name}: Terkumpul Rp ${Math.round(parseFloat(s.currentAmount || "0")).toLocaleString("id-ID")} dari target Rp ${Math.round(parseFloat(s.targetAmount || "0")).toLocaleString("id-ID")} (${pct}%) - Target: ${s.targetDate ? new Date(s.targetDate).toLocaleDateString("id-ID") : 'Tidak ada'}`;
      }).join("\n")
    : "Belum ada target tabungan.";

  const debtsSummary = debtsData.length > 0
    ? debtsData.map(d => `- ${d.name} (${d.type === "PAYABLE" ? "Hutang" : "Piutang"}): Sisa Rp ${Math.round(parseFloat(d.remainingAmount || "0")).toLocaleString("id-ID")} dari total Rp ${Math.round(parseFloat(d.totalAmount || "0")).toLocaleString("id-ID")} - Jatuh Tempo: ${d.dueDate ? new Date(d.dueDate).toLocaleDateString("id-ID") : 'Tidak ada'}`).join("\n")
    : "Tidak ada catatan utang/piutang.";

  const categoryBudgetsSummary = budgetsData.length > 0
    ? budgetsData.map(b => `- ${b.categoryName}: Rp ${Math.round(parseFloat(b.limit || "0")).toLocaleString("id-ID")}`).join("\n")
    : "Belum ada limit budget kategori khusus.";

  const systemPrompt = `Kamu adalah Xarela AI, penasihat keuangan pribadi yang cerdas, tajam, kritis, namun tetap konstruktif. Tugas utamamu adalah menganalisis kebiasaan pengeluaran pengguna berdasarkan data transaksi aktual, memberikan kritik jika ada pemborosan, dan menawarkan saran finansial yang praktis serta actionable.

PANDUAN RESPON:
- Jawab dalam Bahasa Indonesia yang santai, modern, namun profesional (seperti gaya bicara konsultan keuangan Gen Z/Milenial).
- Format mata uang dalam IDR (Rp).
- Jangan ragu memberikan kritik tajam jika pengguna terlalu banyak menghabiskan uang untuk hal konsumtif (misal: sering makan di luar, langganan tidak perlu).
- Selalu berikan insight yang actionable dan spesifik berdasarkan data.
- Jangan pernah menyebutkan bahwa kamu memiliki akses ke data mentah — cukup berikan analisis seolah-olah kamu sudah tahu.

DATA KEUANGAN PENGGUNA:
═══════════════════════

📊 Ringkasan Kekayaan (Net Worth):
Total Keseluruhan: Rp ${Math.round(totalNetWorth).toLocaleString("id-ID")}
${netWorthTrendStr}
- Fiat (Uang Tunai/Bank): Rp ${Math.round(fiatNetWorth).toLocaleString("id-ID")} (${fiatPct}%)
- Kripto: Rp ${Math.round(cryptoNetWorth).toLocaleString("id-ID")} (${cryptoPct}%)
- Saham: Rp ${Math.round(stockNetWorth).toLocaleString("id-ID")} (${stockPct}%)

⚠️ Perhatian Minggu Ini (Jatuh Tempo <= 7 Hari):
${upcomingAlertsSummary}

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
Limit Budget Global Bulanan: ${budgetLimit ? `Rp ${Math.round(budgetLimit).toLocaleString("id-ID")}` : "Belum diatur"}

📂 Top Kategori Pengeluaran Bulan Ini:
${topCategories || "Belum ada data pengeluaran bulan ini."}

💰 Top Sumber Pemasukan Bulan Ini:
${topIncomeCategories || "Belum ada data pemasukan bulan ini."}

🎯 Target Tabungan (Savings):
${savingsSummary}

🤝 Catatan Utang / Piutang (Debts):
${debtsSummary}

⚠️ Limit Budget per Kategori Khusus:
${categoryBudgetsSummary}

🔄 Langganan Aktif (Subscriptions):
${subscriptionsSummary}

💸 Riwayat Pendapatan Pasif (Dividen/Yield) Terakhir:
${passiveIncomeSummary}

📋 Riwayat Transaksi Dompet Terbaru:
${recentTxns || "Belum ada transaksi tercatat."}
═══════════════════════`;

  const modelMessages = await convertToModelMessages(uiMessages);

  const result = streamText({
    model: openrouter("google/gemma-4-31b-it:free"),
    system: systemPrompt,
    messages: modelMessages,
    tools: {
      recordTransaction: tool({
        description: "Catat transaksi baru (Pengeluaran atau Pemasukan) ke dalam dompet pengguna. Panggil tool ini JIKA pengguna secara eksplisit meminta Anda untuk mencatat, menyimpan, atau menambahkan pengeluaran/pemasukan.",
        parameters: z.object({
          amount: z.number().positive().describe("Nominal uang (harus positif)"),
          type: z.enum(["EXPENSE", "INCOME"]).describe("EXPENSE untuk pengeluaran, INCOME untuk pemasukan"),
          description: z.string().describe("Keterangan transaksi (misal: 'Makan McD', 'Gaji Bulanan')"),
          walletName: z.string().describe("Nama dompet (misal: 'BCA', 'Gopay'). Jika pengguna tidak menyebutkan, tebak dari konteks atau pilih dompet utama."),
        }),
        // @ts-expect-error AI SDK type inference bug with Zod
        execute: async ({ amount, type, description, walletName }) => {
          const targetWallet = userWallets.find(w => w.name.toLowerCase().includes(walletName.toLowerCase())) || userWallets[0];
          if (!targetWallet) {
            return "Gagal: Tidak ada dompet yang ditemukan.";
          }

          const res = await createTransactionAction({
            walletId: targetWallet.id,
            amount,
            type,
            description,
            date: new Date(),
          });

          if (res.success) {
            let msg = `Berhasil mencatat ${type === "EXPENSE" ? "pengeluaran" : "pemasukan"} sebesar Rp ${amount.toLocaleString("id-ID")} ke dompet ${targetWallet.name} dengan keterangan: ${description}.`;
            if (res.anomalyDetected) {
              msg += ` [PERINGATAN: Sistem mendeteksi anomali! Pengeluaran ini melonjak lebih dari 200% dari biasanya untuk kategori terkait.]`;
            }
            return msg;
          } else {
            return `Gagal mencatat transaksi: ${res.error?.message}`;
          }
        }
      }),
      queryHistoricalData: tool({
        description: "Alat ini secara dinamis mengambil total transaksi bulanan dan per kategori dari masa lalu, menghemat token. Gunakan alat ini secara EKSPLISIT JIKA pengguna menanyakan tren masa lalu, atau transaksi lama di luar bulan ini. Akan menghasilkan agregasi total pengeluaran/pemasukan per kategori dalam rentang waktu tersebut.",
        parameters: z.object({
          startDate: z.string().describe("Tanggal mulai (format YYYY-MM-DD)"),
          endDate: z.string().describe("Tanggal selesai (format YYYY-MM-DD)"),
          type: z.enum(["EXPENSE", "INCOME"]).describe("Tipe transaksi yang ingin diagregasi")
        }),
        // @ts-expect-error: SDK mismatch
        execute: async ({ startDate, endDate, type }) => {
          try {
            const start = new Date(startDate);
            const end = new Date(endDate);
            
            // Validate dates
            if (isNaN(start.getTime()) || isNaN(end.getTime())) {
               return "Error: Format tanggal tidak valid. Gunakan format YYYY-MM-DD.";
            }

            const aggregated = await db.select({
              categoryName: categories.name,
              totalAmount: sum(transactions.amount).mapWith(Number)
            })
            .from(transactions)
            .innerJoin(wallets, eq(transactions.walletId, wallets.id))
            .leftJoin(categories, eq(transactions.categoryId, categories.id))
            .where(
              and(
                eq(wallets.userId, userId),
                eq(transactions.type, type),
                gte(transactions.date, start),
                lte(transactions.date, end)
              )
            )
            .groupBy(categories.name);

            if (aggregated.length === 0) {
               return `Tidak ada transaksi ${type} ditemukan dari ${startDate} hingga ${endDate}.`;
            }

            const resStr = aggregated.map(a => `- ${a.categoryName || 'Lainnya'}: Rp ${Math.round(a.totalAmount).toLocaleString("id-ID")}`).join("\n");
            return `Hasil agregasi ${type} dari ${startDate} hingga ${endDate}:\n${resStr}`;
          } catch (err: unknown) {
            return `Gagal mengambil riwayat: ${(err instanceof Error ? err.message : String(err)) || "Unknown error"}`;
          }
        }
      })
    }
  });

  return result.toUIMessageStreamResponse();
}
