import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { getCalendarDailyDataAction } from "@/actions/calendar";
import { CalendarView } from "@/components/calendar/CalendarView";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Kalender Finansial | Xarela",
  description: "Pantau arus kas masuk dan keluar secara visual per hari, per bulan, dan per tahun.",
};

export default async function CalendarPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/api/auth/signin?callbackUrl=/dashboard/calendar");
  }

  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth() + 1;

  // Fetch initial daily data for the current month
  const initialRes = await getCalendarDailyDataAction(currentYear, currentMonth);
  const initialData = initialRes.success && initialRes.data ? initialRes.data : undefined;

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      <CalendarView initialData={initialData} />
    </div>
  );
}
