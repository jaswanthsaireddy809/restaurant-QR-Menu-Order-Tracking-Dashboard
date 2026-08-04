"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Papa from "papaparse";
import type { Order, OrderType, OrderItem, SheetName } from "@/types/order";
import { getSheetCsvUrl, bustCache, POLL_INTERVAL_MS, NEW_ORDER_HIGHLIGHT_MS } from "@/types/order";
import { DEMO_ORDERS } from "@/lib/demo-data";

interface UseOrderPollingOptions {
  sheet: SheetName;
}

interface UseOrderPollingReturn {
  orders: Order[];
  isLoading: boolean;
  error: string | null;
  lastPollTime: Date | null;
  totalOrders: number;
  isDemoMode: boolean;
}

/** Case-insensitive column getter — tries multiple candidate names */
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
  // If the Type column is empty, infer from sheet name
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

export function useOrderPolling({ sheet }: UseOrderPollingOptions): UseOrderPollingReturn {
  const csvUrl = getSheetCsvUrl(sheet);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastPollTime, setLastPollTime] = useState<Date | null>(null);
  const prevOrderIdsRef = useRef<Set<string>>(new Set());
  const newOrderTimestampsRef = useRef<Map<string, number>>(new Map());
  const ordersRef = useRef<Order[]>([]);

  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);

  // Reset state when sheet changes
  useEffect(() => {
    setOrders([]);
    setIsLoading(true);
    setError(null);
    prevOrderIdsRef.current = new Set();
    newOrderTimestampsRef.current = new Map();
  }, [sheet]);

  const fetchOrders = useCallback(async () => {
    try {
      const response = await fetch(bustCache(csvUrl), { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const csvText = await response.text();
      const result = Papa.parse<Record<string, string>>(csvText, {
        header: true,
        skipEmptyLines: true,
        transformHeader: (h: string) => h.trim(),
      });

      if (result.errors.length > 0) {
        console.warn("CSV parse warnings:", result.errors);
      }

      const now = Date.now();
      const currentOrderIds = new Set<string>();

      const parsedOrders: Order[] = result.data
        .filter((row) => !isRowEmpty(row) && isMeaningfulOrder(row))
        .map((row, index) => {
          const id = generateId(row, index);
          currentOrderIds.add(id);

          if (!prevOrderIdsRef.current.has(id)) {
            newOrderTimestampsRef.current.set(id, now);
          }

          // Handle both Delivery and Dine_in column schemas
          const items = parseOrderItems(
            col(row, "Customer Order", "Order") || "[]"
          );
          const rawTotal = parseFloat(
            col(row, "Total Amount", "Amount") || "0"
          );

          return {
            id,
            customerName:
              col(row, "Customer Name", "Name").trim() || "Unknown",
            items,
            type: normalizeType(
              col(row, "Type", "Order Type"),
              sheet
            ),
            totalAmount: isNaN(rawTotal) ? 0 : rawTotal,
            phoneNumber: col(row, "Phone Number").trim(),
            orderNumber: col(
              row,
              "Order Number",
              "Order number",
              "Order no"
            ).trim(),
            tableNumber: col(row, "Table Number").trim(),
            specialInstructions: col(row, "Special Instructions").trim(),
            rowIndex: index,
            isNew: false,
            parsedAt: now,
          };
        });

      const highlightedOrders = parsedOrders.map((order) => {
        const newTimestamp = newOrderTimestampsRef.current.get(order.id);
        if (newTimestamp && now - newTimestamp < NEW_ORDER_HIGHLIGHT_MS) {
          return { ...order, isNew: true };
        }
        return { ...order, isNew: false };
      });

      for (const [id, ts] of newOrderTimestampsRef.current.entries()) {
        if (now - ts > NEW_ORDER_HIGHLIGHT_MS) {
          newOrderTimestampsRef.current.delete(id);
        }
      }

      prevOrderIdsRef.current = currentOrderIds;
      setOrders(highlightedOrders);
      setError(null);
      setLastPollTime(new Date());
      setIsLoading(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      if (ordersRef.current.length === 0) {
        setError(`Couldn't fetch orders: ${message}`);
      } else {
        setError("Couldn't refresh — retrying…");
      }
      setIsLoading(false);
    }
  }, [csvUrl, sheet]);

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [fetchOrders]);

  // Force re-render to update "isNew" highlight timing
  useEffect(() => {
    if (newOrderTimestampsRef.current.size > 0) {
      const timer = setInterval(() => {
        const now = Date.now();
        let hasNew = false;
        for (const [, ts] of newOrderTimestampsRef.current.entries()) {
          if (now - ts < NEW_ORDER_HIGHLIGHT_MS) {
            hasNew = true;
            break;
          }
        }
        if (hasNew) {
          setOrders((prev) =>
            prev.map((order) => {
              const newTimestamp = newOrderTimestampsRef.current.get(order.id);
              if (newTimestamp && now - newTimestamp < NEW_ORDER_HIGHLIGHT_MS) {
                return { ...order, isNew: true };
              }
              return { ...order, isNew: false };
            })
          );
        }
      }, 1000);
      return () => clearInterval(timer);
    }
  }, []);

  return {
    orders,
    isLoading,
    error,
    lastPollTime,
    totalOrders: orders.length,
    isDemoMode: false,
  };
}