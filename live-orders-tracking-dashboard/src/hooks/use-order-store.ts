"use client";

import { useState, useCallback, useMemo, useRef } from "react";
import type { Order, SheetName } from "@/types/order";

export interface StoredOrder {
  order: Order;
  sheet: SheetName;
  firstSeenAt: string;
  completedAt: string | null;
}

const STORAGE_KEY = "chilli-lounge-order-store";

function loadStore(): Record<string, StoredOrder> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveStore(store: Record<string, StoredOrder>) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Storage full or unavailable
  }
}

export function useOrderStore() {
  const [store, setStore] = useState<Record<string, StoredOrder>>(() => loadStore());
  const storeRef = useRef(store);

  const updateStore = useCallback((next: Record<string, StoredOrder>) => {
    storeRef.current = next;
    saveStore(next);
    setStore(next);
  }, []);

  /** Record or update orders and remove stale (non-completed) ones no longer in the sheet */
  const upsertOrders = useCallback(
    (orders: Order[], sheet: SheetName) => {
      const next = { ...storeRef.current };
      const now = new Date().toISOString();
      const currentIds = new Set(orders.map((o) => o.id));

      for (const order of orders) {
        if (!next[order.id]) {
          next[order.id] = { order, sheet, firstSeenAt: now, completedAt: null };
        } else {
          next[order.id] = { ...next[order.id], order, sheet };
        }
      }

      // Remove stale orders for this sheet that are no longer present (keep completed ones)
      for (const [id, stored] of Object.entries(next)) {
        if (stored.sheet === sheet && !stored.completedAt && !currentIds.has(id)) {
          delete next[id];
        }
      }

      updateStore(next);
    },
    [updateStore]
  );

  /** Mark an order as completed */
  const completeOrder = useCallback(
    (orderId: string) => {
      const entry = storeRef.current[orderId];
      if (!entry) return;
      updateStore({
        ...storeRef.current,
        [orderId]: {
          ...entry,
          completedAt: new Date().toISOString(),
        },
      });
    },
    [updateStore]
  );

  // Derive all values from the React state `store`
  const completedIds = useMemo(
    () =>
      new Set(
        Object.values(store)
          .filter((s) => !!s.completedAt)
          .map((s) => s.order.id)
      ),
    [store]
  );

  /** Get all completed orders (optionally filtered by sheet) */
  const getCompletedOrders = useCallback(
    (sheet?: SheetName): StoredOrder[] => {
      return Object.values(store)
        .filter((s) => !!s.completedAt && (!sheet || s.sheet === sheet))
        .sort((a, b) => new Date(b.completedAt!).getTime() - new Date(a.completedAt!).getTime());
    },
    [store]
  );

  /** Get completed orders for a specific date (based on completedAt) */
  const getCompletedOrdersByDate = useCallback(
    (date: string, sheet?: SheetName): StoredOrder[] => {
      return Object.values(store)
        .filter((s) => {
          const completedDate = s.completedAt ? s.completedAt.split("T")[0] : "";
          return completedDate === date && !!s.completedAt && (!sheet || s.sheet === sheet);
        })
        .sort((a, b) => new Date(b.completedAt!).getTime() - new Date(a.completedAt!).getTime());
    },
    [store]
  );

  /** Get orders by a single date (based on firstSeenAt) */
  const getOrdersByDate = useCallback(
    (date: string): { delivery: StoredOrder[]; dineIn: StoredOrder[]; takeAway: StoredOrder[] } => {
      const delivery: StoredOrder[] = [];
      const dineIn: StoredOrder[] = [];
      const takeAway: StoredOrder[] = [];
      for (const stored of Object.values(store)) {
        const orderDate = stored.firstSeenAt.split("T")[0];
        if (orderDate === date) {
          if (stored.order.type === "take_away") takeAway.push(stored);
          else if (stored.sheet === "Delivery" && stored.order.type !== "take_away") delivery.push(stored);
          else dineIn.push(stored);
        }
      }
      return { delivery, dineIn, takeAway };
    },
    [store]
  );

  /** Get all orders within a date range (based on firstSeenAt) */
  const getOrdersInRange = useCallback(
    (fromDate: string, toDate: string): StoredOrder[] => {
      return Object.values(store)
        .filter((s) => {
          const date = s.firstSeenAt.split("T")[0];
          return date >= fromDate && date <= toDate;
        })
        .sort((a, b) => b.firstSeenAt.localeCompare(a.firstSeenAt));
    },
    [store]
  );

  const dateSummary = useMemo(
    (): Record<string, { total: number; delivery: number; dineIn: number; takeAway: number }> => {
      const summary: Record<string, { total: number; delivery: number; dineIn: number; takeAway: number }> = {};
      for (const stored of Object.values(store)) {
        const date = stored.firstSeenAt.split("T")[0];
        if (!summary[date]) summary[date] = { total: 0, delivery: 0, dineIn: 0, takeAway: 0 };
        summary[date].total++;
        if (stored.order.type === "take_away") summary[date].takeAway++;
        else if (stored.sheet === "Delivery" && stored.order.type !== "take_away") summary[date].delivery++;
        else summary[date].dineIn++;
      }
      return summary;
    },
    [store]
  );

  const getOrderTime = useCallback(
    (orderId: string): string | null => {
      const entry = store[orderId];
      if (!entry) return null;
      return new Date(entry.firstSeenAt).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
    },
    [store]
  );

  return {
    store,
    upsertOrders,
    completeOrder,
    completedIds,
    getCompletedOrders,
    getCompletedOrdersByDate,
    getOrdersByDate,
    getOrdersInRange,
    dateSummary,
    getOrderTime,
  };
}