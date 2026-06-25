import React from "react";
import * as LucideIcons from "lucide-react";
import { ArrowDownRight, ArrowUpRight, HelpCircle } from "lucide-react";

interface CategoryIconProps {
  icon?: string | null;
  type?: "INCOME" | "EXPENSE" | string;
  className?: string;
}

export function CategoryIcon({ icon, type, className = "h-5 w-5" }: CategoryIconProps) {
  if (icon) {
    // Coba load dari LucideIcons terlebih dahulu
    const IconComponent = (LucideIcons as unknown as Record<string, React.ElementType>)[icon];
    if (IconComponent) {
      return <IconComponent className={className} />;
    }
    // Jika tidak ditemukan di LucideIcons, asumsikan itu adalah Emoji (teks pendek)
    return (
      <span className={className} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', lineHeight: 1 }}>
        {icon}
      </span>
    );
  }

  // Fallbacks jika tidak ada icon spesifik
  if (type === "INCOME") {
    return <ArrowDownRight className={className} />;
  }
  if (type === "EXPENSE") {
    return <ArrowUpRight className={className} />;
  }
  
  return <HelpCircle className={className} />;
}
