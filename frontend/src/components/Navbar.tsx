import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import SearchBar from './SearchBar';
import './Navbar.css';

export default function Navbar() {
  const { itemCount, toggleCart } = useCart();
  const { user, isAuthenticated, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const userRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close menus on route change
  useEffect(() => { setMobileOpen(false); setUserOpen(false); }, [location]);

  // Close user menu on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (userRef.current && !userRef.current.contains(e.target as Node)) setUserOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = async () => { await logout(); navigate('/'); };
  const isAdmin = user?.role === 'admin';

  const links = [
    { to: '/', label: 'Home' },
    { to: '/products', label: 'Shop All' },
    { to: '/products?category=Electronics', label: 'Electronics' },
    { to: '/products?category=Fashion', label: 'Fashion' },
    { to: '/products?category=Beauty', label: 'Beauty' },
  ];

  return (
    <>
      <nav className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}>
        <div className="navbar__inner container">
          {/* Logo */}
          <Link to="/" className="navbar__logo">
            <img src="/assets/images/logo.svg" alt="ShopMate" />
          </Link>

          {/* Desktop links */}
          <ul className="navbar__links">
            {links.map((l) => (
              <li key={l.to}>
                <Link
                  to={l.to}
                  className={`navbar__link ${location.pathname === l.to ? 'navbar__link--active' : ''}`}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>

          {/* Actions */}
          <div className="navbar__actions">
            <SearchBar />

            {/* Cart */}
            <button className="navbar__icon" onClick={toggleCart} aria-label="Open cart">
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/>
                <line x1="3" y1="6" x2="21" y2="6"/>
                <path d="M16 10a4 4 0 01-8 0"/>
              </svg>
              {itemCount > 0 && <span className="navbar__badge">{itemCount > 9 ? '9+' : itemCount}</span>}
            </button>

            {/* Auth */}
            {isAuthenticated ? (
              <div className="navbar__user" ref={userRef}>
                <button className="navbar__avatar" onClick={() => setUserOpen(!userOpen)}>
                  {user?.name?.charAt(0).toUpperCase()}
                </button>
                {userOpen && (
                  <div className="navbar__dropdown">
                    <div className="navbar__dropdown-header">
                      <span className="navbar__dropdown-name">{user?.name}</span>
                      <span className="navbar__dropdown-email">{user?.email}</span>
                    </div>
                    <div className="divider" />
                    {isAdmin && <Link to="/admin" className="navbar__dropdown-item">Admin Panel</Link>}
                    {!isAdmin && <Link to="/orders" className="navbar__dropdown-item">My Orders</Link>}
                    {!isAdmin && <Link to="/wishlist" className="navbar__dropdown-item">Wishlist</Link>}
                    <button className="navbar__dropdown-item navbar__dropdown-item--danger" onClick={handleLogout}>
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link to="/login" className="btn btn-outline navbar__login">Sign In</Link>
            )}

            {/* Hamburger */}
            <button
              className={`navbar__hamburger ${mobileOpen ? 'open' : ''}`}
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
            >
              <span /><span /><span />
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="navbar__mobile">
            <SearchBar className="navbar__mobile-search" />
            {links.map((l) => (
              <Link key={l.to} to={l.to} className="navbar__mobile-link">{l.label}</Link>
            ))}
            {isAdmin && (
              <Link to="/admin" className="navbar__mobile-link">Admin Panel</Link>
            )}
            {!isAdmin && isAuthenticated && (
              <>
                <Link to="/orders" className="navbar__mobile-link">My Orders</Link>
                <Link to="/wishlist" className="navbar__mobile-link">Wishlist</Link>
              </>
            )}
            {!isAuthenticated && (
              <Link to="/login" className="navbar__mobile-link navbar__mobile-link--gold">Sign In</Link>
            )}
          </div>
        )}
      </nav>
      {/* Spacer */}
      <div className="navbar__spacer" />
    </>
  );
}
