"use client";

import { useState, useEffect } from "react";
import { useOrderStore } from "@/lib/store";
import {
  ArrowLeft,
  UtensilsCrossed,
  Truck,
  MapPin,
  Hash,
  Phone,
  Lock,
  Check,
  User,
  Package,
  MessageSquare,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { motion, AnimatePresence } from "framer-motion";

export function CheckoutView() {
  const items = useOrderStore((s) => s.items);
  const setCurrentView = useOrderStore((s) => s.setCurrentView);
  const orderType = useOrderStore((s) => s.orderType);
  const setOrderType = useOrderStore((s) => s.setOrderType);
  const customerName = useOrderStore((s) => s.customerName);
  const setCustomerName = useOrderStore((s) => s.setCustomerName);
  const tableNumber = useOrderStore((s) => s.tableNumber);
  const setTableNumber = useOrderStore((s) => s.setTableNumber);
  const deliveryAddress = useOrderStore((s) => s.deliveryAddress);
  const setDeliveryAddress = useOrderStore((s) => s.setDeliveryAddress);
  const deliveryPincode = useOrderStore((s) => s.deliveryPincode);
  const setDeliveryPincode = useOrderStore((s) => s.setDeliveryPincode);
  const contactNumber = useOrderStore((s) => s.contactNumber);
  const setContactNumber = useOrderStore((s) => s.setContactNumber);
  const specialInstructions = useOrderStore((s) => s.specialInstructions);
  const setSpecialInstructions = useOrderStore((s) => s.setSpecialInstructions);
  const setOrderId = useOrderStore((s) => s.setOrderId);
  const setWebhookError = useOrderStore((s) => s.setWebhookError);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderTypeSettings, setOrderTypeSettings] = useState({
    dine_in_enabled: "true",
    delivery_enabled: "true",
    takeaway_enabled: "false",
  });

  // Fetch settings for order type toggles
  useEffect(() => {
    async function fetchSettings() {
      try {
        const res = await fetch("/api/settings");
        if (res.ok) {
          const data = await res.json();
          setOrderTypeSettings({
            dine_in_enabled: data.dine_in_enabled ?? "true",
            delivery_enabled: data.delivery_enabled ?? "true",
            takeaway_enabled: data.takeaway_enabled ?? "false",
          });
        }
      } catch {
        // Settings not available, use defaults
      }
    }
    fetchSettings();
  }, []);

  // Auto-select the first available order type if none selected or current is disabled
  useEffect(() => {
    if (!orderType || orderType === "dine_in" && orderTypeSettings.dine_in_enabled !== "true") {
      if (orderTypeSettings.delivery_enabled === "true") setOrderType("delivery");
      else if (orderTypeSettings.takeaway_enabled === "true") setOrderType("takeaway");
      else if (orderTypeSettings.dine_in_enabled === "true") setOrderType("dine_in");
    } else if (orderType === "delivery" && orderTypeSettings.delivery_enabled !== "true") {
      if (orderTypeSettings.dine_in_enabled === "true") setOrderType("dine_in");
      else if (orderTypeSettings.takeaway_enabled === "true") setOrderType("takeaway");
    } else if (orderType === "takeaway" && orderTypeSettings.takeaway_enabled !== "true") {
      if (orderTypeSettings.dine_in_enabled === "true") setOrderType("dine_in");
      else if (orderTypeSettings.delivery_enabled === "true") setOrderType("delivery");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderTypeSettings]);

  // Determine which types are visible
  const visibleTypes = [
    orderTypeSettings.dine_in_enabled === "true" ? "dine_in" as const : null,
    orderTypeSettings.delivery_enabled === "true" ? "delivery" as const : null,
    orderTypeSettings.takeaway_enabled === "true" ? "takeaway" as const : null,
  ].filter(Boolean);

  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  const isFormValid =
    customerName.trim().length > 0 &&
    (orderType === "dine_in"
      ? tableNumber.trim().length > 0
      : orderType === "delivery"
        ? deliveryAddress.trim().length > 0 &&
          deliveryPincode.trim().length > 0 &&
          contactNumber.trim().length > 0
        : orderType === "takeaway"
          ? contactNumber.trim().length > 0
          : false);

  const handleConfirm = async () => {
    if (!isFormValid || !orderType || isSubmitting) return;

    setIsSubmitting(true);

    try {
      // Get the next sequential order ID from the server
      const idRes = await fetch("/api/order/next-id", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: orderType }),
      });
      const idData = await idRes.json();
      if (!idRes.ok || !idData.orderId) throw new Error("Failed to get order ID");
      const orderId = idData.orderId as string;

      const payload = {
        order_id: orderId,
        order_type: orderType,
        timestamp: new Date().toISOString(),
        customer: {
          name: customerName.trim(),
          contact_number:
            orderType === "delivery" || orderType === "takeaway"
              ? contactNumber.trim()
              : null,
          address: orderType === "delivery" ? deliveryAddress.trim() : null,
          pincode: orderType === "delivery" ? deliveryPincode.trim() : null,
          table_number: orderType === "dine_in" ? tableNumber.trim() : null,
        },
        special_instructions: specialInstructions.trim() || null,
        items: items.map((i) => ({
          name: i.name,
          price: i.price,
          quantity: i.quantity,
          subtotal: i.price * i.quantity,
        })),
        total_amount: total,
        item_count: itemCount,
      };

      // Fire webhook in background — non-blocking
      fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).catch((err) => {
        console.error("Webhook sync failed:", err);
        setWebhookError(true);
      });

      // Show confirmation
      setOrderId(orderId);
      setCurrentView("confirmation");
    } catch (err) {
      console.error("Order failed:", err);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#1f1a17] flex flex-col">
      {/* ── Sticky Header ────────────────────────────── */}
      <header className="bg-[#1f1a17] text-[#fbf3e7] px-4 py-4 flex items-center gap-3 sticky top-0 z-30 border-b border-[#3d3530]">
        <button
          onClick={() => setCurrentView("menu")}
          className="p-1.5 hover:bg-[#3d3530] rounded-xl transition-colors"
          aria-label="Go back to menu"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1
          className="text-[1.05rem] font-bold"
          style={{ fontFamily: "var(--font-fraunces), serif" }}
        >
          Checkout
        </h1>
      </header>

      {/* ── Scrollable Content ───────────────────────── */}
      <div className="flex-1 px-4 py-6 pb-52">
        {/* Order Summary */}
        <div className="bg-[#2a2420] rounded-2xl p-5 border border-[#3d3530] mb-6">
          <h2
            className="font-bold text-[0.95rem] mb-3.5 text-[#fbf3e7] flex items-center gap-2.5"
            style={{ fontFamily: "var(--font-fraunces), serif" }}
          >
            <span className="w-2 h-2 rounded-full bg-[#f4b41a]" />
            Order Summary &middot;{" "}
            {itemCount} {itemCount === 1 ? "item" : "items"}
          </h2>
          <div className="flex flex-col gap-2.5">
            {items.map((item) => (
              <div
                key={item.name}
                className="flex justify-between text-[0.85rem]"
              >
                <span className="text-[#a89b8c]">
                  {item.name} &times; {item.quantity}
                </span>
                <span className="font-semibold text-[#fbf3e7] tabular-nums">
                  ₹{item.price * item.quantity}
                </span>
              </div>
            ))}
          </div>
          <div className="border-t border-dashed border-[#3d3530] mt-3.5 pt-3.5 flex justify-between items-baseline">
            <span className="font-bold text-base">Total</span>
            <span className="font-extrabold text-[1.3rem] text-[#f4b41a] tabular-nums">
              ₹{total}
            </span>
          </div>
        </div>

        {/* ── Order Type Selection ────────────────────── */}
        {visibleTypes.length > 1 && (
          <>
            <h2
              className="font-bold text-[0.95rem] mb-3 text-[#fbf3e7] flex items-center gap-2.5"
              style={{ fontFamily: "var(--font-fraunces), serif" }}
            >
              <span className="w-2 h-2 rounded-full bg-[#f4b41a]" />
              Choose Order Type
            </h2>

            <div
              className={`grid gap-3 mb-6 ${
                visibleTypes.length === 1
                  ? "grid-cols-1"
                  : visibleTypes.length === 2
                    ? "grid-cols-2"
                    : "grid-cols-3"
              }`}
            >
              {/* Dine-in card */}
              {visibleTypes.includes("dine_in") && (
                <button
                  type="button"
                  onClick={() => setOrderType("dine_in")}
                  className={`relative p-4 rounded-2xl border-2 transition-all duration-200 flex flex-col items-center gap-2 active:scale-[0.97] ${
                    orderType === "dine_in"
                      ? "border-[#f4b41a] bg-[#f4b41a]/10 shadow-md shadow-[#f4b41a]/15"
                      : "border-[#3d3530] bg-[#2a2420] hover:border-[#4d4540]"
                  }`}
                >
                  {orderType === "dine_in" && (
                    <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#f4b41a] flex items-center justify-center">
                      <Check className="w-3 h-3 text-[#1f1a17]" strokeWidth={3} />
                    </span>
                  )}
                  <UtensilsCrossed
                    className={`w-6 h-6 ${orderType === "dine_in" ? "text-[#f4b41a]" : "text-[#a89b8c]"}`}
                  />
                  <span
                    className={`font-bold text-[0.8rem] ${orderType === "dine_in" ? "text-[#f4b41a]" : "text-[#fbf3e7]"}`}
                  >
                    Dine-in
                  </span>
                  <span className="text-[0.65rem] text-[#a89b8c]">~20-30 min</span>
                </button>
              )}

              {/* Delivery card */}
              {visibleTypes.includes("delivery") && (
                <button
                  type="button"
                  onClick={() => setOrderType("delivery")}
                  className={`relative p-4 rounded-2xl border-2 transition-all duration-200 flex flex-col items-center gap-2 active:scale-[0.97] ${
                    orderType === "delivery"
                      ? "border-[#4c7a4e] bg-[#4c7a4e]/10 shadow-md shadow-[#4c7a4e]/15"
                      : "border-[#3d3530] bg-[#2a2420] hover:border-[#4d4540]"
                  }`}
                >
                  {orderType === "delivery" && (
                    <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#4c7a4e] flex items-center justify-center">
                      <Check className="w-3 h-3 text-white" strokeWidth={3} />
                    </span>
                  )}
                  <Truck
                    className={`w-6 h-6 ${orderType === "delivery" ? "text-[#4c7a4e]" : "text-[#a89b8c]"}`}
                  />
                  <span
                    className={`font-bold text-[0.8rem] ${orderType === "delivery" ? "text-[#4c7a4e]" : "text-[#fbf3e7]"}`}
                  >
                    Delivery
                  </span>
                  <span className="text-[0.65rem] text-[#a89b8c]">~40-50 min</span>
                </button>
              )}

              {/* Takeaway card */}
              {visibleTypes.includes("takeaway") && (
                <button
                  type="button"
                  onClick={() => setOrderType("takeaway")}
                  className={`relative p-4 rounded-2xl border-2 transition-all duration-200 flex flex-col items-center gap-2 active:scale-[0.97] ${
                    orderType === "takeaway"
                      ? "border-[#c47a3a] bg-[#c47a3a]/10 shadow-md shadow-[#c47a3a]/15"
                      : "border-[#3d3530] bg-[#2a2420] hover:border-[#4d4540]"
                  }`}
                >
                  {orderType === "takeaway" && (
                    <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[#c47a3a] flex items-center justify-center">
                      <Check className="w-3 h-3 text-white" strokeWidth={3} />
                    </span>
                  )}
                  <Package
                    className={`w-6 h-6 ${orderType === "takeaway" ? "text-[#c47a3a]" : "text-[#a89b8c]"}`}
                  />
                  <span
                    className={`font-bold text-[0.8rem] ${orderType === "takeaway" ? "text-[#c47a3a]" : "text-[#fbf3e7]"}`}
                  >
                    Takeaway
                  </span>
                  <span className="text-[0.65rem] text-[#a89b8c]">~15-25 min</span>
                </button>
              )}
            </div>
          </>
        )}

        {/* ── Customer Name (always shown) ────────────── */}
        <div className="bg-[#2a2420] rounded-2xl p-5 border border-[#3d3530] mb-6">
          <div className="flex items-center gap-2.5 mb-2.5">
            <User className="w-4 h-4 text-[#f4b41a]" />
            <Label
              htmlFor="customerName"
              className="font-semibold text-sm text-[#fbf3e7]"
            >
              Your Name
            </Label>
          </div>
          <Input
            id="customerName"
            placeholder="Enter your name"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="h-11 bg-[#1f1a17] border-[#3d3530] focus-visible:border-[#f4b41a] focus-visible:ring-[#f4b41a]/20 rounded-xl text-sm text-[#fbf3e7] placeholder:text-[#a89b8c]/60"
            autoComplete="name"
          />
        </div>

        {/* ── Conditional Form Fields ─────────────────── */}
        <AnimatePresence mode="wait">
          {orderType === "dine_in" && (
            <motion.div
              key="dinein-form"
              initial={{ opacity: 0, y: 16, height: 0 }}
              animate={{ opacity: 1, y: 0, height: "auto" }}
              exit={{ opacity: 0, y: -16, height: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden"
            >
              <div className="bg-[#2a2420] rounded-2xl p-5 border border-[#3d3530] mb-6">
                <div className="flex items-center gap-2.5 mb-3">
                  <Hash className="w-4 h-4 text-[#f4b41a]" />
                  <Label
                    htmlFor="tableNumber"
                    className="font-semibold text-sm text-[#fbf3e7]"
                  >
                    Table Number
                  </Label>
                </div>
                <Input
                  id="tableNumber"
                  placeholder="e.g. T12"
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                  className="h-11 bg-[#1f1a17] border-[#3d3530] focus-visible:border-[#f4b41a] focus-visible:ring-[#f4b41a]/20 rounded-xl text-sm text-[#fbf3e7] placeholder:text-[#a89b8c]/60"
                  autoComplete="off"
                />
              </div>
            </motion.div>
          )}

          {orderType === "delivery" && (
            <motion.div
              key="delivery-form"
              initial={{ opacity: 0, y: 16, height: 0 }}
              animate={{ opacity: 1, y: 0, height: "auto" }}
              exit={{ opacity: 0, y: -16, height: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden"
            >
              <div className="bg-[#2a2420] rounded-2xl p-5 border border-[#3d3530] mb-6 space-y-5">
                <div>
                  <div className="flex items-center gap-2.5 mb-2.5">
                    <MapPin className="w-4 h-4 text-[#f4b41a]" />
                    <Label
                      htmlFor="address"
                      className="font-semibold text-sm text-[#fbf3e7]"
                    >
                      Delivery Address
                    </Label>
                  </div>
                  <Input
                    id="address"
                    placeholder="Enter your full address"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    className="h-11 bg-[#1f1a17] border-[#3d3530] focus-visible:border-[#f4b41a] focus-visible:ring-[#f4b41a]/20 rounded-xl text-sm text-[#fbf3e7] placeholder:text-[#a89b8c]/60"
                    autoComplete="street-address"
                  />
                </div>

                <div>
                  <div className="flex items-center gap-2.5 mb-2.5">
                    <Lock className="w-4 h-4 text-[#f4b41a]" />
                    <Label
                      htmlFor="pincode"
                      className="font-semibold text-sm text-[#fbf3e7]"
                    >
                      PIN Code
                    </Label>
                  </div>
                  <Input
                    id="pincode"
                    placeholder="e.g. 500001"
                    value={deliveryPincode}
                    onChange={(e) => setDeliveryPincode(e.target.value)}
                    className="h-11 bg-[#1f1a17] border-[#3d3530] focus-visible:border-[#f4b41a] focus-visible:ring-[#f4b41a]/20 rounded-xl text-sm text-[#fbf3e7] placeholder:text-[#a89b8c]/60"
                    autoComplete="postal-code"
                    inputMode="numeric"
                  />
                </div>

                <div>
                  <div className="flex items-center gap-2.5 mb-2.5">
                    <Phone className="w-4 h-4 text-[#f4b41a]" />
                    <Label
                      htmlFor="contact-delivery"
                      className="font-semibold text-sm text-[#fbf3e7]"
                    >
                      Contact Number
                    </Label>
                  </div>
                  <Input
                    id="contact-delivery"
                    placeholder="e.g. 9876543210"
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    className="h-11 bg-[#1f1a17] border-[#3d3530] focus-visible:border-[#f4b41a] focus-visible:ring-[#f4b41a]/20 rounded-xl text-sm text-[#fbf3e7] placeholder:text-[#a89b8c]/60"
                    autoComplete="tel"
                    inputMode="tel"
                  />
                </div>
              </div>
            </motion.div>
          )}

          {orderType === "takeaway" && (
            <motion.div
              key="takeaway-form"
              initial={{ opacity: 0, y: 16, height: 0 }}
              animate={{ opacity: 1, y: 0, height: "auto" }}
              exit={{ opacity: 0, y: -16, height: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden"
            >
              <div className="bg-[#2a2420] rounded-2xl p-5 border border-[#3d3530] mb-6">
                <div className="flex items-center gap-2.5 mb-3">
                  <Phone className="w-4 h-4 text-[#f4b41a]" />
                  <Label
                    htmlFor="contact-takeaway"
                    className="font-semibold text-sm text-[#fbf3e7]"
                  >
                    Contact Number
                  </Label>
                </div>
                <p className="text-xs text-[#a89b8c] mb-2.5">
                  We&apos;ll call your name when your order is ready for collection.
                </p>
                <Input
                  id="contact-takeaway"
                  placeholder="e.g. 9876543210"
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                  className="h-11 bg-[#1f1a17] border-[#3d3530] focus-visible:border-[#f4b41a] focus-visible:ring-[#f4b41a]/20 rounded-xl text-sm text-[#fbf3e7] placeholder:text-[#a89b8c]/60"
                  autoComplete="tel"
                  inputMode="tel"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Special Instructions ─────────────────────── */}
        <div className="bg-[#2a2420] rounded-2xl p-5 border border-[#3d3530] mb-6">
          <div className="flex items-center gap-2.5 mb-2.5">
            <MessageSquare className="w-4 h-4 text-[#f4b41a]" />
            <Label
              htmlFor="specialInstructions"
              className="font-semibold text-sm text-[#fbf3e7]"
            >
              Special Instructions
              <span className="text-[#a89b8c] font-normal ml-1.5 text-xs">(optional)</span>
            </Label>
          </div>
          <Textarea
            id="specialInstructions"
            placeholder="Any allergies, preferences, or special requests..."
            value={specialInstructions}
            onChange={(e) => setSpecialInstructions(e.target.value)}
            rows={3}
            className="bg-[#1f1a17] border-[#3d3530] focus-visible:border-[#f4b41a] focus-visible:ring-[#f4b41a]/20 rounded-xl text-sm text-[#fbf3e7] placeholder:text-[#a89b8c]/50 resize-none"
          />
        </div>
      </div>

      {/* ── Fixed Bottom Bar ─────────────────────────── */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-gradient-to-t from-[#1f1a17] via-[#1f1a17]/90 to-transparent p-4 pb-7">
        <div className="flex items-center justify-between mb-3 px-1">
          <span className="text-[#a89b8c] text-sm font-medium">
            Total Amount
          </span>
          <span className="text-xl font-extrabold text-[#f4b41a] tabular-nums">
            ₹{total}
          </span>
        </div>
        <button
          onClick={handleConfirm}
          disabled={!isFormValid || isSubmitting}
          className={`w-full rounded-2xl py-4 font-extrabold text-[1rem] tracking-wide transition-all duration-200 ${
            isFormValid && !isSubmitting
              ? "bg-[#e8402c] text-white hover:bg-[#d63825] active:scale-[0.97] shadow-xl shadow-[#e8402c]/30"
              : "bg-[#3d3530] text-[#6b6359] cursor-not-allowed"
          }`}
        >
          {isSubmitting ? "Placing Order..." : "Confirm Order"}
        </button>
      </div>
    </div>
  );
}