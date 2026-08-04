"use client";

import { useRef, useState, useEffect } from "react";
import { MenuView } from "@/components/chilli-lounge/menu-view";
import { FloatingCartButton } from "@/components/chilli-lounge/floating-cart-btn";
import { CartSheet } from "@/components/chilli-lounge/cart-sheet";
import { CheckoutView } from "@/components/chilli-lounge/checkout-view";
import { OrderConfirmation } from "@/components/chilli-lounge/order-confirmation";
import { AnimatePresence, motion } from "framer-motion";
import { useOrderStore } from "@/lib/store";
import { Loader2 } from "lucide-react";

export default function HomePage() {
  const currentView = useOrderStore((s) => s.currentView);

  return (
    <div className="min-h-screen bg-[#1f1a17]">
      <AnimatePresence mode="wait">
        {currentView === "menu" && (
          <motion.div
            key="menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <MenuView />
            <FloatingCartButton />
          </motion.div>
        )}

        {currentView === "checkout" && (
          <motion.div
            key="checkout"
            initial={{ x: "100%", opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "100%", opacity: 0 }}
            transition={{ type: "tween", duration: 0.35, ease: "easeInOut" }}
            className="fixed inset-0 z-20 bg-[#1f1a17] overflow-y-auto"
          >
            <CheckoutView />
          </motion.div>
        )}

        {currentView === "confirmation" && (
          <motion.div
            key="confirmation"
            initial={{ x: "100%", opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "100%", opacity: 0 }}
            transition={{ type: "tween", duration: 0.4, ease: "easeInOut" }}
            className="fixed inset-0 z-20 bg-[#1f1a17]"
          >
            <OrderConfirmation />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cart sheet is always mounted */}
      <CartSheet />
    </div>
  );
}