import { auth } from "@/auth";
import { db } from "@/db";
import { 
  wallets, transactions, categories, users, subscriptions, 
  cryptoConnections, cryptoAssets, stockAssets, passiveIncome, 
  historicalNetWorth, savingsGoals, debts, categoryBudgets,
  priceAlerts, walletShares, mutualFundAssets
} from "@/db/schema";
import { eq, desc, asc, and, gte, lte, sum, sql, or, isNull } from "drizzle-orm";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { google } from "@ai-sdk/google";
import { streamText, convertToModelMessages, UIMessage, tool } from "ai";
import { z } from "zod";
import { createTransactionAction } from "@/actions/transaction";
import { buildSystemPrompt } from "@/lib/prompts";
import { decryptDeterministic } from "@/lib/encryption";
import { getCurrentBillingCycle } from "@/lib/date-cycle";

const openrouter = createOpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  const userId = session.user.id;
  const { searchParams } = new URL(req.url);
  const queryModel = searchParams.get("model");

  const { messages: uiMessages, model: bodyModel } = (await req.json()) as {
    messages: UIMessage[];
    model?: string;
  };

  const selectedModelId = queryModel || bodyModel || "openrouter/owl-alpha";

  // Fetch user's financial data for context
  const [
    userWallets, 
    userTransactionsRaw, 
    userData, 
    subscriptionsData, 
    cryptoAssetsData, 
    stockAssetsData, 
    passiveIncomeData, 
    historicalData,
    savingsDataRaw,
    debtsDataRaw,
    budgetsData,
    categoriesData,
    priceAlertsData,
    sharedWalletsData,
    lastMonthAggregates,
    mutualFundsData
  ] = await Promise.all([
    db.select({
      id: wallets.id,
      name: wallets.name,
      balance: wallets.balance,
      isLiquid: wallets.isLiquid,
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
    
    db.select().from(historicalNetWorth).where(eq(historicalNetWorth.userId, userId)).orderBy(desc(historicalNetWorth.date)).limit(6),
    
    db.select({
      id: savingsGoals.id,
      name: savingsGoals.name,
      targetAmount: savingsGoals.targetAmount,
      currentAmount: savingsGoals.currentAmount,
      targetDate: savingsGoals.targetDate,
      linkedWalletId: savingsGoals.linkedWalletId,
      walletBalance: wallets.balance,
      goalType: savingsGoals.goalType,
      priority: savingsGoals.priority,
    }).from(savingsGoals)
      .leftJoin(wallets, eq(savingsGoals.linkedWalletId, wallets.id))
      .where(eq(savingsGoals.userId, userId))
      .orderBy(asc(savingsGoals.priority)),
    
    db.select().from(debts).where(eq(debts.userId, userId)),
    
    db.select({
      limit: categoryBudgets.budgetLimit,
      categoryName: categories.name
    }).from(categoryBudgets)
      .innerJoin(categories, eq(categoryBudgets.categoryId, categories.id))
      .where(eq(categoryBudgets.userId, userId)),

    db.select({
      name: categories.name,
      type: categories.type
    }).from(categories)
      .where(or(isNull(categories.userId), eq(categories.userId, userId))),

    db.select().from(priceAlerts).where(eq(priceAlerts.userId, userId)),

    db.select({
      walletId: walletShares.walletId,
      role: walletShares.role
    }).from(walletShares).innerJoin(wallets, eq(walletShares.walletId, wallets.id))
      .where(or(eq(wallets.userId, userId), eq(walletShares.sharedWithUserId, userId))),

    db.select({
      type: transactions.type,
      total: sum(transactions.amount).mapWith(Number)
    })
    .from(transactions)
    .innerJoin(wallets, eq(transactions.walletId, wallets.id))
    .where(
      and(
        eq(wallets.userId, userId),
        gte(transactions.date, new Date(new Date().getFullYear() - (new Date().getMonth() === 0 ? 1 : 0), new Date().getMonth() === 0 ? 11 : new Date().getMonth() - 1, 1)),
        lte(transactions.date, new Date(new Date().getFullYear() - (new Date().getMonth() === 0 ? 1 : 0), new Date().getMonth() === 0 ? 11 : new Date().getMonth() - 1 + 1, 0))
      )
    )
    .groupBy(transactions.type),
    
    db.select().from(mutualFundAssets).where(eq(mutualFundAssets.userId, userId))
  ]);

  const userTransactions = userTransactionsRaw.map(t => ({ ...t, description: t.description ? decryptDeterministic(t.description) : null }));
  const savingsData = savingsDataRaw.map(s => {
    const actualAmount = s.linkedWalletId && s.walletBalance !== null ? s.walletBalance : s.currentAmount;
    return { ...s, currentAmount: actualAmount };
  });
  const debtsData = debtsDataRaw.map(d => ({ ...d, name: decryptDeterministic(d.name) }));

  const user = userData[0];
  const budgetLimit = user?.monthlyBudgetLimit ? parseFloat(user.monthlyBudgetLimit) : null;
  const riskProfileLabels: Record<string, string> = {
    CONSERVATIVE: "Konservatif (Prioritas: keamanan modal, deposito, obligasi)",
    MODERATE: "Moderat (Seimbang: saham blue-chip + obligasi + sedikit kripto)",
    AGGRESSIVE: "Agresif (Orientasi pertumbuhan: saham growth, kripto, high-risk)",
  };
  const riskProfileStr = riskProfileLabels[user?.riskProfile || "MODERATE"] || "Belum diatur";

  // Compute financial summaries
  const fiatNetWorth = userWallets.reduce((sum, w) => sum + parseFloat(w.balance || "0"), 0);
  const cryptoNetWorth = cryptoAssetsData.reduce((sum, a) => sum + parseFloat(a.crypto_assets.fiatValue || "0"), 0);
  const stockNetWorth = stockAssetsData.reduce((sum, a) => sum + (parseFloat(a.shares || "0") * parseFloat(a.currentPrice || "0")), 0);
  const mutualFundNetWorth = mutualFundsData.reduce((sum, a) => sum + (Number(a.totalUnits) * Number(a.currentNav)), 0);
  
  const totalNetWorth = fiatNetWorth + cryptoNetWorth + stockNetWorth + mutualFundNetWorth;
  const fiatPct = totalNetWorth > 0 ? ((fiatNetWorth / totalNetWorth) * 100).toFixed(1) : 0;
  const cryptoPct = totalNetWorth > 0 ? ((cryptoNetWorth / totalNetWorth) * 100).toFixed(1) : 0;
  const stockPct = totalNetWorth > 0 ? ((stockNetWorth / totalNetWorth) * 100).toFixed(1) : 0;
  const mutualFundPct = totalNetWorth > 0 ? ((mutualFundNetWorth / totalNetWorth) * 100).toFixed(1) : 0;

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

  // Keywords to detect investment-related expense categories
  const INVESTMENT_KEYWORDS = [
    "investasi", "invest", "saham", "reksa dana", "reksadana", "crypto", "kripto",
    "bitcoin", "ethereum", "btc", "eth", "deposito", "obligasi", "sukuk", "etf",
    "index fund", "beli aset", "top-up portofolio", "portofolio", "dca",
    "dollar cost", "nabung saham", "rdpu", "rdpt", "campuran", "sbr", "ots",
  ];
  const isInvestmentCategory = (categoryName: string | null): boolean => {
    if (!categoryName) return false;
    const lower = categoryName.toLowerCase();
    return INVESTMENT_KEYWORDS.some((kw) => lower.includes(kw));
  };

  const userResetDay = user?.budgetResetDay || 1;
  const currentBillingCycle = getCurrentBillingCycle(userResetDay);
  const daysLeftInCycle = currentBillingCycle.daysLeft;
  const remainingGlobalBudget = budgetLimit ? budgetLimit - monthlyExpense : 0;
  const dailyBurnRate = remainingGlobalBudget > 0 && daysLeftInCycle > 0 ? remainingGlobalBudget / daysLeftInCycle : 0;

  const lastMonthIncome = lastMonthAggregates.find(a => a.type === 'INCOME')?.total || 0;
  const lastMonthExpense = lastMonthAggregates.find(a => a.type === 'EXPENSE')?.total || 0;
  const incomeMomPct = lastMonthIncome > 0 ? (((monthlyIncome - lastMonthIncome) / lastMonthIncome) * 100) : 0;

  // Aggregate expenses by category — split into lifestyle (konsumtif) vs investment (produktif)
  const categoryTotals: Record<string, number> = {};
  const lifestyleCategoryTotals: Record<string, number> = {};
  const investmentCategoryTotals: Record<string, number> = {};

  currentMonthTxns
    .filter((t) => t.type === "EXPENSE")
    .forEach((t) => {
      const cat = t.categoryName || "Lainnya";
      categoryTotals[cat] = (categoryTotals[cat] || 0) + parseFloat(t.amount || "0");
      if (isInvestmentCategory(cat)) {
        investmentCategoryTotals[cat] = (investmentCategoryTotals[cat] || 0) + parseFloat(t.amount || "0");
      } else {
        lifestyleCategoryTotals[cat] = (lifestyleCategoryTotals[cat] || 0) + parseFloat(t.amount || "0");
      }
    });

  const monthlyLifestyleExpense = Object.values(lifestyleCategoryTotals).reduce((s, v) => s + v, 0);
  const monthlyInvestmentExpense = Object.values(investmentCategoryTotals).reduce((s, v) => s + v, 0);
  const expenseMomPct = lastMonthExpense > 0 ? (((monthlyLifestyleExpense - lastMonthExpense) / lastMonthExpense) * 100) : 0;

  // Top lifestyle (konsumtif) categories — investment categories excluded
  const topCategories = Object.entries(lifestyleCategoryTotals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, total]) => `${name}: Rp ${Math.round(total).toLocaleString("id-ID")}`)
    .join("\n");

  // Top investment categories from expense transactions
  const topInvestmentCategories = Object.entries(investmentCategoryTotals)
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

  const systemSavings = savingsData.filter(s => s.goalType === "SYSTEM");
  const dedicatedWalletIds = systemSavings.filter(s => s.linkedWalletId).map(s => s.linkedWalletId);

  const rawLiquidFiat = userWallets
    .filter(w => w.isLiquid)
    .reduce((sum, w) => sum + parseFloat(w.balance || "0"), 0);

  const dedicatedWalletsBalance = userWallets
    .filter(w => dedicatedWalletIds.includes(w.id))
    .reduce((sum, w) => sum + parseFloat(w.balance || "0"), 0);

  const mingledSavingsBalance = systemSavings
    .filter(s => !s.linkedWalletId)
    .reduce((sum, s) => sum + parseFloat(s.currentAmount || "0"), 0);

  const protectedWealthTotal = dedicatedWalletsBalance + mingledSavingsBalance;
  const liquidFiat = Math.max(0, rawLiquidFiat - protectedWealthTotal);

  const walletSummary = userWallets.map((w) => {
    const isShared = sharedWalletsData.some(sw => sw.walletId === w.id);
    const isDedicated = dedicatedWalletIds.includes(w.id);
    const liquidTag = w.isLiquid && !isDedicated ? '' : ' [🔒 Terkunci]';
    return `- ${w.name} ${isShared ? '[Dompet Bersama]' : ''}${liquidTag}: Rp ${Math.round(parseFloat(w.balance || "0")).toLocaleString("id-ID")}`;
  }).join("\n");
  
  const subscriptionsSummary = subscriptionsData.length > 0
    ? subscriptionsData.map(s => `- [${s.obligationType === 'MANDATORY' ? '🔴 Wajib' : s.obligationType === 'TAX' ? '🟡 Pajak' : '🟢 Opsional'}] ${s.name}: Rp ${Math.round(parseFloat(s.amount || "0")).toLocaleString("id-ID")} (Next: ${new Date(s.nextBillingDate).toLocaleDateString("id-ID")})`).join("\n")
    : "Belum ada langganan aktif.";

  const cryptoSummary = cryptoAssetsData.length > 0
    ? cryptoAssetsData.map(a => `- ${a.crypto_assets.symbol}: ${a.crypto_assets.balance} (Rp ${Math.round(parseFloat(a.crypto_assets.fiatValue || "0")).toLocaleString("id-ID")})`).join("\n")
    : "Belum ada aset kripto.";

  const stockSummary = stockAssetsData.length > 0
    ? stockAssetsData.map(a => {
        const avg = parseFloat(a.averageBuyPrice || "0");
        const current = parseFloat(a.currentPrice || "0");
        const shares = parseFloat(a.shares || "0");
        const costBasis = avg * shares;
        const marketValue = current * shares;
        const pnl = marketValue - costBasis;
        const pnlPct = costBasis > 0 ? (pnl / costBasis) * 100 : 0;
        return `- ${a.ticker}: ${shares} lot (Avg: Rp ${Math.round(avg)}, Cur: Rp ${Math.round(current)}) | PnL: ${pnl >= 0 ? '+' : ''}${typeof pnlPct === 'number' ? pnlPct.toFixed(2) : pnlPct}% (Rp ${Math.round(pnl).toLocaleString("id-ID")})`;
      }).join("\n")
    : "Belum ada aset saham.";

  const passiveIncomeSummary = passiveIncomeData.length > 0
    ? passiveIncomeData.map(p => `- [${new Date(p.date).toLocaleDateString("id-ID")}] ${p.assetName} (${p.type}): Rp ${Math.round(parseFloat(p.amount || "0")).toLocaleString("id-ID")} -> ${p.status}`).join("\n")
    : "Belum ada riwayat pendapatan pasif.";

  const mutualFundsSummary = mutualFundsData.length > 0
    ? mutualFundsData.map(a => {
        const marketValue = Number(a.totalUnits) * Number(a.currentNav);
        const pnl = marketValue - Number(a.totalInvested);
        const pnlPct = Number(a.totalInvested) > 0
          ? (pnl / Number(a.totalInvested) * 100).toFixed(2) : "0";
        const typeLabels: Record<string, string> = {
          PASAR_UANG: "RDPU", PENDAPATAN_TETAP: "RDPT",
          CAMPURAN: "Campuran", SAHAM: "RD Saham", INDEX: "Index"
        };
        return `- ${a.fundName} (${typeLabels[a.fundType] || a.fundType}): ` +
          `${a.totalUnits} unit × NAB Rp ${Number(a.currentNav).toLocaleString("id-ID")} = ` +
          `Rp ${Math.round(marketValue).toLocaleString("id-ID")} | ` +
          `PnL: ${pnl >= 0 ? '+' : ''}${pnlPct}% (Rp ${Math.round(pnl).toLocaleString("id-ID")}) | ` +
          `Platform: ${a.platform}`;
      }).join("\n")
    : "Belum ada aset reksadana.";

  // New Data Summaries
  const regularSavings = savingsData.filter(s => s.goalType !== "SYSTEM");

  const savingsSummary = regularSavings.length > 0
    ? regularSavings.map((s, index) => {
        const pct = Math.round((parseFloat(s.currentAmount || "0") / parseFloat(s.targetAmount || "1")) * 100);
        return `- [Prioritas ${index + 1}] ${s.name}: Terkumpul Rp ${Math.round(parseFloat(s.currentAmount || "0")).toLocaleString("id-ID")} dari target Rp ${Math.round(parseFloat(s.targetAmount || "0")).toLocaleString("id-ID")} (${pct}%) - Target: ${s.targetDate ? new Date(s.targetDate).toLocaleDateString("id-ID") : 'Tidak ada'}`;
      }).join("\n")
    : "Belum ada target tabungan.";

  let emergencyFundSummary = "Belum dikonfigurasi.";
  if (systemSavings.length > 0) {
    const ef = systemSavings[0];
    const target = parseFloat(ef.targetAmount || "1");
    const current = parseFloat(ef.currentAmount || "0");
    const pct = Math.round((current / target) * 100);
    const status = pct >= 100 ? "✅ AMAN" : pct >= 50 ? "⚠️ BELUM CUKUP" : "🚨 KRITIS";
    emergencyFundSummary = `Target: Rp ${Math.round(target).toLocaleString("id-ID")}\nTerkumpul: Rp ${Math.round(current).toLocaleString("id-ID")} (${pct}%)\nStatus: ${status}`;
  }

  const mandatoryTotal = subscriptionsData
    .filter(s => s.obligationType === "MANDATORY" || s.obligationType === "TAX")
    .reduce((sum, s) => sum + parseFloat(s.amount || "0"), 0);

  const discretionaryTotal = subscriptionsData
    .filter(s => s.obligationType === "DISCRETIONARY")
    .reduce((sum, s) => sum + parseFloat(s.amount || "0"), 0);

  const trueDisposable = monthlyIncome - mandatoryTotal;

  const obligationsSummary = `Total Wajib (Mandatory/Tax): Rp ${Math.round(mandatoryTotal).toLocaleString("id-ID")}
Gaji Bersih (True Disposable): Rp ${Math.round(trueDisposable).toLocaleString("id-ID")}
Total Opsional (Discretionary): Rp ${Math.round(discretionaryTotal).toLocaleString("id-ID")} (${monthlyIncome > 0 ? ((discretionaryTotal / monthlyIncome) * 100).toFixed(1) : 0}% dari pemasukan)`;

  const debtsSummary = debtsData.length > 0
    ? debtsData.map(d => `- ${d.name} (${d.type === "PAYABLE" ? "Hutang" : "Piutang"}): Sisa Rp ${Math.round(parseFloat(d.remainingAmount || "0")).toLocaleString("id-ID")} dari total Rp ${Math.round(parseFloat(d.totalAmount || "0")).toLocaleString("id-ID")} - Jatuh Tempo: ${d.dueDate ? new Date(d.dueDate).toLocaleDateString("id-ID") : 'Tidak ada'}`).join("\n")
    : "Tidak ada catatan utang/piutang.";

  const categoryBudgetsSummary = budgetsData.length > 0
    ? budgetsData.map(b => {
        const spent = categoryTotals[b.categoryName] || 0;
        const limit = parseFloat(b.limit || "0");
        const remaining = limit - spent;
        return `- ${b.categoryName}: Limit Rp ${Math.round(limit).toLocaleString("id-ID")} | Terpakai: Rp ${Math.round(spent).toLocaleString("id-ID")} | Sisa: Rp ${Math.round(remaining).toLocaleString("id-ID")}`;
      }).join("\n")
    : "Belum ada limit budget kategori khusus.";

  const categoriesListSummary = categoriesData.length > 0
    ? categoriesData.map(c => `- ${c.name} (${c.type === "INCOME" ? "Pemasukan" : "Pengeluaran"})`).join("\n")
    : "Belum ada daftar kategori.";

  const priceAlertsSummary = priceAlertsData.length > 0
    ? priceAlertsData.map(p => `- ${p.symbol} (${p.assetType}): Target ${p.condition === 'ABOVE' ? '>=' : '<='} ${p.targetPrice} | Status: ${p.isActive ? 'Aktif' : 'Nonaktif'}`).join("\n")
    : "Belum ada pantauan harga aset.";

  const netWorthHistorySummary = historicalData.length > 0
    ? historicalData.map(h => `- ${new Date(h.date).toLocaleDateString("id-ID", { month: "short", year: "numeric" })}: Rp ${Math.round(parseFloat(h.grandTotal || "0")).toLocaleString("id-ID")}`).join("\n")
    : "Tidak ada data historis.";

  const financialDataString = `
👤 Profil Risiko Investasi: ${riskProfileStr}

📊 Ringkasan Kekayaan (Net Worth):
Total Keseluruhan: Rp ${Math.round(totalNetWorth).toLocaleString("id-ID")}
${netWorthTrendStr}
- Fiat (Uang Tunai/Bank): Rp ${Math.round(fiatNetWorth).toLocaleString("id-ID")} (${fiatPct}%)
  - 💰 Uang Cair (Safe-to-Spend): Rp ${Math.round(liquidFiat).toLocaleString("id-ID")}
  - 🛡️ Dana Darurat Terproteksi: Rp ${Math.round(protectedWealthTotal).toLocaleString("id-ID")}
  - 🔒 Dana Terkunci (Pensiun/Deposito): Rp ${Math.round(fiatNetWorth - rawLiquidFiat).toLocaleString("id-ID")}
- Kripto: Rp ${Math.round(cryptoNetWorth).toLocaleString("id-ID")} (${cryptoPct}%)
- Saham: Rp ${Math.round(stockNetWorth).toLocaleString("id-ID")} (${stockPct}%)
- Reksadana: Rp ${Math.round(mutualFundNetWorth).toLocaleString("id-ID")} (${mutualFundPct}%)

📈 Rekam Jejak Kekayaan (Maks 6 Bulan Terakhir):
${netWorthHistorySummary}

⚠️ Perhatian Minggu Ini (Jatuh Tempo <= 7 Hari):
${upcomingAlertsSummary}

🔔 Pantauan Harga Aset (Price Alerts):
${priceAlertsSummary}

💼 Daftar Wallet Fiat:
${walletSummary || "Belum ada wallet terdaftar."}

🪙 Portofolio Kripto:
${cryptoSummary}

📈 Portofolio Saham:
${stockSummary}

🏦 Portofolio Reksadana:
${mutualFundsSummary}

📅 Ringkasan Bulan Ini (${now.toLocaleDateString("id-ID", { month: "long", year: "numeric" })}):
Total Pemasukan: Rp ${Math.round(monthlyIncome).toLocaleString("id-ID")} (Bulan lalu: Rp ${Math.round(lastMonthIncome).toLocaleString("id-ID")} | ${incomeMomPct > 0 ? '+' : ''}${incomeMomPct.toFixed(1)}%)
Total Pengeluaran (Seluruhnya): Rp ${Math.round(monthlyExpense).toLocaleString("id-ID")}
  ├─ Pengeluaran Konsumtif (Lifestyle): Rp ${Math.round(monthlyLifestyleExpense).toLocaleString("id-ID")} (MoM vs bulan lalu: ${expenseMomPct > 0 ? '+' : ''}${expenseMomPct.toFixed(1)}%)
  └─ Pengeluaran Investasi (Produktif via Transaksi): Rp ${Math.round(monthlyInvestmentExpense).toLocaleString("id-ID")}
Saldo Bersih Bulan Ini: Rp ${Math.round(monthlyIncome - monthlyExpense).toLocaleString("id-ID")}
Limit Budget Global Bulanan: ${budgetLimit ? `Rp ${Math.round(budgetLimit).toLocaleString("id-ID")} | Sisa Budget: Rp ${Math.round(remainingGlobalBudget).toLocaleString("id-ID")}` : "Belum diatur"}
Batas Aman Pengeluaran Harian (Sisa ${daysLeftInCycle} Hari sampai reset siklus): Rp ${Math.round(dailyBurnRate).toLocaleString("id-ID")}
Periode Siklus Keuangan: ${currentBillingCycle.label}

📑 Daftar Kategori Tersedia:
${categoriesListSummary}

📂 Top Kategori Konsumtif/Lifestyle Bulan Ini (BUKAN Investasi):
${topCategories || "Belum ada data pengeluaran konsumtif bulan ini."}

📈 Pengeluaran Investasi via Transaksi Bulan Ini (Kategori Produktif — JANGAN dikritik):
${topInvestmentCategories || "Belum ada pengeluaran investasi yang tercatat via transaksi bulan ini."}

💰 Top Sumber Pemasukan Bulan Ini:
${topIncomeCategories || "Belum ada data pemasukan bulan ini."}

🆘 Status Dana Darurat (Emergency Fund):
${emergencyFundSummary}

🎯 Target Tabungan (Savings):
${savingsSummary}

🤝 Catatan Utang / Piutang (Debts):
${debtsSummary}

⚠️ Limit Budget per Kategori Khusus:
${categoryBudgetsSummary}

📑 Alokasi Gaji & Kewajiban (Disposable Income):
${obligationsSummary}

🔄 Langganan Aktif (Subscriptions):
${subscriptionsSummary}

💸 Riwayat Pendapatan Pasif (Dividen/Yield) Terakhir:
${passiveIncomeSummary}

📋 Riwayat Transaksi Dompet Terbaru:
${recentTxns || "Belum ada transaksi tercatat."}
`.trim();

  const systemPrompt = buildSystemPrompt(financialDataString);

  const modelMessages = await convertToModelMessages(uiMessages);

  let aiModel;
  if (selectedModelId.startsWith("google/gemini-")) {
    aiModel = google(selectedModelId.replace("google/", ""));
  } else if (selectedModelId.startsWith("gemini-")) {
    aiModel = google(selectedModelId);
  } else {
    aiModel = openrouter(selectedModelId);
  }

  try {
    const result = streamText({
      model: aiModel,
      system: systemPrompt,
      // @ts-expect-error MaxTokens type config mismatch
      maxTokens: 4000,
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
  } catch (error: unknown) {
    console.error("AI Model Error:", error);
    const errObj = error as Record<string, unknown>;
    const errorMessage = error instanceof Error ? error.message : String(error);
    
    // Check if it's a rate limit or limit error
    if (errorMessage.includes("429") || errObj?.status === 429 || errorMessage.toLowerCase().includes("limit") || errorMessage.toLowerCase().includes("credits")) {
      return new Response(JSON.stringify({ error: "Model ini sedang terkena limit atau kuota habis. Silakan ganti ke model lain yang tersedia di pengaturan." }), { status: 429, headers: { 'Content-Type': 'application/json' } });
    }
    
    return new Response(JSON.stringify({ error: "Terjadi kesalahan saat menghubungi model AI. Silakan coba lagi atau ganti model." }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
}
