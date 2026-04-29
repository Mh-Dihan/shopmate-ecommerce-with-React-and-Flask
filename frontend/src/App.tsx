import React from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { CartProvider } from './context/CartContext';
import { AuthProvider } from './context/AuthContext';
import { WishlistProvider } from './context/WishlistContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Cart from './components/Cart';
import Chatbot from './components/Chatbot';
import HomePage from './pages/HomePage';
import ProductsPage from './pages/ProductsPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import LoginPage from './pages/LoginPage';
import OrdersPage from './pages/OrdersPage';
import WishlistPage from './pages/WishlistPage';
import OAuthCallbackPage from './pages/OAuthCallbackPage';
import AdminPage from './pages/AdminPage';

function ScrollToTop() {
  const location = useLocation();

  React.useEffect(() => {
    const isCategoryRoute =
      location.pathname === '/products' &&
      new URLSearchParams(location.search).has('category');

    if (isCategoryRoute) return;

    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location.pathname, location.search]);

  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AuthProvider>
        <WishlistProvider>
          <CartProvider>
            <Navbar />
            <Cart />
            <Chatbot />
            <main>
              <Routes>
                <Route path="/"               element={<HomePage />} />
                <Route path="/products"       element={<ProductsPage />} />
                <Route path="/products/:id"   element={<ProductDetailPage />} />
                <Route path="/cart"           element={<CartPage />} />
                <Route path="/checkout"       element={<CheckoutPage />} />
                <Route path="/login"          element={<LoginPage />} />
                <Route path="/auth/callback"  element={<OAuthCallbackPage />} />
                <Route path="/orders"         element={<OrdersPage />} />
                <Route path="/wishlist"       element={<WishlistPage />} />
                <Route path="/admin"          element={<AdminPage />} />
              </Routes>
            </main>
            <Footer />
          </CartProvider>
        </WishlistProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
