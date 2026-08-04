"use client";

import type { Order } from "@/types/order";
import {
  UtensilsCrossed,
  Truck,
  Phone,
  User,
  IndianRupee,
  AlertTriangle,
  Flame,
  Armchair,
  Check,
  Clock,
  Package,
  MessageSquare,
} from "lucide-react";

interface OrderCardProps {
  order: Order;
  showCompleteButton?: boolean;
  onComplete?: (orderId: string) => void;
  isCompletedView?: boolean;
  completedAt?: string | null;
  orderTime?: string | null;
}

export function OrderCard({
  order,
  showCompleteButton = false,
  onComplete,
  isCompletedView = false,
  completedAt,
  orderTime,
}: OrderCardProps) {
  const isDineIn = order.type === "dine_in";
  const isTakeAway = order.type === "take_away";

  const borderClass = isCompletedView
    ? "border-l-4 border-l-emerald-500/60 bg-charcoal-light/60 opacity-80"
    : isTakeAway
      ? "border-l-4 border-l-takeaway bg-charcoal-light"
      : isDineIn
        ? "border-l-4 border-l-gold bg-charcoal-light"
        : "border-l-4 border-l-chili bg-charcoal-light";

  const badgeClass = isTakeAway
    ? "bg-takeaway/15 text-takeaway border border-takeaway/30"
    : isDineIn
      ? "bg-gold/15 text-gold border border-gold/30"
      : "bg-chili/15 text-chili border border-chili/30";

  return (
    <div
      className={`
        relative rounded-xl border overflow-hidden transition-all duration-300
        ${order.isNew && !isCompletedView ? "animate-order-glow animate-fade-in-up" : ""}
        ${borderClass}
      `}
    >
      {/* New badge */}
      {order.isNew && !isCompletedView && (
        <div className="absolute top-3 right-3 z-10">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-chili text-chili-foreground animate-badge-pulse shadow-lg shadow-chili/30">
            <Flame className="w-3 h-3" />
            NEW
          </span>
        </div>
      )}

      <div className="p-5">
        {/* Order number + type row */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              {order.orderNumber ? (
                <span className={`text-2xl sm:text-3xl font-extrabold tracking-tight leading-none ${
                  isCompletedView ? "text-cream-muted line-through decoration-emerald-500/50" : "text-cream"
                }`}>
                  #{order.orderNumber}
                </span>
              ) : (
                <span className="text-lg font-semibold text-cream-muted italic">
                  No order #
                </span>
              )}
            </div>
            {isCompletedView && completedAt && (
              <p className="text-xs text-cream-muted mt-1">
                Completed {new Date(completedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false })}
              </p>
            )}
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider shrink-0 ${badgeClass}`}
          >
            {isTakeAway ? (
              <>
                <Package className="w-3.5 h-3.5" />
                Take Away
              </>
            ) : isDineIn ? (
              <>
                <UtensilsCrossed className="w-3.5 h-3.5" />
                Dine-in
              </>
            ) : (
              <>
                <Truck className="w-3.5 h-3.5" />
                Delivery
              </>
            )}
          </span>
        </div>

        {/* Customer info */}
        <div className="flex flex-col gap-1.5 mb-4">
          <div className="flex items-center gap-2 text-cream/90">
            <User className="w-3.5 h-3.5 text-cream-muted shrink-0" />
            <span className={`text-sm font-medium truncate ${isCompletedView ? "text-cream/60" : ""}`}>{order.customerName}</span>
          </div>
          {order.tableNumber && (
            <div className="flex items-center gap-2 text-gold/80">
              <Armchair className="w-3.5 h-3.5 shrink-0" />
              <span className="text-sm font-medium">Table {order.tableNumber}</span>
            </div>
          )}
          {orderTime && (
            <div className="flex items-center gap-2 text-cream-muted">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span className="text-sm font-medium">{orderTime}</span>
            </div>
          )}
          {order.phoneNumber && (
            <div className="flex items-center gap-2 text-cream-muted">
              <Phone className="w-3.5 h-3.5 shrink-0" />
              <span className="text-sm font-mono">{order.phoneNumber}</span>
            </div>
          )}
        </div>

        {/* Items */}
        {order.specialInstructions && (
          <div className="mb-4">
            <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-chili/8 border border-chili/15">
              <MessageSquare className="w-4 h-4 text-chili shrink-0 mt-0.5" />
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-chili/80 block mb-0.5">Special Instructions</span>
                <p className={`text-sm text-cream/90 leading-relaxed break-words ${isCompletedView ? "opacity-60" : ""}`}>
                  {order.specialInstructions}
                </p>
              </div>
            </div>
          </div>
        )}
        {order.items.length > 0 ? (
          <div className="mb-4">
            <div className="border-t border-cream/10 pt-3">
              <ul className="space-y-2">
                {order.items.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-center justify-between text-sm"
                  >
                    <span className={`flex items-center gap-1.5 ${isCompletedView ? "text-cream/50" : "text-cream/80"}`}>
                      <span className="w-1.5 h-1.5 rounded-full bg-cream/30 shrink-0" />
                      {item.name}
                    </span>
                    <span className="text-cream-muted whitespace-nowrap ml-3">
                      {item.quantity > 1 ? (
                        <>
                          <span className="text-cream/60">{item.quantity} &times;</span>{" "}
                          <IndianRupee className="w-3 h-3 inline-block -mt-0.5" />
                          {item.price}
                        </>
                      ) : (
                        <>
                          <IndianRupee className="w-3 h-3 inline-block -mt-0.5" />
                          {item.price}
                        </>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <div className="mb-4 border-t border-cream/10 pt-3">
            <div className="flex items-center gap-2 text-cream-muted text-sm">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Could not parse order items</span>
            </div>
          </div>
        )}

        {/* Total + Complete button */}
        <div className="flex items-center justify-between border-t border-cream/10 pt-3">
          <span className="text-xs font-medium uppercase tracking-wider text-cream-muted">
            Total
          </span>
          <div className="flex items-center gap-3">
            <span className={`text-xl sm:text-2xl font-extrabold text-gold flex items-center ${isCompletedView ? "opacity-60" : ""}`}>
              <IndianRupee className="w-4 h-4 sm:w-5 sm:h-5 mr-0.5" />
              {order.totalAmount.toLocaleString("en-IN")}
            </span>
            {showCompleteButton && onComplete && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onComplete(order.id);
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-xs font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer hover:scale-105 active:scale-95"
              >
                <Check className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Done</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}