"use client";

import { useOrderStore } from "@/lib/store";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
} from "@/components/ui/drawer";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";

export function CartSheet() {
  const items = useOrderStore((s) => s.items);
  const cartSheetOpen = useOrderStore((s) => s.cartSheetOpen);
  const setCartSheetOpen = useOrderStore((s) => s.setCartSheetOpen);
  const setQuantity = useOrderStore((s) => s.setQuantity);
  const setCurrentView = useOrderStore((s) => s.setCurrentView);
  const clearCart = useOrderStore((s) => s.clearCart);

  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  const handleCheckout = () => {
    setCartSheetOpen(false);
    setTimeout(() => setCurrentView("checkout"), 200);
  };

  return (
    <Drawer open={cartSheetOpen} onOpenChange={setCartSheetOpen}>
      <DrawerContent className="rounded-t-3xl max-h-[85vh] bg-[#1f1a17] border-t border-[#3d3530]">
        <DrawerHeader className="text-left px-5 pt-5 pb-0">
          <div className="flex items-center justify-between">
            <div>
              <DrawerTitle
                className="text-lg font-bold text-[#fbf3e7]"
                style={{ fontFamily: "var(--font-fraunces), serif" }}
              >
                Your Order
              </DrawerTitle>
              <DrawerDescription className="text-[0.8rem] text-[#a89b8c]">
                {itemCount} {itemCount === 1 ? "item" : "items"} in your cart
              </DrawerDescription>
            </div>
            {items.length > 0 && (
              <button
                onClick={clearCart}
                className="flex items-center gap-1.5 text-[0.75rem] text-[#a89b8c] hover:text-[#e8402c] transition-colors px-2.5 py-1.5 rounded-lg hover:bg-[#e8402c]/10"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
          </div>
        </DrawerHeader>

        {/* Scrollable cart items */}
        <div className="flex-1 overflow-y-auto px-5 py-4 max-h-[50vh]">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-[#a89b8c]">
              <ShoppingBag className="w-12 h-12 mb-3 opacity-30" />
              <p className="text-sm">Your cart is empty</p>
              <p className="text-xs text-[#a89b8c]/60 mt-1">
                Tap ADD on items to start your order
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {items.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center gap-3 bg-[#2a2420] rounded-xl p-3.5 border border-[#3d3530]"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-[#fbf3e7] truncate">
                      {item.name}
                    </p>
                    <p className="text-[0.75rem] text-[#a89b8c] mt-0.5 tabular-nums">
                      ₹{item.price} &times; {item.quantity}
                    </p>
                  </div>

                  {/* Quantity stepper */}
                  <div className="flex items-center gap-1 bg-[#3d3530] rounded-lg border border-[#4d4540]">
                    <button
                      onClick={() => setQuantity(item.name, item.quantity - 1)}
                      className="p-1.5 text-[#f4b41a] hover:bg-[#4d4540] rounded-l-lg transition-colors active:scale-90"
                      aria-label="Decrease"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-bold text-sm w-5 text-center tabular-nums text-[#fbf3e7]">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => setQuantity(item.name, item.quantity + 1)}
                      className="p-1.5 text-[#f4b41a] hover:bg-[#4d4540] rounded-r-lg transition-colors active:scale-90"
                      aria-label="Increase"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="font-bold text-sm w-16 text-right text-[#e8402c] tabular-nums">
                    ₹{item.price * item.quantity}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Fixed bottom with total and checkout button */}
        {items.length > 0 && (
          <DrawerFooter className="px-5 pb-6 pt-2 border-t border-[#3d3530] gap-3">
            <div className="flex items-center justify-between w-full">
              <span className="text-[#a89b8c] text-sm font-medium">
                Total Amount
              </span>
              <span className="text-xl font-extrabold text-[#f4b41a] tabular-nums">
                ₹{total}
              </span>
            </div>
            <button
              onClick={handleCheckout}
              className="w-full bg-[#e8402c] text-white rounded-2xl py-3.5 font-bold text-[0.95rem] hover:bg-[#d63825] active:scale-[0.97] transition-all shadow-lg shadow-[#e8402c]/25"
            >
              Proceed to Checkout
            </button>
          </DrawerFooter>
        )}
      </DrawerContent>
    </Drawer>
  );
}