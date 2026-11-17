import { auth, signOut } from "@/auth";
import { redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { LogOut } from "lucide-react";
import { SidebarNav } from "@/components/dashboard/SidebarNav";
import { PrivacyProvider } from "@/providers/PrivacyProvider";
import { PrivacyToggle } from "@/components/shared/PrivacyToggle";
import { OnboardingGuard } from "@/components/onboarding/OnboardingGuard";
import { MobileMenu } from "@/components/dashboard/MobileMenu";
import { getDictionary } from "@/lib/i18n";
import { NavigationProgress } from "@/components/shared/NavigationProgress";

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
  const locale = (user.language as "en" | "id") || "en";
  const dict = await getDictionary(locale);

  return (
    <PrivacyProvider>
      <Suspense fallback={null}>
        <NavigationProgress />
      </Suspense>
      <OnboardingGuard hasCompletedOnboarding={!!user.hasCompletedOnboarding} />
      <div className="min-h-screen bg-[#000000] text-zinc-100 flex flex-col md:flex-row">
        {/* Mobile Top Navbar */}
        <header className="h-16 bg-zinc-950 border-b border-white/10 flex items-center justify-between px-6 md:hidden sticky top-0 z-50">
          <div className="flex items-center gap-3">
            <MobileMenu />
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
            <PrivacyToggle />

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
                  {dict.layout?.wealth_engine || "Wealth Engine"}
                </span>
              </div>
            </div>

            {/* Navigation Links */}
            <SidebarNav />
          </div>

            {/* Footer Profile & Sign Out */}
          <div className="flex flex-col gap-4 border-t border-white/10 pt-4 px-2">
            {/* User Details */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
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
                  <span className="text-xs text-zinc-500 truncate" title={user.email || ""}>
                    {user.email ? `${user.email.split('@')[0].substring(0, 2)}***@${user.email.split('@')[1] || ''}` : ""}
                  </span>
                </div>
              </div>

              <div className="shrink-0">
                <PrivacyToggle />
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
                {dict.layout?.sign_out || "Sign Out"}
              </button>
            </form>
          </div>
        </aside>

        {/* Main Content Pane */}
        <main className="ml-0 md:ml-2 flex-1 md:pl-64 flex flex-col min-h-screen">
          <div className="flex-1 w-full max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </PrivacyProvider>
  );
}
