import { create } from "zustand";

export interface CartItem {
  name: string;
  price: number;
  quantity: number;
}

export type OrderType = "dine_in" | "delivery" | "takeaway";
export type ViewType = "menu" | "checkout" | "confirmation";

interface OrderState {
  // ── Cart ──────────────────────────────────────────────
  items: CartItem[];
  addItem: (name: string, price: number) => void;
  removeItem: (name: string) => void;
  setQuantity: (name: string, quantity: number) => void;
  clearCart: () => void;

  // ── Navigation ────────────────────────────────────────
  currentView: ViewType;
  setCurrentView: (view: ViewType) => void;

  // ── Order details ─────────────────────────────────────
  orderType: OrderType | null;
  setOrderType: (type: OrderType | null) => void;
  customerName: string;
  setCustomerName: (val: string) => void;
  tableNumber: string;
  setTableNumber: (val: string) => void;
  deliveryAddress: string;
  setDeliveryAddress: (val: string) => void;
  deliveryPincode: string;
  setDeliveryPincode: (val: string) => void;
  contactNumber: string;
  setContactNumber: (val: string) => void;
  specialInstructions: string;
  setSpecialInstructions: (val: string) => void;

  // ── Result ────────────────────────────────────────────
  orderId: string | null;
  setOrderId: (id: string) => void;
  webhookError: boolean;
  setWebhookError: (val: boolean) => void;

  // ── Cart sheet ────────────────────────────────────────
  cartSheetOpen: boolean;
  setCartSheetOpen: (open: boolean) => void;

  // ── Reset ─────────────────────────────────────────────
  resetOrder: () => void;
}

export const useOrderStore = create<OrderState>((set) => ({
  // Cart
  items: [],
  addItem: (name, price) =>
    set((state) => {
      const existing = state.items.find((i) => i.name === name);
      if (existing) {
        return {
          items: state.items.map((i) =>
            i.name === name ? { ...i, quantity: i.quantity + 1 } : i
          ),
        };
      }
      return { items: [...state.items, { name, price, quantity: 1 }] };
    }),
  removeItem: (name) =>
    set((state) => ({
      items: state.items.filter((i) => i.name !== name),
    })),
  setQuantity: (name, quantity) =>
    set((state) => {
      if (quantity <= 0) {
        return { items: state.items.filter((i) => i.name !== name) };
      }
      return {
        items: state.items.map((i) =>
          i.name === name ? { ...i, quantity } : i
        ),
      };
    }),
  clearCart: () => set({ items: [] }),

  // Navigation
  currentView: "menu",
  setCurrentView: (view) => set({ currentView: view }),

  // Order details
  orderType: null,
  setOrderType: (type) => set({ orderType: type }),
  customerName: "",
  setCustomerName: (val) => set({ customerName: val }),
  tableNumber: "",
  setTableNumber: (val) => set({ tableNumber: val }),
  deliveryAddress: "",
  setDeliveryAddress: (val) => set({ deliveryAddress: val }),
  deliveryPincode: "",
  setDeliveryPincode: (val) => set({ deliveryPincode: val }),
  contactNumber: "",
  setContactNumber: (val) => set({ contactNumber: val }),
  specialInstructions: "",
  setSpecialInstructions: (val) => set({ specialInstructions: val }),

  // Result
  orderId: null,
  setOrderId: (id) => set({ orderId: id }),
  webhookError: false,
  setWebhookError: (val) => set({ webhookError: val }),

  // Cart sheet
  cartSheetOpen: false,
  setCartSheetOpen: (open) => set({ cartSheetOpen: open }),

  // Reset
  resetOrder: () =>
    set({
      items: [],
      currentView: "menu",
      orderType: null,
      customerName: "",
      tableNumber: "",
      deliveryAddress: "",
      deliveryPincode: "",
      contactNumber: "",
      specialInstructions: "",
      orderId: null,
      webhookError: false,
      cartSheetOpen: false,
    }),
}));