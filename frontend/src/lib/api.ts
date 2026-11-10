export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  priceCents: number;
  stock: number;
  imageUrl: string;
  categoryId: string;
  categoryName?: string;
  categorySlug?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  _count?: {
    products: number;
  };
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: "CUSTOMER" | "ADMIN";
  phone?: string;
  status?: "PENDING" | "APPROVED" | "REJECTED";
  createdAt?: string;
}

export interface OrderItem {
  id: string;
  productId: string;
  quantity: number;
  priceCents: number;
  product?: Product;
}

export interface Order {
  id: string;
  userId: string;
  status: "PENDING" | "ACCEPTED" | "CANCELLED";
  paymentMethod: "PIX" | "CASH" | "CREDIT_CARD";
  cancellationReason?: string;
  totalCents: number;
  createdAt: string;
  items: OrderItem[];
  user?: User;
}

const API_BASE = typeof window === "undefined" 
  ? (process.env.INTERNAL_API_URL || "http://backend:3001") 
  : (import.meta.env.VITE_PUBLIC_API_URL || "http://localhost:3001");

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE}${path}`;
  const response = await fetch(url, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.error || `Erro ${response.status}: Falha na requisição.`);
  }

  return data as T;
}

export function formatPrice(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}
