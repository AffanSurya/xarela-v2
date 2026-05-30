import { auth, signOut } from "@/auth";
import { redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { 
  LayoutDashboard, 
  Wallet, 
  History, 
  Repeat, 
  LogOut,
  Tags,
  Settings
} from "lucide-react";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect("/api/auth/signin?callbackUrl=/dashboard");
  }

  const user = session.user;

  const navigation = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Wallets", href: "/dashboard/wallets", icon: Wallet },
    { name: "Transactions", href: "/dashboard/transactions", icon: History },
    { name: "Subscriptions", href: "/dashboard/subscriptions", icon: Repeat },
    { name: "Categories", href: "/dashboard/settings/categories", icon: Tags },
    { name: "Settings", href: "/dashboard/settings/profile", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#000000] text-zinc-100 flex flex-col md:flex-row">
      {/* Mobile Top Navbar */}
      <header className="h-16 bg-zinc-950 border-b border-white/10 flex items-center justify-between px-6 md:hidden sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <Image
            src="/assets/logo.png"
            alt="Xarela"
            width={32}
            height={32}
            className="w-auto h-7 object-contain"
          />
          <span className="font-bold tracking-tight text-lg bg-gradient-to-r from-zinc-100 to-zinc-400 bg-clip-text text-transparent">
            Xarela
          </span>
        </div>
        
        <div className="flex items-center gap-4">
          {/* User profile image with neon green border */}
          <div className="relative">
            <Image
              src="/assets/avatar.png"
              alt={user.name || "User Avatar"}
              width={32}
              height={32}
              className="rounded-full border border-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)] object-cover"
            />
            <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-zinc-950" />
          </div>
          
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/" });
            }}
          >
            <button
              type="submit"
              className="p-1.5 text-zinc-400 hover:text-zinc-100 transition-colors"
              title="Sign Out"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </form>
        </div>
      </header>

      {/* Desktop Sticky Sidebar */}
      <aside className="w-64 bg-zinc-950 border-r border-white/10 hidden md:flex flex-col fixed inset-y-0 left-0 p-6 z-40 justify-between">
        <div className="flex flex-col gap-8">
          {/* Logo & Brand Header */}
          <div className="flex items-center gap-3 px-2">
            <Image
              src="/assets/logo.png"
              alt="Xarela"
              width={36}
              height={36}
              className="w-auto h-9 object-contain"
            />
            <div className="flex flex-col">
              <span className="font-bold tracking-tight text-lg text-zinc-100">
                Xarela
              </span>
              <span className="text-[10px] text-zinc-500 tracking-widest uppercase font-semibold">
                Wealth Engine
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex flex-col gap-1.5">
            {navigation.map((item, index) => {
              // Highlight the first element (Dashboard) as active in this issue
              const isActive = index === 0;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-all duration-200 border ${
                    isActive
                      ? "bg-white/5 border-white/15 text-white font-medium shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]"
                      : "border-transparent text-zinc-400 hover:text-zinc-100 hover:bg-white/5 hover:border-white/5"
                  }`}
                >
                  <item.icon className={`h-4 w-4 ${isActive ? "text-emerald-400" : "text-zinc-400"}`} />
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer Profile & Sign Out */}
        <div className="flex flex-col gap-4 border-t border-white/10 pt-4 px-2">
          {/* User Details */}
          <div className="flex items-center gap-3">
            <div className="relative">
              <Image
                src="/assets/avatar.png"
                alt={user.name || "User Avatar"}
                width={40}
                height={40}
                className="rounded-full border-2 border-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.5)] object-cover"
              />
              <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-zinc-950" />
            </div>
            
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-semibold text-zinc-100 truncate">
                {user.name}
              </span>
              <span className="text-xs text-zinc-500 truncate">
                {user.email}
              </span>
            </div>
          </div>

          {/* Sign Out Button */}
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/" });
            }}
          >
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-white/10 text-zinc-400 hover:text-zinc-100 hover:bg-rose-950/20 hover:border-rose-900/30 transition-all duration-200 text-sm font-medium"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content Pane */}
      <main className="flex-1 md:pl-64 flex flex-col min-h-screen">
        <div className="flex-1 w-full max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
