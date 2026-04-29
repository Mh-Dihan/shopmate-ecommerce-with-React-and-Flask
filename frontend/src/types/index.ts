// ── All TypeScript interfaces & types ──────────────────────────

export interface Product {
  id: number;
  name: string;
  price: number;
  originalPrice?: number;
  category: string;
  description: string;
  image: string;
  rating: number;
  reviewCount: number;
  tags: string[];
  inStock: boolean;
  badge?: 'New' | 'Sale' | 'Limited';
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role?: 'customer' | 'admin';
  avatar?: string;
}

export interface Category {
  id: string;
  name: string;
  image: string;
  productCount: number;
  slug: string;
}

export interface Review {
  id: number;
  userId: number;
  userName: string;
  rating: number;
  comment: string;
  date: string;
}

export interface Order {
  id: number;
  userId: number;
  userName?: string;
  userEmail?: string;
  items: OrderItem[];
  total: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'canceled';
  createdAt: string;
  trackingUpdatedAt?: string;
  trackingHistory?: Partial<Record<'pending' | 'processing' | 'shipped' | 'delivered' | 'canceled', string>>;
  shippingAddress: Address;
}

export interface AdminDashboard {
  stats: {
    users: number;
    products: number;
    orders: number;
    revenue: number;
  };
  recentOrders: Order[];
  recentUsers: User[];
  inventoryAlerts: Product[];
}

export interface OrderItem {
  productId: number;
  quantity: number;
  price: number;
  product?: Product | null;
}

export interface Address {
  fullName: string;
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'bot';
  content: string;
  timestamp: Date;
  products?: Product[];
}

export interface FilterState {
  category: string;
  minPrice: number;
  maxPrice: number;
  rating: number;
  sortBy: 'featured' | 'price-asc' | 'price-desc' | 'rating' | 'newest';
  searchQuery: string;
}

export interface ApiResponse<T> {
  data: T;
  success: boolean;
  message?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface RecommendationResponse {
  products: Product[];
  reason: string;
  type: 'collaborative' | 'content-based' | 'trending' | 'similar';
}
