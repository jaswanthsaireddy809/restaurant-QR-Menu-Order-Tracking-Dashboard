"use client";

import { useState, useMemo, useCallback } from "react";
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  addMonths,
  subMonths,
  isSameMonth,
  isToday,
  parseISO,
  subDays,
} from "date-fns";
import {
  ChevronLeft,
  ChevronRight,
  Truck,
  UtensilsCrossed,
  IndianRupee,
  LayoutGrid,
  Package,
  CalendarDays,
  Clock,
  Flame,
} from "lucide-react";
import type { StoredOrder } from "@/hooks/use-order-store";

type TypeFilter = "all" | "delivery" | "dine_in" | "take_away";

interface DateSummaryEntry {
  total: number;
  delivery: number;
  dineIn: number;
  takeAway: number;
}

interface OrdersByDate {
  delivery: StoredOrder[];
  dineIn: StoredOrder[];
  takeAway: StoredOrder[];
}

interface CalendarAnalyticsProps {
  dateSummary: Record<string, DateSummaryEntry>;
  getOrdersByDate: (date: string) => OrdersByDate;
  getOrdersInRange: (from: string, to: string) => StoredOrder[];
}

type QuickRange = "today" | "week" | "7days" | "month";

export function CalendarAnalytics({ dateSummary, getOrdersByDate, getOrdersInRange }: CalendarAnalyticsProps) {
  const todayStr = format(new Date(), "yyyy-MM-dd");
  const today = new Date();

  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");

  // View mode: "today" | "day" | "range"
  const [viewMode, setViewMode] = useState<"today" | "day" | "range">("today");
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [rangeStart, setRangeStart] = useState<string | null>(null);
  const [rangeEnd, setRangeEnd] = useState<string | null>(null);

  // Range selection in progress
  const [isPickingRange, setIsPickingRange] = useState(false);

  const monthPrefix = format(currentMonth, "yyyy-MM");

  // Filtered date summary based on type filter
  const filteredSummary = useMemo(() => {
    if (typeFilter === "all") return dateSummary;
    const result: Record<string, DateSummaryEntry> = {};
    for (const [date, v] of Object.entries(dateSummary)) {
      if (typeFilter === "delivery" && v.delivery > 0) {
        result[date] = { total: v.delivery, delivery: v.delivery, dineIn: 0, takeAway: 0 };
      } else if (typeFilter === "dine_in" && v.dineIn > 0) {
        result[date] = { total: v.dineIn, delivery: 0, dineIn: v.dineIn, takeAway: 0 };
      } else if (typeFilter === "take_away" && v.takeAway > 0) {
        result[date] = { total: v.takeAway, delivery: 0, dineIn: 0, takeAway: v.takeAway };
      }
    }
    return result;
  }, [dateSummary, typeFilter]);

  // Calendar helpers
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const days = useMemo(() => {
    const d: Date[] = [];
    let day = calStart;
    while (day <= calEnd) {
      d.push(day);
      day = addDays(day, 1);
    }
    return d;
  }, [calStart, calEnd]);

  const dayStr = (d: Date) => format(d, "yyyy-MM-dd");

  // Resolve effective from/to dates based on view mode
  const { fromStr, toStr } = useMemo(() => {
    if (viewMode === "today") return { fromStr: todayStr, toStr: todayStr };
    if (viewMode === "day" && selectedDate) return { fromStr: selectedDate, toStr: selectedDate };
    if (viewMode === "range" && rangeStart && rangeEnd) {
      return {
        fromStr: rangeStart > rangeEnd ? rangeEnd : rangeStart,
        toStr: rangeEnd > rangeStart ? rangeEnd : rangeStart,
      };
    }
    return { fromStr: todayStr, toStr: todayStr };
  }, [viewMode, todayStr, selectedDate, rangeStart, rangeEnd]);

  // Orders in the active range
  const rangeOrders = useMemo(() => getOrdersInRange(fromStr, toStr), [fromStr, toStr, getOrdersInRange]);

  // Filter range orders by type
  const filteredRangeOrders = useMemo(() => {
    if (typeFilter === "all") return rangeOrders;
    if (typeFilter === "delivery") return rangeOrders.filter((s) => s.sheet === "Delivery" && s.order.type !== "take_away");
    if (typeFilter === "dine_in") return rangeOrders.filter((s) => s.sheet === "Dine_in");
    return rangeOrders.filter((s) => s.order.type === "take_away");
  }, [rangeOrders, typeFilter]);

  // Computed summary stats
  const summary = useMemo(() => {
    let total = 0;
    let delivery = 0;
    let dineIn = 0;
    let takeAway = 0;
    let revenue = 0;
    for (const s of filteredRangeOrders) {
      total++;
      revenue += s.order.totalAmount;
      if (s.order.type === "take_away") takeAway++;
      else if (s.sheet === "Delivery" && s.order.type !== "take_away") delivery++;
      else dineIn++;
    }
    return { total, delivery, dineIn, takeAway, revenue };
  }, [filteredRangeOrders]);

  // ===== PEAK HOURS =====
  const peakHours = useMemo(() => {
    const hourCounts: Record<string, number> = {};
    for (const s of filteredRangeOrders) {
      const hour = new Date(s.firstSeenAt).getHours();
      const label = `${hour.toString().padStart(2, "0")}:00`;
      hourCounts[label] = (hourCounts[label] || 0) + 1;
    }
    return Object.entries(hourCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [filteredRangeOrders]);

  // ===== TOP ITEMS =====
  const topItems = useMemo(() => {
    const itemMap: Record<string, { name: string; qty: number; revenue: number }> = {};
    for (const s of filteredRangeOrders) {
      for (const item of s.order.items) {
        if (!itemMap[item.name]) {
          itemMap[item.name] = { name: item.name, qty: 0, revenue: 0 };
        }
        itemMap[item.name].qty += item.quantity;
        itemMap[item.name].revenue += item.price * item.quantity;
      }
    }
    return Object.values(itemMap)
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);
  }, [filteredRangeOrders]);

  // Calendar day click handler
  const handleDayClick = useCallback((ds: string) => {
    if (isPickingRange) {
      if (!rangeStart || (rangeStart && rangeEnd)) {
        setRangeStart(ds);
        setRangeEnd(null);
      } else {
        const s = rangeStart > ds ? ds : rangeStart;
        const e = rangeStart > ds ? rangeStart : ds;
        setRangeStart(s);
        setRangeEnd(e);
        setIsPickingRange(false);
        setViewMode("range");
        setSelectedDate(null);
      }
    } else {
      if (selectedDate === ds) {
        setSelectedDate(null);
        setViewMode("today");
      } else {
        setSelectedDate(ds);
        setViewMode("day");
      }
    }
  }, [isPickingRange, rangeStart, rangeEnd, selectedDate]);

  // Check if a date is in the applied range
  const isInRange = useCallback((ds: string) => {
    if (viewMode === "range" && rangeStart && rangeEnd) {
      const s = rangeStart > rangeEnd ? rangeEnd : rangeStart;
      const e = rangeStart > rangeEnd ? rangeStart : rangeEnd;
      return ds >= s && ds <= e;
    }
    return false;
  }, [viewMode, rangeStart, rangeEnd]);

  // Check if date is in the current picking range (before apply)
  const isPickRange = useCallback((ds: string) => {
    if (!isPickingRange || !rangeStart || rangeEnd) return false;
    const s = rangeStart > ds ? ds : rangeStart;
    const e = rangeStart > ds ? rangeStart : ds;
    return ds >= s && ds <= e;
  }, [isPickingRange, rangeStart, rangeEnd]);

  // Quick range presets
  const applyQuickRange = useCallback((preset: QuickRange) => {
    setIsPickingRange(false);
    if (preset === "today") {
      setViewMode("today");
      setSelectedDate(null);
      setRangeStart(null);
      setRangeEnd(null);
    } else if (preset === "week") {
      const ws = startOfWeek(today, { weekStartsOn: 1 });
      const we = endOfWeek(today, { weekStartsOn: 1 });
      const s = format(ws, "yyyy-MM-dd");
      const e = format(we, "yyyy-MM-dd");
      setRangeStart(s);
      setRangeEnd(e);
      setSelectedDate(null);
      setViewMode("range");
    } else if (preset === "7days") {
      const s = format(subDays(today, 6), "yyyy-MM-dd");
      const e = todayStr;
      setRangeStart(s);
      setRangeEnd(e);
      setSelectedDate(null);
      setViewMode("range");
    } else if (preset === "month") {
      const s = format(startOfMonth(today), "yyyy-MM-dd");
      const e = format(endOfMonth(today), "yyyy-MM-dd");
      setRangeStart(s);
      setRangeEnd(e);
      setSelectedDate(null);
      setViewMode("range");
    }
  }, [today, todayStr]);

  // Reset to today
  const setToday = useCallback(() => {
    setViewMode("today");
    setSelectedDate(null);
    setRangeStart(null);
    setRangeEnd(null);
    setIsPickingRange(false);
  }, []);

  // Start range picking
  const startRangePick = useCallback(() => {
    setIsPickingRange(true);
    setRangeStart(null);
    setRangeEnd(null);
    setSelectedDate(null);
    setViewMode("today");
  }, []);

  // Cancel range picking
  const cancelRange = useCallback(() => {
    setIsPickingRange(false);
    setRangeStart(null);
    setRangeEnd(null);
  }, []);

  // Selected day data for day detail view
  const selectedDayData = selectedDate && viewMode === "day" ? getOrdersByDate(selectedDate) : null;
  const filteredSelectedOrders = useMemo(() => {
    if (!selectedDayData) return null;
    if (typeFilter === "all") return [...selectedDayData.delivery, ...selectedDayData.dineIn, ...selectedDayData.takeAway];
    if (typeFilter === "delivery") return selectedDayData.delivery;
    if (typeFilter === "dine_in") return selectedDayData.dineIn;
    return selectedDayData.takeAway;
  }, [selectedDayData, typeFilter]);

  // Range label for summary card
  const rangeLabel = useMemo(() => {
    if (viewMode === "today") return "Today's Orders";
    if (viewMode === "day" && selectedDate) {
      return isToday(parseISO(selectedDate)) ? "Today's Orders" : format(parseISO(selectedDate + "T00:00:00"), "EEEE, MMM d");
    }
    if (viewMode === "range" && rangeStart && rangeEnd) {
      const from = parseISO(rangeStart + "T00:00:00");
      const to = parseISO(rangeEnd + "T00:00:00");
      if (rangeStart === rangeEnd) {
        return isToday(from) ? "Today's Orders" : format(from, "EEEE, MMM d");
      }
      return `${format(from, "MMM d")} — ${format(to, "MMM d, yyyy")}`;
    }
    return "Today's Orders";
  }, [viewMode, selectedDate, rangeStart, rangeEnd]);

  // Icon for order type
  const entryIcon = (stored: StoredOrder) => {
    if (stored.order.type === "take_away") return <Package className="w-4 h-4 text-takeaway shrink-0" />;
    if (stored.sheet === "Delivery" && stored.order.type !== "take_away") return <Truck className="w-4 h-4 text-chili shrink-0" />;
    return <UtensilsCrossed className="w-4 h-4 text-gold shrink-0" />;
  };

  const FILTER_OPTIONS: { key: TypeFilter; label: string; icon: typeof Truck; iconColor?: string }[] = [
    { key: "all", label: "All", icon: LayoutGrid },
    { key: "delivery", label: "Delivery", icon: Truck, iconColor: "text-chili" },
    { key: "dine_in", label: "Dine-in", icon: UtensilsCrossed, iconColor: "text-gold" },
    { key: "take_away", label: "Take Away", icon: Package, iconColor: "text-takeaway" },
  ];

  const QUICK_RANGES: { key: QuickRange; label: string }[] = [
    { key: "today", label: "Today" },
    { key: "week", label: "This Week" },
    { key: "7days", label: "Last 7 Days" },
    { key: "month", label: "This Month" },
  ];

  // Monthly totals
  const monthTotals = useMemo(() => {
    let total = 0;
    let delivery = 0;
    let dineIn = 0;
    let takeAway = 0;
    let revenue = 0;
    for (const [d, v] of Object.entries(filteredSummary)) {
      if (d.startsWith(monthPrefix)) {
        total += v.total;
        delivery += v.delivery;
        dineIn += v.dineIn;
        takeAway += v.takeAway;
      }
    }
    const monthOrders = getOrdersInRange(
      format(startOfMonth(currentMonth), "yyyy-MM-dd"),
      format(endOfMonth(currentMonth), "yyyy-MM-dd")
    );
    for (const o of monthOrders) {
      if (typeFilter === "all") revenue += o.order.totalAmount;
      else if (typeFilter === "delivery" && o.sheet === "Delivery" && o.order.type !== "take_away") revenue += o.order.totalAmount;
      else if (typeFilter === "dine_in" && o.sheet === "Dine_in") revenue += o.order.totalAmount;
      else if (typeFilter === "take_away" && o.order.type === "take_away") revenue += o.order.totalAmount;
    }
    return { total, delivery, dineIn, takeAway, revenue };
  }, [filteredSummary, monthPrefix, currentMonth, getOrdersInRange, typeFilter]);

  // Active calendar date (for highlighting)
  const activeDate = viewMode === "day" ? selectedDate : viewMode === "today" ? todayStr : null;

  // Determine active quick range key for highlighting
  const activeQuickRange = useMemo((): QuickRange | null => {
    if (viewMode === "today") return "today";
    if (viewMode === "range" && rangeStart && rangeEnd) {
      const ws = format(startOfWeek(today, { weekStartsOn: 1 }), "yyyy-MM-dd");
      const we = format(endOfWeek(today, { weekStartsOn: 1 }), "yyyy-MM-dd");
      if (rangeStart === ws && rangeEnd === we) return "week";
      if (rangeStart === format(subDays(today, 6), "yyyy-MM-dd") && rangeEnd === todayStr) return "7days";
      if (rangeStart === format(startOfMonth(today), "yyyy-MM-dd") && rangeEnd === format(endOfMonth(today), "yyyy-MM-dd")) return "month";
    }
    return null;
  }, [viewMode, rangeStart, rangeEnd, today, todayStr]);

  return (
    <div className="space-y-6">
      {/* ===== TOOLBAR: Quick Ranges + Select Range + Type Filters ===== */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
        {/* Quick range presets */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {QUICK_RANGES.map((q) => (
            <button
              key={q.key}
              onClick={() => applyQuickRange(q.key)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer border shrink-0 ${
                activeQuickRange === q.key
                  ? "bg-gold/15 border-gold/30 text-gold"
                  : "bg-charcoal-light border-cream/10 text-cream-muted hover:text-cream hover:border-cream/20"
              }`}
            >
              {q.label}
            </button>
          ))}
          <button
            onClick={isPickingRange ? cancelRange : startRangePick}
            className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer border shrink-0 ${
              isPickingRange || viewMode === "range"
                ? "bg-gold/15 border-gold/30 text-gold"
                : "bg-charcoal-light border-cream/10 text-cream-muted hover:text-cream hover:border-cream/20"
            }`}
          >
            {isPickingRange ? "Cancel" : viewMode === "range" && !activeQuickRange ? "Change Range" : "Custom Range"}
          </button>
        </div>

        {/* Type filter buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {FILTER_OPTIONS.map((f) => {
            const Icon = f.icon;
            return (
              <button
                key={f.key}
                onClick={() => setTypeFilter(f.key)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-200 shrink-0 cursor-pointer border ${
                  typeFilter === f.key
                    ? "bg-cream/10 text-cream border-cream/15"
                    : "text-cream-muted hover:text-cream/80 border-transparent"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${f.iconColor || ""}`} />
                <span>{f.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ===== MAIN SUMMARY CARD ===== */}
      <div className="rounded-xl bg-charcoal-light border border-cream/5 p-5 sm:p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-base sm:text-lg font-bold text-cream">{rangeLabel}</h3>
          <span className="text-xs font-medium text-cream-muted">
            {summary.total} order{summary.total !== 1 ? "s" : ""}
          </span>
        </div>

        {/* Type breakdown row */}
        <div className="flex items-center gap-4 sm:gap-6 mb-4 text-sm">
          <span className="flex items-center gap-1.5 text-chili">
            <Truck className="w-4 h-4" />
            <span className="font-semibold">{summary.delivery}</span>
            <span className="text-cream-muted hidden sm:inline">Delivery</span>
          </span>
          <span className="flex items-center gap-1.5 text-gold">
            <UtensilsCrossed className="w-4 h-4" />
            <span className="font-semibold">{summary.dineIn}</span>
            <span className="text-cream-muted hidden sm:inline">Dine-in</span>
          </span>
          <span className="flex items-center gap-1.5 text-takeaway">
            <Package className="w-4 h-4" />
            <span className="font-semibold">{summary.takeAway}</span>
            <span className="text-cream-muted hidden sm:inline">Take Away</span>
          </span>
        </div>

        {/* Revenue — full width */}
        {summary.total > 0 && (
          <div className="mb-5">
            <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-charcoal-lighter/50 border border-cream/5">
              <IndianRupee className="w-5 h-5 text-gold" />
              <div>
                <span className="text-xl sm:text-2xl font-extrabold text-gold block leading-tight">
                  {summary.revenue.toLocaleString("en-IN")}
                </span>
                <span className="text-[10px] text-cream-muted uppercase tracking-wider">Total Revenue</span>
              </div>
            </div>
          </div>
        )}

        {/* Order list */}
        {filteredRangeOrders.length > 0 ? (
          <div className="space-y-2 max-h-72 overflow-y-auto custom-scrollbar">
            {filteredRangeOrders.map((stored) => (
              <div
                key={stored.order.id}
                className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-charcoal-lighter/50 border border-cream/5 hover:border-cream/10 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {entryIcon(stored)}
                  <div className="min-w-0">
                    <span className="text-sm font-semibold text-cream">
                      {stored.order.orderNumber ? `#${stored.order.orderNumber}` : "No #"}
                    </span>
                    <span className="text-xs text-cream-muted ml-2 truncate">
                      {stored.order.customerName}
                      {stored.order.tableNumber ? ` — Tbl ${stored.order.tableNumber}` : ""}
                    </span>
                  </div>
                </div>
                <span className="text-sm font-bold text-gold shrink-0 flex items-center">
                  <IndianRupee className="w-3 h-3 mr-0.5" />
                  {stored.order.totalAmount.toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <CalendarDays className="w-10 h-10 text-cream-muted mb-3" />
            <p className="text-sm text-cream-muted">
              No {typeFilter === "all" ? "" : typeFilter === "delivery" ? "delivery " : typeFilter === "dine_in" ? "dine-in " : "take away "}orders in this period.
            </p>
          </div>
        )}
      </div>

      {/* ===== PEAK HOURS & TOP ITEMS (side by side) ===== */}
      {(peakHours.length > 0 || topItems.length > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          {/* Peak Hours */}
          {peakHours.length > 0 && (
            <div className="rounded-xl bg-charcoal-light border border-cream/5 p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-chili/15">
                  <Clock className="w-4 h-4 text-chili" />
                </div>
                <h4 className="text-sm font-bold text-cream">Peak Hours</h4>
              </div>
              <div className="space-y-2">
                {peakHours.map(([hour, count], idx) => {
                  const maxCount = peakHours[0][1];
                  const widthPct = Math.max(8, (count / maxCount) * 100);
                  return (
                    <div key={hour} className="flex items-center gap-3">
                      <span className="text-xs font-mono text-cream-muted w-12 shrink-0">{hour}</span>
                      <div className="flex-1 h-6 bg-charcoal-lighter rounded-md overflow-hidden">
                        <div
                          className="h-full rounded-md flex items-center px-2 transition-all duration-500"
                          style={{
                            width: `${widthPct}%`,
                            backgroundColor: idx === 0 ? "#E53935" : idx === 1 ? "#F9A825" : "rgba(255,248,225,0.1)",
                          }}
                        >
                          <span className={`text-[10px] font-bold ${idx < 2 ? "text-white" : "text-cream-muted"}`}>
                            {count}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Top Items */}
          {topItems.length > 0 && (
            <div className="rounded-xl bg-charcoal-light border border-cream/5 p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-gold/15">
                  <Flame className="w-4 h-4 text-gold" />
                </div>
                <h4 className="text-sm font-bold text-cream">Top Items</h4>
              </div>
              <div className="space-y-2.5">
                {topItems.map((item, idx) => {
                  const maxQty = topItems[0].qty;
                  const widthPct = Math.max(8, (item.qty / maxQty) * 100);
                  return (
                    <div key={item.name}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`text-[10px] font-extrabold w-4 text-center ${
                            idx === 0 ? "text-chili" : idx === 1 ? "text-gold" : "text-cream-muted"
                          }`}>
                            {idx + 1}
                          </span>
                          <span className="text-xs font-semibold text-cream truncate">{item.name}</span>
                        </div>
                        <span className="text-xs text-cream-muted shrink-0 ml-2">
                          {item.qty}x — <span className="text-gold font-bold">₹{item.revenue.toLocaleString("en-IN")}</span>
                        </span>
                      </div>
                      <div className="h-1.5 bg-charcoal-lighter rounded-full overflow-hidden ml-6">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${widthPct}%`,
                            backgroundColor: idx === 0 ? "#E53935" : idx === 1 ? "#F9A825" : "rgba(255,248,225,0.15)",
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===== CALENDAR ===== */}
      <div className="rounded-xl bg-charcoal-light border border-cream/5 p-4 sm:p-6">
        {/* Calendar header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
              className="p-2 rounded-lg hover:bg-charcoal-lighter text-cream-muted hover:text-cream transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h4 className="text-sm font-bold text-cream min-w-[130px] text-center">
              {format(currentMonth, "MMMM yyyy")}
            </h4>
            <button
              onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
              className="p-2 rounded-lg hover:bg-charcoal-lighter text-cream-muted hover:text-cream transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Range picking hint */}
          {isPickingRange && (
            <div className="flex items-center gap-2 text-xs text-gold animate-pulse">
              <span className="w-2 h-2 rounded-full bg-gold" />
              {rangeStart && !rangeEnd
                ? `From ${format(parseISO(rangeStart + "T00:00:00"), "MMM d")} — click end date`
                : "Click start date"}
            </div>
          )}
        </div>

        {/* Day headers */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <div key={d} className="text-center text-[10px] sm:text-xs font-semibold text-cream-muted py-1.5">
              {d}
            </div>
          ))}
        </div>

        {/* Day cells */}
        <div className="grid grid-cols-7 gap-1">
          {days.map((day) => {
            const ds = dayStr(day);
            const inMonth = isSameMonth(day, currentMonth);
            const todayCell = isToday(day);
            const isSelected = activeDate === ds && !isPickingRange;
            const isPickedStart = isPickingRange && rangeStart === ds && !rangeEnd;
            const inAppliedRange = isInRange(ds);
            const inPickRange = isPickRange(ds);
            const highlight = inAppliedRange || inPickRange;
            const sum = filteredSummary[ds];

            return (
              <button
                key={ds}
                onClick={() => handleDayClick(ds)}
                className={`
                  relative flex flex-col items-center justify-center py-1.5 sm:py-2.5 rounded-lg text-sm transition-all cursor-pointer
                  ${!inMonth ? "text-cream-muted/20 pointer-events-none" : "hover:bg-charcoal-lighter"}
                  ${highlight && inMonth ? "bg-gold/10" : ""}
                  ${todayCell && inMonth && !isSelected ? "ring-1 ring-gold/50" : ""}
                  ${isSelected ? "bg-cream/10 ring-2 ring-gold text-cream" : ""}
                  ${isPickedStart ? "bg-gold/20 ring-2 ring-gold text-cream" : ""}
                `}
              >
                <span className={`text-xs sm:text-sm font-medium ${todayCell ? "text-gold font-bold" : inMonth ? "text-cream/80" : ""}`}>
                  {format(day, "d")}
                </span>
                {sum && sum.total > 0 && inMonth && (
                  <div className="flex items-center gap-0.5 mt-0.5">
                    {(typeFilter === "all" || typeFilter === "delivery") && sum.delivery > 0 && (
                      <span className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-chili" title={`${sum.delivery} delivery`} />
                    )}
                    {(typeFilter === "all" || typeFilter === "dine_in") && sum.dineIn > 0 && (
                      <span className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-gold" title={`${sum.dineIn} dine-in`} />
                    )}
                    {(typeFilter === "all" || typeFilter === "take_away") && sum.takeAway > 0 && (
                      <span className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-takeaway" title={`${sum.takeAway} take away`} />
                    )}
                    <span className="text-[8px] sm:text-[10px] font-bold text-cream-muted ml-0.5">
                      {sum.total}
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-4 sm:gap-6 mt-3 text-[10px] sm:text-xs text-cream-muted">
          {(typeFilter === "all" || typeFilter === "delivery") && (
            <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-chili" /><span>Delivery</span></div>
          )}
          {(typeFilter === "all" || typeFilter === "dine_in") && (
            <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-gold" /><span>Dine-in</span></div>
          )}
          {(typeFilter === "all" || typeFilter === "take_away") && (
            <div className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-takeaway" /><span>Take Away</span></div>
          )}
        </div>
      </div>

      {/* ===== SELECTED DAY DETAILS (only when single date selected) ===== */}
      {viewMode === "day" && filteredSelectedOrders && (
        <div className="rounded-xl bg-charcoal-light border border-cream/5 p-4 sm:p-6">
          <h4 className="text-base font-bold text-cream mb-4">
            {format(parseISO(selectedDate! + "T00:00:00"), "EEEE, MMMM d, yyyy")}
          </h4>
          {filteredSelectedOrders.length === 0 ? (
            <p className="text-sm text-cream-muted text-center py-6">
              No {typeFilter === "all" ? "" : typeFilter === "delivery" ? "delivery " : typeFilter === "dine_in" ? "dine-in " : "take away "}orders recorded for this day.
            </p>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto custom-scrollbar">
              {filteredSelectedOrders.map((stored) => (
                <div key={stored.order.id} className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-lg bg-charcoal-lighter/50 border border-cream/5">
                  <div className="flex items-center gap-3 min-w-0">
                    {entryIcon(stored)}
                    <div className="min-w-0">
                      <span className="text-sm font-medium text-cream">
                        {stored.order.orderNumber ? `#${stored.order.orderNumber}` : "No #"}
                      </span>
                      <span className="text-xs text-cream-muted ml-2 truncate">
                        {stored.order.customerName}
                        {stored.order.tableNumber ? ` — Tbl ${stored.order.tableNumber}` : ""}
                      </span>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-gold shrink-0 flex items-center">
                    <IndianRupee className="w-3 h-3 mr-0.5" />
                    {stored.order.totalAmount.toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ===== MONTHLY SUMMARY CARDS WITH REVENUE ===== */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl bg-charcoal-light border border-cream/5 p-4">
          <span className="text-[10px] sm:text-xs font-medium uppercase tracking-wider text-cream-muted">
            {format(currentMonth, "MMM")} Total
          </span>
          <div className="text-2xl font-extrabold text-cream mt-1">{monthTotals.total}</div>
          {monthTotals.revenue > 0 && (
            <div className="text-xs text-cream-muted mt-1 flex items-center gap-0.5">
              <IndianRupee className="w-3 h-3" />
              {monthTotals.revenue.toLocaleString("en-IN")}
            </div>
          )}
        </div>
        <div className="rounded-xl bg-charcoal-light border border-chili/10 p-4">
          <span className="text-[10px] sm:text-xs font-medium uppercase tracking-wider text-chili/80">
            {format(currentMonth, "MMM")} Delivery
          </span>
          <div className="text-2xl font-extrabold text-chili mt-1">{monthTotals.delivery}</div>
        </div>
        <div className="rounded-xl bg-charcoal-light border border-gold/10 p-4">
          <span className="text-[10px] sm:text-xs font-medium uppercase tracking-wider text-gold/80">
            {format(currentMonth, "MMM")} Dine-in
          </span>
          <div className="text-2xl font-extrabold text-gold mt-1">{monthTotals.dineIn}</div>
        </div>
        <div className="rounded-xl bg-charcoal-light border border-takeaway/10 p-4">
          <span className="text-[10px] sm:text-xs font-medium uppercase tracking-wider text-takeaway/80">
            {format(currentMonth, "MMM")} Take Away
          </span>
          <div className="text-2xl font-extrabold text-takeaway mt-1">{monthTotals.takeAway}</div>
        </div>
      </div>
    </div>
  );
}