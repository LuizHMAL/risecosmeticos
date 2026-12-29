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
  ncm?: string;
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

export type ReviewOrderStatus =
  | "PENDING_REVIEW"
  | "APPROVED"
  | "CANCELED"
  | "INVOICED";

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

export interface CheckoutOrderItem {
  id?: number;
  product_id: number | null;
  product_name: string;
  product_ncm: string;
  unit_price: number;
  quantity: number;
  subtotal: number;
}

export interface InvoiceRecord {
  id: number;
  order_id: number;
  provider: string;
  status: string;
  invoice_number: string | null;
  access_key: string | null;
  danfe_url: string | null;
  xml_url: string | null;
  created_at: string;
}

export interface ReviewOrder {
  id: number;
  order_code: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  delivery_address: string;
  notes: string;
  status: ReviewOrderStatus;
  total_amount: number;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  items: CheckoutOrderItem[];
  invoice?: InvoiceRecord | null;
}
