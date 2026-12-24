import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CartItem, Order, ShippingInformation } from '../types/models';

interface CartState {
  items: CartItem[];
  wishlistIds: string[];
  orders: Order[];
  draftShipping: ShippingInformation;
  addItem: (item: CartItem) => void;
  updateQuantity: (productId: string, variantId: string, delta: number) => void;
  removeItem: (productId: string, variantId: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  setDraftShipping: (info: ShippingInformation) => void;
  replaceOrders: (orders: Order[]) => void;
  addOrder: (order: Order) => void;
  markOrderCancelled: (orderId: string) => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      wishlistIds: [],
      orders: [],
      draftShipping: {
        recipientName: '',
        phone: '',
        address: '',
        note: '',
      },
      addItem: (newItem) =>
        set((state) => {
          const idx = state.items.findIndex(
            (i) => i.productId === newItem.productId && i.variantId === newItem.variantId
          );
          if (idx > -1) {
            const updated = [...state.items];
            updated[idx] = {
              ...updated[idx],
              quantity: Math.min(updated[idx].quantity + newItem.quantity, updated[idx].maxStock),
            };
            return { items: updated };
          }
          return { items: [...state.items, newItem] };
        }),
      updateQuantity: (productId, variantId, delta) =>
        set((state) => ({
          items: state.items.map((i) => {
            if (i.productId !== productId || i.variantId !== variantId) return i;
            const next = Math.max(1, Math.min(i.maxStock, i.quantity + delta));
            return { ...i, quantity: next };
          }),
        })),
      removeItem: (productId, variantId) =>
        set((state) => ({
          items: state.items.filter(
            (i) => !(i.productId === productId && i.variantId === variantId)
          ),
        })),
      clearCart: () => set({ items: [] }),
      toggleWishlist: (productId) =>
        set((state) => ({
          wishlistIds: state.wishlistIds.includes(productId)
            ? state.wishlistIds.filter((id) => id !== productId)
            : [...state.wishlistIds, productId],
        })),
      setDraftShipping: (draftShipping) => set({ draftShipping }),
      replaceOrders: (orders) => set({ orders }),
      addOrder: (order) =>
        set((state) => ({
          orders: [order, ...state.orders.filter(o => o.id !== order.id)],
        })),
      markOrderCancelled: (orderId) =>
        set((state) => ({
          orders: state.orders.map((o) =>
            o.id === orderId ? { ...o, orderStatus: 'CANCELLED', canCancel: false } : o
          ),
        })),
    }),
    {
      name: 'hagl-mobile-cart',
      version: 1,
      partialize: ({ items, wishlistIds }) => ({ items, wishlistIds }),
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
