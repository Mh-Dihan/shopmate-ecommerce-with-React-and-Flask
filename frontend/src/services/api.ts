import axios, { AxiosInstance } from 'axios';
import { ApiResponse, Product, RecommendationResponse, Order, Address, User, AdminDashboard } from '../types';

const BASE_URL = process.env.REACT_APP_API_URL || '/api';
export const OAUTH_BASE_URL = BASE_URL.replace(/\/api\/?$/, '');

const client: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('auth_token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ── Products ──────────────────────────────────────────────────
export const productAPI = {
  getAll: (params?: object): Promise<ApiResponse<Product[]>> =>
    client.get('/products', { params }).then((r) => r.data),
  getById: (id: number): Promise<ApiResponse<Product>> =>
    client.get(`/products/${id}`).then((r) => r.data),
  search: (q: string): Promise<ApiResponse<Product[]>> =>
    client.get('/products/search', { params: { q } }).then((r) => r.data),
  getCategories: (): Promise<ApiResponse<string[]>> =>
    client.get('/products/categories').then((r) => r.data),
};

// ── Recommendations ───────────────────────────────────────────
export const recommendationAPI = {
  getForUser: (userId?: number): Promise<RecommendationResponse> =>
    client.get('/recommendations', { params: { user_id: userId } }).then((r) => r.data),
  getSimilar: (productId: number): Promise<RecommendationResponse> =>
    client.get(`/recommendations/similar/${productId}`).then((r) => r.data),
  getTrending: (): Promise<RecommendationResponse> =>
    client.get('/recommendations/trending').then((r) => r.data),
  trackView: (productId: number): Promise<void> =>
    client.post('/recommendations/track', { product_id: productId, event: 'view' }).then(() => {}),
};

// ── Auth ──────────────────────────────────────────────────────
export const authAPI = {
  login: (email: string, password: string) =>
    client.post('/auth/login', { email, password }).then((r) => r.data),
  register: (name: string, email: string, password: string) =>
    client.post('/auth/register', { name, email, password }).then((r) => r.data),
  resetPassword: (email: string, password: string) =>
    client.post('/auth/reset-password', { email, password }).then((r) => r.data),
  socialLogin: (provider: 'google' | 'apple' | 'facebook') =>
    client.post('/auth/social-login', { provider }).then((r) => r.data),
  logout: () =>
    client.post('/auth/logout').then(() => localStorage.removeItem('auth_token')),
  getProfile: () =>
    client.get('/auth/me').then((r) => r.data),
};

// ── Orders ────────────────────────────────────────────────────
export const orderAPI = {
  create: (items: { productId: number; quantity: number }[], address: Address): Promise<ApiResponse<Order>> =>
    client.post('/orders', { items, address }).then((r) => r.data),
  getAll: (): Promise<ApiResponse<Order[]>> =>
    client.get('/orders').then((r) => r.data),
  getById: (id: number): Promise<ApiResponse<Order>> =>
    client.get(`/orders/${id}`).then((r) => r.data),
};

export const adminAPI = {
  getDashboard: (): Promise<ApiResponse<AdminDashboard>> =>
    client.get('/admin/dashboard').then((r) => r.data),
  getUsers: (): Promise<ApiResponse<User[]>> =>
    client.get('/admin/users').then((r) => r.data),
  getProducts: (): Promise<ApiResponse<Product[]>> =>
    client.get('/admin/products').then((r) => r.data),
  uploadProductImage: (file: File): Promise<ApiResponse<{ url: string }>> => {
    const formData = new FormData();
    formData.append('image', file);
    return client.post('/admin/uploads/product-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data);
  },
  createProduct: (payload: {
    name: string;
    price: number;
    originalPrice?: number | null;
    category: string;
    description: string;
    image: string;
    tags?: string[] | string;
    inStock?: boolean;
    badge?: Product['badge'] | '';
  }) => client.post('/admin/products', payload).then((r) => r.data),
  updateProduct: (id: number, payload: Partial<Pick<Product, 'price' | 'originalPrice' | 'badge' | 'inStock' | 'image'>>) =>
    client.patch(`/admin/products/${id}`, payload).then((r) => r.data),
  deleteProduct: (id: number) =>
    client.delete(`/admin/products/${id}`).then((r) => r.data),
  getOrders: (): Promise<ApiResponse<Order[]>> =>
    client.get('/admin/orders').then((r) => r.data),
  updateOrder: (id: number, status: Order['status'], trackingUpdatedAt?: string) =>
    client.patch(`/admin/orders/${id}`, { status, trackingUpdatedAt }).then((r) => r.data),
};

// ── Chatbot ───────────────────────────────────────────────────
export const chatbotAPI = {
  sendMessage: (message: string, sessionId: string) =>
    client.post('/chatbot/message', { message, session_id: sessionId }).then((r) => r.data),
};

export default client;
