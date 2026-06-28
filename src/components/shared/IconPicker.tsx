import React, { useState, useRef, useEffect } from "react";
import * as LucideIcons from "lucide-react";

// Daftar icon populer yang sering dipakai untuk kategori keuangan
const POPULAR_ICONS = [
  "ShoppingCart", "Utensils", "Coffee", "Car", "Bus", "Train", 
  "Plane", "Home", "Wifi", "Zap", "Droplet", "Smartphone", 
  "Monitor", "HeartPulse", "Pill", "Stethoscope", "Briefcase",
  "GraduationCap", "Book", "Gamepad2", "Music", "Tv", 
  "Ticket", "Shirt", "ShoppingBag", "Gift", "Baby", "Dog",
  "Coins", "CreditCard", "Wallet", "PiggyBank", "Landmark",
  "ArrowUpRight", "ArrowDownRight", "Flame", "Globe", "HelpCircle",
  "Scissors", "Camera", "Trophy", "Dumbbell", "Umbrella", "Tent"
];

interface IconPickerProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export function IconPicker({ value, onChange, disabled }: IconPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Filter icons
  const filteredIcons = POPULAR_ICONS.filter(icon => 
    icon.toLowerCase().includes(search.toLowerCase())
  );

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Icon preview
  let IconPreview = null;
  if (value) {
    IconPreview = (LucideIcons as unknown as Record<string, React.ElementType>)[value];
    if (!IconPreview) {
      const pascal = value.split(/[-_ ]+/).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join('');
      IconPreview = (LucideIcons as unknown as Record<string, React.ElementType>)[pascal];
    }
  }

  return (
    <div className="relative" ref={wrapperRef}>
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <input
            type="text"
            placeholder="e.g. 🛒, ShoppingCart"
            className="w-full bg-black border border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-blue-500/50"
            value={value}
            onChange={(e) => {
              onChange(e.target.value);
              setSearch(e.target.value);
            }}
            onFocus={() => setIsOpen(true)}
            disabled={disabled}
          />
        </div>
        <div className="w-10 h-10 shrink-0 bg-zinc-900 border border-white/10 rounded-xl flex items-center justify-center text-zinc-400 overflow-hidden">
          {IconPreview ? (
            <IconPreview className="w-5 h-5 text-zinc-100" />
          ) : (
            (value && Array.from(value).length <= 3) ? (
              <span className="text-lg leading-none">{value}</span>
            ) : (
              <LucideIcons.HelpCircle className="w-5 h-5 opacity-50" />
            )
          )}
        </div>
      </div>

      {isOpen && !disabled && (
        <div className="absolute z-50 top-full mt-2 w-full max-h-60 overflow-y-auto bg-zinc-950 border border-white/10 rounded-xl shadow-xl p-2 custom-scrollbar">
          <div className="text-xs font-semibold text-zinc-500 px-2 pt-1 pb-2">Popular Suggestions</div>
          {filteredIcons.length > 0 ? (
            <div className="grid grid-cols-6 gap-1">
              {filteredIcons.map((iconName) => {
                const IconComp = (LucideIcons as unknown as Record<string, React.ElementType>)[iconName];
                if (!IconComp) return null;
                return (
                  <button
                    key={iconName}
                    type="button"
                    onClick={() => {
                      onChange(iconName);
                      setIsOpen(false);
                      setSearch(""); // reset search on pick
                    }}
                    className="flex flex-col items-center justify-center gap-1 p-2 rounded-lg hover:bg-white/10 transition-colors group"
                    title={iconName}
                  >
                    <IconComp className="w-5 h-5 text-zinc-400 group-hover:text-zinc-100" />
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="text-center text-zinc-500 text-sm py-4">
              Type exactly to use other Lucide icons or Emojis.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
