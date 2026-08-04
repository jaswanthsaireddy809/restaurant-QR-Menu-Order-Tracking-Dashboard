"use client";

import { useState, useCallback, useMemo } from "react";
import { toast } from "sonner";
import { useOrderPolling } from "@/hooks/use-order-polling";
import { useBackgroundNotifier } from "@/hooks/use-background-notifier";
import { useOrderStore } from "@/hooks/use-order-store";
import { OrderCard } from "@/components/dashboard/order-card";
import { ConnectionBanner } from "@/components/dashboard/connection-banner";
import { CalendarAnalytics } from "@/components/dashboard/calendar-analytics";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Flame,
  UtensilsCrossed,
  Truck,
  Clock,
  LayoutGrid,
  Info,
  CheckCircle2,
  CalendarDays,
  Package,
} from "lucide-react";
import type { SheetName, OrderType } from "@/types/order";
import type { NewOrderEvent } from "@/hooks/use-background-notifier";

type TabKey = "Delivery" | "Dine_in" | "Take_away" | "Completed" | "Analytics";

interface TabDef {
  key: TabKey;
  label: string;
  icon: typeof Truck;
  color: string;
  activeColor: string;
  /** Which sheet to poll and which order type to show */
  sheet: SheetName;
  filterType?: OrderType;
}

const TABS: TabDef[] = [
  { key: "Delivery", label: "Delivery", icon: Truck, color: "text-chili/70", activeColor: "text-chili", sheet: "Delivery", filterType: "delivery" },
  { key: "Dine_in", label: "Dine-in", icon: UtensilsCrossed, color: "text-gold/70", activeColor: "text-gold", sheet: "Dine_in" },
  { key: "Take_away", label: "Take Away", icon: Package, color: "text-takeaway/70", activeColor: "text-takeaway", sheet: "Delivery", filterType: "take_away" },
  { key: "Completed", label: "Completed", icon: CheckCircle2, color: "text-emerald-500/70", activeColor: "text-emerald-400", sheet: "Delivery" },
  { key: "Analytics", label: "Analytics", icon: CalendarDays, color: "text-blue-400/70", activeColor: "text-blue-400", sheet: "Delivery" },
];

