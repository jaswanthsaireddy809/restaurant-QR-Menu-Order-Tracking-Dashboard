"use client";

import { useEffect, useRef, useCallback } from "react";
import Papa from "papaparse";
import type { Order, OrderType, OrderItem, SheetName } from "@/types/order";
import { getSheetCsvUrl, bustCache, POLL_INTERVAL_MS } from "@/types/order";

export interface NewOrderEvent {
  order: Order;
  sheet: SheetName;
}

function col(row: Record<string, string>, ...candidates: string[]): string {
  const normalized = candidates.map((c) => c.toLowerCase());
  const key = Object.keys(row).find((k) => normalized.includes(k.toLowerCase()));
  return key ? (row[key] || "") : "";
}

function parseOrderItems(jsonStr: string): OrderItem[] {
  try {
    const parsed = JSON.parse(jsonStr);
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (item) =>
          item &&
          typeof item.name === "string" &&
          typeof item.price === "number" &&
          typeof item.quantity === "number"
      );
    }
    return [];
  } catch {
    return [];
  }
}

function normalizeType(raw: string, sheet: SheetName): OrderType {
  if (!raw || !raw.trim()) {
    return sheet === "Delivery" ? "delivery" : "dine_in";
  }
  const cleaned = raw.trim().toLowerCase().replace(/\s+/g, "_");
  if (cleaned === "delivery") return "delivery";
  if (cleaned === "take_away" || cleaned === "takeaway" || cleaned === "take away") return "take_away";
  return "dine_in";
}

function generateId(row: Record<string, string>, index: number): string {
  const orderNum = col(row, "Order Number", "Order number", "Order no").trim();
  if (orderNum) return `order-${orderNum}`;
  return `row-${index}-${Date.now()}`;
}

function isRowEmpty(row: Record<string, string>): boolean {
  return Object.values(row).every((v) => !v || !v.trim());
}

/** A row must have at least a customer name or order number to be a valid order */
function isMeaningfulOrder(row: Record<string, string>): boolean {
  const name = col(row, "Customer Name", "Name").trim();
  const orderNum = col(row, "Order Number", "Order number", "Order no").trim();
  return !!name || !!orderNum;
}

function parseSheetRows(rows: Record<string, string>[], sheet: SheetName): Order[] {
  const now = Date.now();
  return rows
    .filter((row) => !isRowEmpty(row) && isMeaningfulOrder(row))
    .map((row, index) => {
      const items = parseOrderItems(col(row, "Customer Order", "Order") || "[]");
      const rawTotal = parseFloat(col(row, "Total Amount", "Amount") || "0");
      return {
        id: generateId(row, index),
        customerName: col(row, "Customer Name", "Name").trim() || "Unknown",
        items,
        type: normalizeType(col(row, "Type", "Order Type"), sheet),
        totalAmount: isNaN(rawTotal) ? 0 : rawTotal,
        phoneNumber: col(row, "Phone Number").trim(),
        orderNumber: col(row, "Order Number", "Order number", "Order no").trim(),
        tableNumber: col(row, "Table Number").trim(),
        specialInstructions: col(row, "Special Instructions").trim(),
        rowIndex: index,
        isNew: true,
        parsedAt: now,
      };
    });
}

interface UseBackgroundNotifierOptions {
  onNewOrder: (event: NewOrderEvent) => void;
  upsertOrders: (orders: Order[], sheet: SheetName) => void;
}

/**
 * Polls BOTH sheets in the background every POLL_INTERVAL_MS.
 * - Calls `onNewOrder` for every newly detected order (by ID) in either sheet.
 * - Calls `upsertOrders` to persist all orders with the correct sheet label.
 */
export function useBackgroundNotifier({
  onNewOrder,
  upsertOrders,
}: UseBackgroundNotifierOptions) {
  const initializedRef = useRef(false);
  const knownIdsRef = useRef<Record<SheetName, Set<string>>>({
    Delivery: new Set(),
    Dine_in: new Set(),
  });
  const onNewOrderRef = useRef(onNewOrder);
  const upsertOrdersRef = useRef(upsertOrders);
  useEffect(() => {
    onNewOrderRef.current = onNewOrder;
    upsertOrdersRef.current = upsertOrders;
  }, [onNewOrder, upsertOrders]);

  const pollSheet = useCallback(async (sheet: SheetName, notify: boolean) => {
    try {
      const url = bustCache(getSheetCsvUrl(sheet));
      const response = await fetch(url, { cache: "no-store" });
      if (!response.ok) return;

      const csvText = await response.text();
      const result = Papa.parse<Record<string, string>>(csvText, {
        header: true,
        skipEmptyLines: true,
        transformHeader: (h: string) => h.trim(),
      });

      const orders = parseSheetRows(result.data, sheet);
      const currentIds = new Set(orders.map((o) => o.id));
      const prevIds = knownIdsRef.current[sheet];

      if (notify) {
        for (const order of orders) {
          if (!prevIds.has(order.id)) {
            onNewOrderRef.current({ order, sheet });
          }
        }
      }

      // Always persist orders (even empty list) to clean up stale entries
      upsertOrdersRef.current(orders, sheet);

      knownIdsRef.current[sheet] = currentIds;
    } catch {
      // Silent — the main useOrderPolling hook handles error display
    }
  }, []);

  useEffect(() => {
    // Initial poll: seed known IDs without firing notifications
    const sheets: SheetName[] = ["Delivery", "Dine_in"];
    const init = async () => {
      for (const sheet of sheets) {
        await pollSheet(sheet, false);
      }
      initializedRef.current = true;
    };
    init();

    const interval = setInterval(() => {
      sheets.forEach((sheet) => pollSheet(sheet, initializedRef.current));
    }, POLL_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [pollSheet]);
}