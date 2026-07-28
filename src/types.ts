export interface Product {
  id: string;
  name: string;
  price: number; // Original PKR Price
  discount_percent: number; // Discount %
  final_price: number; // Calculated PKR Price
  quantity_available: number;
  short_description: string;
  description: string;
  features: string[];
  specifications: Record<string, string>;
  image_url: string;
  category: string;
  is_featured: boolean;
  is_hidden: boolean;
  created_at: string;
}

export type SortOption = 
  | 'newest'
  | 'oldest'
  | 'price_low'
  | 'price_high'
  | 'name_asc'
  | 'name_desc';

export type FilterCategory = 'all' | 'featured' | 'discount' | 'available' | 'out_of_stock';

export interface AdminSession {
  isLoggedIn: boolean;
  username: string;
  loginTime: string;
}

export interface OrderLog {
  id: string;
  product_id: string;
  product_name: string;
  price: number;
  quantity: number;
  customer_name: string;
  customer_phone: string;
  status: 'Pending' | 'Completed' | 'Cancelled';
  created_at: string;
}
