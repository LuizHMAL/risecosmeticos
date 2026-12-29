export type UserType = "customer" | "admin";

export interface User {
  id: number;
  name: string;
  email: string;
  user_type: UserType;
}

export interface Brand {
  id: number;
  name: string;
  slug: string;
  product_count?: number;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  product_count?: number;
}

export interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  stock: number;
  image_url: string;
  brand_id: number | null;
  brand_name: string | null;
  brand_slug: string | null;
  category_id: number | null;
  category_name: string | null;
  category_slug: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface PaginatedResponse<T> {
  page: number;
  size: number;
  total: number;
  totalPages: number;
  data: T[];
}

export type OrderStatus = "Cart" | "OnBuying" | "Finished" | "Canceled";

export interface OrderProductItem {
  product_id: number;
  quantity: number;
  name: string;
  price: number;
}

export interface Order {
  order_id: number;
  customer_id: number;
  total_amount: number;
  products?: OrderProductItem[];
  status?: OrderStatus;
}
