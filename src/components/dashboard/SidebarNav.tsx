"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/components/providers/I18nProvider";
import { 
  LayoutDashboard, 
  Wallet, 
  History, 
  Repeat, 
  Tags,
  Settings,
  Sparkles,
  Bitcoin,
  TrendingUp,
  LineChart,
  Landmark,
  CalendarDays
} from "lucide-react";

const navigation = [
  { nameKey: "dashboard", href: "/dashboard", icon: LayoutDashboard },
  { nameKey: "advisor", href: "/dashboard/advisor", icon: Sparkles },
  { nameKey: "wealth", href: "/dashboard/wealth", icon: LineChart },
  { nameKey: "calendar", href: "/dashboard/calendar", icon: CalendarDays },
  { nameKey: "wallets", href: "/dashboard/wallets", icon: Wallet },
  { nameKey: "transactions", href: "/dashboard/transactions", icon: History },
  { nameKey: "crypto", href: "/dashboard/crypto", icon: Bitcoin },
  { nameKey: "stocks", href: "/dashboard/stocks", icon: TrendingUp },
  { nameKey: "mutual_funds", href: "/dashboard/mutual-funds", icon: Landmark },
  { nameKey: "subscriptions", href: "/dashboard/subscriptions", icon: Repeat },
  { nameKey: "categories", href: "/dashboard/settings/categories", icon: Tags },
  { nameKey: "settings", href: "/dashboard/settings/profile", icon: Settings },
];

export function SidebarNav() {
  const pathname = usePathname();
  const { t } = useI18n();

  return (
    <nav className="flex flex-col gap-1.5">
      {navigation.map((item) => {
        // Ensure Dashboard only matches exactly "/dashboard"
        const isActive = item.href === "/dashboard" 
          ? pathname === "/dashboard" 
          : pathname.startsWith(item.href);

        return (
          <Link
            key={item.nameKey}
            href={item.href}
            prefetch={true}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-all duration-200 border ${
              isActive
                ? "bg-white/5 border-white/15 text-white font-medium shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]"
                : "border-transparent text-zinc-400 hover:text-zinc-100 hover:bg-white/5 hover:border-white/5"
            }`}
          >
            <item.icon className={`h-4 w-4 ${isActive ? "text-emerald-400" : "text-zinc-400"}`} />
            {t(`navigation.${item.nameKey}`)}
          </Link>
        );
      })}
    </nav>
  );
}
