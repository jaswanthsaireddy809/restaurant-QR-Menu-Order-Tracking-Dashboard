export interface OrderItem {
  name: string;
  price: number;
  quantity: number;
}

export type OrderType = "dine_in" | "delivery" | "take_away";

export interface Order {
  id: string;
  customerName: string;
  items: OrderItem[];
  type: OrderType;
  totalAmount: number;
  phoneNumber: string;
  orderNumber: string;
  tableNumber: string;
  specialInstructions: string;
  rowIndex: number;
  isNew: boolean;
  parsedAt: number;
}

export const SHEET_ID = "1RM_7PK-xi2e6BNEkrv4YpuwUpFySvs_agJwWR12vFwg";

export const SHEET_NAMES = ["Delivery", "Dine_in"] as const;

export type SheetName = (typeof SHEET_NAMES)[number];

export function getSheetCsvUrl(sheet: SheetName): string {
  return `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheet)}`;
}

/** Append a cache-busting timestamp to prevent Google Sheets server-side caching */
export function bustCache(url: string): string {
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}_t=${Date.now()}`;
}

export const POLL_INTERVAL_MS = 5000;

export const NEW_ORDER_HIGHLIGHT_MS = 8000;