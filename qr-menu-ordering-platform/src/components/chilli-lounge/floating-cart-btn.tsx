"use client";

import { useMemo } from "react";
import { useOrderStore } from "@/lib/store";
import { ShoppingCart } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export function FloatingCartButton() {
  const items = useOrderStore((s) => s.items);
  const setCartSheetOpen = useOrderStore((s) => s.setCartSheetOpen);

  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  // ── Spice Meter: dynamic color & glow based on cart load ──
  const spiceLevel = useMemo(() => {
    if (itemCount <= 0) return 0;
    if (itemCount <= 2) return 1;
    if (itemCount <= 4) return 2;
    return 3;
  }, [itemCount]);

  const spiceConfig = useMemo(() => {
    switch (spiceLevel) {
      case 1:
        return {
          bg: "bg-[#f4b41a]",
          text: "text-[#1f1a17]",
          glowClass: "spice-glow-gold",
          badgeBg: "bg-[#1f1a17]",
          badgeText: "text-[#f4b41a]",
          badgeBorder: "border-[#f4b41a]",
          label: "",
        };
      case 2:
        return {
          bg: "bg-gradient-to-r from-[#f4b41a] to-[#e88830]",
          text: "text-[#1f1a17]",
          glowClass: "spice-glow-orange",
          badgeBg: "bg-[#1f1a17]",
          badgeText: "text-[#f4b41a]",
          badgeBorder: "border-[#e88830]",
          label: "",
        };
      case 3:
        return {
          bg: "bg-gradient-to-r from-[#e8402c] to-[#c93020]",
          text: "text-white",
          glowClass: "spice-glow-chili",
          badgeBg: "bg-[#f4b41a]",
          badgeText: "text-[#1f1a17]",
          badgeBorder: "border-[#e8402c]",
          label: "",
        };
      default:
        return {
          bg: "bg-[#f4b41a]",
          text: "text-[#1f1a17]",
          glowClass: "",
          badgeBg: "bg-[#1f1a17]",
          badgeText: "text-[#f4b41a]",
          badgeBorder: "border-[#f4b41a]",
          label: "",
        };
    }
  }, [spiceLevel]);

  return (
    <AnimatePresence>
      {itemCount > 0 && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 25 }}
          className="fixed bottom-0 left-0 right-0 z-40 p-4 pb-6 bg-gradient-to-t from-[#1f1a17] via-[#1f1a17]/80 to-transparent pointer-events-none"
        >
          <button
            onClick={() => setCartSheetOpen(true)}
            className={`pointer-events-auto w-full flex items-center justify-between ${spiceConfig.bg} ${spiceConfig.text} rounded-2xl px-5 py-4 active:scale-[0.97] transition-transform ${spiceConfig.glowClass}`}
          >
            <div className="flex items-center gap-3">
              <div className="relative">
                <ShoppingCart className="w-5 h-5" />
                <span
                  className={`absolute -top-2.5 -right-2.5 ${spiceConfig.badgeBg} ${spiceConfig.badgeText} text-[0.65rem] font-extrabold rounded-full w-5 h-5 flex items-center justify-center border-2 ${spiceConfig.badgeBorder}`}
                >
                  {itemCount}
                </span>
              </div>
              <span className="font-bold text-sm">
                {itemCount} {itemCount === 1 ? "item" : "items"}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-[0.8rem] opacity-70 font-medium">
                View Cart
              </span>
              <span className="font-extrabold text-lg tabular-nums">
                ₹{total}
              </span>
            </div>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}