function getTodayStr(): string {
  return new Date().toISOString().split("T")[0];
}

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState<TabKey>("Delivery");
  const [completedFilter, setCompletedFilter] = useState<"all" | "delivery" | "dine_in" | "take_away">("all");

  // Determine which sheet to poll based on active tab
  const activeTabDef = TABS.find((t) => t.key === activeTab);
  const pollSheet: SheetName = activeTabDef?.sheet ?? "Delivery";
  const filterType: OrderType | undefined = activeTabDef?.filterType;

  const {
    orders,
    isLoading,
    error,
    lastPollTime,
  } = useOrderPolling({ sheet: pollSheet });

  const {
    store,
    upsertOrders,
    completeOrder,
    completedIds,
    getCompletedOrdersByDate,
    getOrdersByDate,
    getOrdersInRange,
    dateSummary,
    getOrderTime,
  } = useOrderStore();

  // Today's date string for filtering completed orders
  const todayStr = useMemo(() => getTodayStr(), []);

  // Tab count badges — count active orders by type from the store
  const tabCounts = useMemo(() => {
    let delivery = 0;
    let dineIn = 0;
    let takeAway = 0;
    for (const s of Object.values(store)) {
      if (s.completedAt) continue;
      if (s.order.type === "take_away") {
        takeAway++;
      } else if (s.order.type === "dine_in" || s.sheet === "Dine_in") {
        dineIn++;
      } else {
        delivery++;
      }
    }
    return { delivery, dineIn, takeAway };
  }, [store]);

  // Filter live orders: exclude completed + filter by type + deduplicate by id
  const liveOrders = useMemo(() => {
    const seen = new Set<string>();
    return orders
      .filter((o) => {
        if (completedIds.has(o.id)) return false;
        if (filterType && o.type !== filterType) return false;
        if (seen.has(o.id)) return false;
        seen.add(o.id);
        return true;
      })
      .sort((a, b) => b.rowIndex - a.rowIndex);
  }, [orders, completedIds, filterType]);

  // Completed orders for TODAY only
  const completedOrders = useMemo(() => {
    const sheetMap: Record<string, SheetName | undefined> = {
      all: undefined,
      delivery: "Delivery",
      dine_in: "Dine_in",
      take_away: "Delivery",
    };
    const sheet = sheetMap[completedFilter];
    const result = getCompletedOrdersByDate(todayStr, sheet);
    // If filter is take_away, further filter by type since sheet is "Delivery"
    if (completedFilter === "take_away") {
      return result.filter((s) => s.order.type === "take_away");
    }
    // If filter is delivery, exclude take_away orders from Delivery sheet
    if (completedFilter === "delivery") {
      return result.filter((s) => s.order.type !== "take_away");
    }
    return result;
  }, [completedFilter, todayStr, getCompletedOrdersByDate]);

  // Completed sub-filter counts for today
  const completedFilterCounts = useMemo(() => {
    const all = getCompletedOrdersByDate(todayStr);
    return {
      all: all.length,
      delivery: all.filter((s) => s.sheet === "Delivery" && s.order.type !== "take_away").length,
      dine_in: all.filter((s) => s.sheet === "Dine_in").length,
      take_away: all.filter((s) => s.order.type === "take_away").length,
    };
  }, [todayStr, getCompletedOrdersByDate]);

  const handleComplete = useCallback(
    (orderId: string) => {
      completeOrder(orderId);
      toast.success("Order completed!", { duration: 2000 });
    },
    [completeOrder]
  );

  const handleNewOrder = useCallback(
    (event: NewOrderEvent) => {
      const { order, sheet } = event;
      let sheetLabel: string;
      let toastColor: string;
      let Icon: typeof Truck;

      if (order.type === "take_away") {
        sheetLabel = "Take Away";
        toastColor = "#AB47BC";
        Icon = Package;
      } else if (sheet === "Dine_in" || order.type === "dine_in") {
        sheetLabel = "Dine-in";
        toastColor = "#F9A825";
        Icon = UtensilsCrossed;
      } else {
        sheetLabel = "Delivery";
        toastColor = "#E53935";
        Icon = Truck;
      }

      const orderLabel = order.orderNumber ? `#${order.orderNumber}` : "New order";
      const description = order.tableNumber
        ? `${order.customerName} — Table ${order.tableNumber}`
        : order.customerName;

      toast(`${sheetLabel} — ${orderLabel}`, {
        description: `${description} | ₹${order.totalAmount.toLocaleString("en-IN")}`,
        icon: (
          <div className="flex items-center justify-center w-8 h-8 rounded-lg shrink-0" style={{ backgroundColor: `${toastColor}20` }}>
            <Icon className="w-4 h-4" style={{ color: toastColor }} />
          </div>
        ),
        action: {
          label: "View",
          onClick: () => {
            if (order.type === "take_away") setActiveTab("Take_away");
            else if (sheet === "Dine_in" || order.type === "dine_in") setActiveTab("Dine_in");
            else setActiveTab("Delivery");
          },
        },
        duration: 6000,
      });
    },
    []
  );

  useBackgroundNotifier({ onNewOrder: handleNewOrder, upsertOrders });

  // Render the active tab content
  const renderContent = () => {
    // ===== ANALYTICS TAB =====
    if (activeTab === "Analytics") {
      return (
        <CalendarAnalytics
          dateSummary={dateSummary}
          getOrdersByDate={getOrdersByDate}
          getOrdersInRange={getOrdersInRange}
        />
      );
    }

    // ===== COMPLETED TAB =====
    if (activeTab === "Completed") {
      const COMPLETED_FILTERS: { key: typeof completedFilter; label: string; icon: typeof Truck; iconColor?: string }[] = [
        { key: "all", label: "All", icon: LayoutGrid },
        { key: "delivery", label: "Delivery", icon: Truck, iconColor: "text-chili" },
        { key: "dine_in", label: "Dine-in", icon: UtensilsCrossed, iconColor: "text-gold" },
        { key: "take_away", label: "Take Away", icon: Package, iconColor: "text-takeaway" },
      ];

      return (
        <>
          {/* Sub-filter for completed */}
          <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-1">
            {COMPLETED_FILTERS.map((f) => {
              const Icon = f.icon;
              return (
                <button
                  key={f.key}
                  onClick={() => setCompletedFilter(f.key)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 shrink-0 cursor-pointer border ${
                    completedFilter === f.key
                      ? "bg-cream/10 text-cream border-cream/15"
                      : "text-cream-muted hover:text-cream/80 border-transparent"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${f.iconColor || ""}`} />
                  <span>{f.label}</span>
                  <span className="text-xs text-cream-muted">
                    ({completedFilterCounts[f.key]})
                  </span>
                </button>
              );
            })}
          </div>

          {completedOrders.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {completedOrders.map((stored) => (
                <OrderCard
                  key={stored.order.id}
                  order={stored.order}
                  isCompletedView
                  completedAt={stored.completedAt}
                  orderTime={new Date(stored.firstSeenAt).toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: false,
                  })}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-14 h-14 rounded-2xl bg-charcoal-lighter flex items-center justify-center mb-5">
                <CheckCircle2 className="w-7 h-7 text-cream-muted" />
              </div>
              <h3 className="text-lg font-semibold text-cream mb-1.5">No completed orders today</h3>
              <p className="text-sm text-cream-muted max-w-sm">
                Mark orders as done using the &quot;Done&quot; button on active orders.
              </p>
            </div>
          )}
        </>
      );
    }

    // ===== DELIVERY / DINE-IN / TAKE AWAY TABS =====
    const typeLabel = filterType === "take_away" ? "take away" : filterType === "delivery" ? "delivery" : "dine-in";
    const TypeIcon = filterType === "take_away" ? Package : filterType === "delivery" ? Truck : UtensilsCrossed;
    const typeColor = filterType === "take_away" ? "text-takeaway" : filterType === "delivery" ? "text-chili" : "text-gold";
    const borderColor = filterType === "take_away" ? "border-takeaway/10" : filterType === "delivery" ? "border-chili/10" : "border-gold/10";
    const typeValueColor = filterType === "take_away" ? "text-takeaway" : filterType === "delivery" ? "text-chili" : "text-gold";

    return (
      <>
        {/* Stats bar — 2 cards */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-6 sm:mb-8">
          <div className="rounded-xl bg-charcoal-light border border-cream/5 p-4 sm:p-5">
            <div className="flex items-center gap-2 mb-2">
              <LayoutGrid className="w-4 h-4 text-cream-muted" />
              <span className="text-xs font-medium uppercase tracking-wider text-cream-muted">Pending</span>
            </div>
            <span className="text-2xl sm:text-3xl font-extrabold text-cream">{liveOrders.length}</span>
          </div>
          <div className={`rounded-xl bg-charcoal-light border ${borderColor} p-4 sm:p-5`}>
            <div className="flex items-center gap-2 mb-2">
              <TypeIcon className={`w-4 h-4 ${typeColor}`} />
              <span className={`text-xs font-medium uppercase tracking-wider ${typeColor}/80`}>
                {typeLabel.charAt(0).toUpperCase() + typeLabel.slice(1)}
              </span>
            </div>
            <span className={`text-2xl sm:text-3xl font-extrabold ${typeValueColor}`}>
              {liveOrders.length}
            </span>
          </div>
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-xl border-l-4 border-l-charcoal-lighter bg-charcoal-light p-5">
                <div className="flex items-start justify-between mb-4">
                  <Skeleton className="h-8 w-24 bg-charcoal-lighter" />
                  <Skeleton className="h-6 w-20 rounded-full bg-charcoal-lighter" />
                </div>
                <Skeleton className="h-4 w-32 mb-2 bg-charcoal-lighter" />
                <Skeleton className="h-4 w-28 mb-4 bg-charcoal-lighter" />
                <div className="border-t border-cream/5 pt-3 space-y-2">
                  <Skeleton className="h-4 w-full bg-charcoal-lighter" />
                  <Skeleton className="h-4 w-4/5 bg-charcoal-lighter" />
                </div>
                <div className="border-t border-cream/5 pt-3 mt-4 flex justify-end">
                  <Skeleton className="h-7 w-24 bg-charcoal-lighter" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Orders grid */}
        {!isLoading && (
          <>
            {liveOrders.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                {liveOrders.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    showCompleteButton
                    onComplete={handleComplete}
                    orderTime={getOrderTime(order.id)}
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <div className="w-14 h-14 rounded-2xl bg-charcoal-lighter flex items-center justify-center mb-5">
                  <TypeIcon className="w-7 h-7 text-cream-muted" />
                </div>
                <h3 className="text-lg font-semibold text-cream mb-1.5">
                  No pending {typeLabel} orders
                </h3>
                <p className="text-sm text-cream-muted max-w-sm">
                  All orders are up to date!
                </p>
              </div>
            )}
          </>
        )}
      </>
    );
  };

  // Tab count mapping — active tab uses liveOrders for accuracy, others use store
  function getTabCount(tab: TabDef): number | null {
    const isActive = activeTab === tab.key;
    switch (tab.key) {
      case "Delivery":
        return isActive ? liveOrders.length : tabCounts.delivery;
      case "Dine_in":
        return isActive ? liveOrders.length : tabCounts.dineIn;
      case "Take_away":
        return isActive ? liveOrders.length : tabCounts.takeAway;
      case "Completed":
        return completedFilterCounts.all;
      default: return null;
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-charcoal">
      <ConnectionBanner message={error} />

      {/* Header */}
      <header className="sticky top-0 z-30 bg-charcoal/90 backdrop-blur-md border-b border-cream/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 sm:h-20">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-chili/20 border border-chili/30">
                <Flame className="w-5 h-5 sm:w-6 sm:h-6 text-chili" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-bold text-cream leading-tight tracking-tight">
                  Dine Devine
                </h1>
                <p className="text-xs text-cream-muted hidden sm:block">Live Orders Dashboard</p>
              </div>
            </div>
            <div className="flex items-center gap-3 sm:gap-4">
              {lastPollTime && activeTab !== "Analytics" && activeTab !== "Completed" && (
                <div className="hidden md:flex items-center gap-1.5 text-xs text-cream-muted">
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    Updated{" "}
                    {lastPollTime.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })}
                  </span>
                </div>
              )}
              {activeTab !== "Analytics" && activeTab !== "Completed" && (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse-dot" />
                  <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Live</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Tab switch */}
        <div className="flex items-center justify-center mb-6 sm:mb-8 overflow-x-auto pb-1">
          <div className="inline-flex items-center bg-charcoal-light rounded-xl p-1 border border-cream/5">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.key;
              const count = getTabCount(tab);

              const activeBadge =
                tab.key === "Delivery" ? "bg-chili text-chili-foreground" :
                tab.key === "Dine_in" ? "bg-gold text-gold-foreground" :
                tab.key === "Take_away" ? "bg-takeaway text-takeaway-foreground" :
                "bg-emerald-500 text-white";
              const zeroBadge =
                tab.key === "Delivery" ? "bg-chili/20 text-chili" :
                tab.key === "Dine_in" ? "bg-gold/20 text-gold" :
                tab.key === "Take_away" ? "bg-takeaway/20 text-takeaway" :
                "bg-emerald-500/20 text-emerald-400";

              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`
                    relative flex items-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2.5 sm:py-3 rounded-lg text-xs sm:text-sm font-bold
                    transition-all duration-200 cursor-pointer
                    ${isActive
                      ? "bg-charcoal-lighter text-cream shadow-lg border border-cream/10"
                      : "text-cream-muted hover:text-cream/70 border border-transparent"
                    }
                  `}
                >
                  <Icon className={`w-4 h-4 ${isActive ? tab.activeColor : tab.color}`} />
                  <span className="whitespace-nowrap">{tab.label}</span>
                  {count !== null && (
                    <span
                      suppressHydrationWarning
                      className={`inline-flex items-center justify-center h-5 px-1.5 rounded-full text-[10px] sm:text-xs font-extrabold leading-none transition-all duration-200 ${count > 0 ? `${activeBadge} min-w-[20px]` : zeroBadge}`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {renderContent()}
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-cream/5 bg-charcoal/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-cream-muted">
            <div className="flex items-center gap-2">
              <Flame className="w-3.5 h-3.5 text-chili" />
              <span>Dine Devine — Live Orders Dashboard</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Info className="w-3 h-3" />
              <span>Read-only display. Reads from published Google Sheets (Delivery & Dine_in tabs).</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}