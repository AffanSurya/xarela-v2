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
    // 1. Coba load exact match dari LucideIcons
    let IconComponent = (LucideIcons as unknown as Record<string, React.ElementType>)[icon];
    
    // 2. Jika tidak ketemu, coba konversi dari kebab-case atau lowercase ke PascalCase (contoh: "globe-check" -> "GlobeCheck")
    if (!IconComponent) {
      const pascalCaseName = icon
        .split(/[-_ ]+/)
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join('');
      IconComponent = (LucideIcons as unknown as Record<string, React.ElementType>)[pascalCaseName];
    }

    if (IconComponent) {
      return <IconComponent className={className} />;
    }
    
    // 3. Jika tetap tidak ditemukan, cek apakah ini emoji atau singkatan pendek
    // Menggunakan Array.from untuk menghitung panjang karakter unicode dengan benar
    const symbolLength = Array.from(icon).length;
    const isEmoji = /\p{Extended_Pictographic}/u.test(icon);
    
    if (symbolLength <= 3 || isEmoji) {
      return (
        <span className={className} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', lineHeight: 1 }}>
          {icon}
        </span>
      );
    }
    // Jika teks panjang dan bukan icon valid/emoji, lanjut ke fallback default di bawah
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
