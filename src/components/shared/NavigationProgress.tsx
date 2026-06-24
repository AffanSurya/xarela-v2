"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isNavigating, setIsNavigating] = useState(false);

  useEffect(() => {
    // When pathname or searchParams change, we've navigated
    setIsNavigating(true);

    const timer = setTimeout(() => {
      setIsNavigating(false);
    }, 500);

    return () => clearTimeout(timer);
  }, [pathname, searchParams]);

  // We also want to listen to click events on links to show progress immediately
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const anchor = target.closest("a");
      
      if (
        anchor && 
        anchor.href && 
        anchor.href.startsWith(window.location.origin) && 
        !anchor.hasAttribute("download") &&
        anchor.target !== "_blank"
      ) {
        const currentUrl = window.location.pathname + window.location.search;
        const targetUrl = anchor.pathname + anchor.search;
        
        // Only show if navigating to a different URL
        if (currentUrl !== targetUrl) {
          setIsNavigating(true);
        }
      }
    };

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  if (!isNavigating) return null;

  return (
    <div className="fixed top-0 left-0 right-0 h-[3px] z-[100] overflow-hidden">
      <div className="h-full bg-gradient-to-r from-emerald-400 via-emerald-500 to-emerald-300 w-full animate-progress origin-left" />
    </div>
  );
}
