import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { getHistoricalNetWorthAction, getPassiveIncomeAction } from "@/actions/wealth";
import { HistoricalChart } from "@/components/wealth/HistoricalChart";
import { PassiveIncomeList } from "@/components/wealth/PassiveIncomeList";

export const dynamic = "force-dynamic";

export default async function WealthPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/api/auth/signin?callbackUrl=/dashboard/wealth");
  }

  const [historyRes, incomeRes] = await Promise.all([
    getHistoricalNetWorthAction(),
    getPassiveIncomeAction(),
  ]);

  const history = historyRes.success ? historyRes.data || [] : [];
  const income = incomeRes.success ? incomeRes.data || [] : [];
  const userCurrency = session.user.currency || "IDR";

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-600 bg-clip-text text-transparent">
            Wealth Analytics
          </h1>
          <p className="text-sm text-zinc-500 font-medium">
            Track your net worth trajectory and passive income streams.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <HistoricalChart data={history} userCurrency={userCurrency} />
        </div>
        <div className="lg:col-span-1 space-y-6">
          <PassiveIncomeList data={income} userCurrency={userCurrency} />
        </div>
      </div>
    </div>
  );
}
