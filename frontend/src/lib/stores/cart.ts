import { writable } from "svelte/store";
import type { Product, User } from "../api";

export interface CartItem {
  product: Product;
  quantity: number;
}

function createCartStore() {
  const isBrowser = typeof window !== "undefined";
  const initial: CartItem[] = isBrowser ? JSON.parse(localStorage.getItem("gugu_cart") || "[]") : [];
  const { subscribe, set, update } = writable<CartItem[]>(initial);

  if (isBrowser) {
    subscribe((items) => {
      localStorage.setItem("gugu_cart", JSON.stringify(items));
    });
  }

  return {
    subscribe,
    addItem: (product: Product, quantity = 1) => {
      update((items) => {
        const index = items.findIndex((i) => i.product.id === product.id);
        if (index > -1) {
          const newQty = items[index].quantity + quantity;
          items[index].quantity = Math.min(newQty, product.stock);
          return [...items];
        }
        return [...items, { product, quantity: Math.min(quantity, product.stock) }];
      });
    },
    updateQuantity: (productId: string, quantity: number) => {
      update((items) => {
        if (quantity <= 0) {
          return items.filter((i) => i.product.id !== productId);
        }
        return items.map((i) => {
          if (i.product.id === productId) {
            return { ...i, quantity: Math.min(quantity, i.product.stock) };
          }
          return i;
        });
      });
    },
    removeItem: (productId: string) => {
      update((items) => items.filter((i) => i.product.id !== productId));
    },
    clear: () => set([]),
  };
}

export const cart = createCartStore();

export const userStore = writable<User | null>(null);
