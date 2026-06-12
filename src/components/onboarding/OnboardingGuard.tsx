"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";

export function OnboardingGuard({ hasCompletedOnboarding }: { hasCompletedOnboarding: boolean }) {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!hasCompletedOnboarding && pathname !== "/onboarding") {
      router.push("/onboarding");
    }
  }, [hasCompletedOnboarding, pathname, router]);

  return null;
}
