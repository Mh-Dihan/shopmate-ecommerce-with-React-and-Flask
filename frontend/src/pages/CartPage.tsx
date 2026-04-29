import React from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import './CartPage.css';

export default function CartPage() {
  const { items, removeItem, updateQuantity, total, clearCart } = useCart();

  if (items.length === 0) {
    return (
      <div className="cartpage__empty">
        <div className="cartpage__empty-icon">🛍</div>
        <h2 className="cartpage__empty-title">Your cart is empty</h2>
        <p className="cartpage__empty-sub">Looks like you haven't added anything yet.</p>
        <Link to="/products" className="btn btn-gold">Start Shopping →</Link>
      </div>
    );
  }

  const shipping = total > 50 ? 0 : 9.99;
  const grandTotal = total + shipping;

  return (
    <div className="cartpage">
      <div className="container">
        <h1 className="cartpage__title">Shopping Cart</h1>
        <p className="cartpage__sub">{items.reduce((s, i) => s + i.quantity, 0)} items</p>

        <div className="cartpage__layout">
          {/* Items */}
          <div className="cartpage__items">
            <div className="cartpage__items-header">
              <button className="cartpage__clear" onClick={clearCart}>Clear All</button>
            </div>

            {items.map(({ product, quantity }) => (
              <div key={product.id} className="cartpage__item">
                <Link to={`/products/${product.id}`}>
                  <img src={product.image} alt={product.name} className="cartpage__item-img" />
                </Link>
                <div className="cartpage__item-info">
                  <span className="cartpage__item-cat">{product.category}</span>
                  <Link to={`/products/${product.id}`}>
                    <h3 className="cartpage__item-name">{product.name}</h3>
                  </Link>
                  <span className="cartpage__item-unit">${product.price.toFixed(2)} each</span>
                </div>
                <div className="cartpage__item-right">
                  <div className="cartpage__qty">
                    <button className="cartpage__qty-btn" onClick={() => updateQuantity(product.id, quantity - 1)}>−</button>
                    <span className="cartpage__qty-val">{quantity}</span>
                    <button className="cartpage__qty-btn" onClick={() => updateQuantity(product.id, quantity + 1)}>+</button>
                  </div>
                  <span className="cartpage__item-total">${(product.price * quantity).toFixed(2)}</span>
                  <button className="cartpage__remove" onClick={() => removeItem(product.id)} aria-label="Remove">🗑</button>
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          <div className="cartpage__summary">
            <h3 className="cartpage__summary-title">Order Summary</h3>

            <div className="cartpage__summary-rows">
              <div className="cartpage__summary-row">
                <span>Subtotal</span><span>${total.toFixed(2)}</span>
              </div>
              <div className="cartpage__summary-row">
                <span>Shipping</span>
                <span className={shipping === 0 ? 'cartpage__free' : ''}>
                  {shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`}
                </span>
              </div>
              <div className="cartpage__summary-row">
                <span>Tax (8%)</span><span>${(total * 0.08).toFixed(2)}</span>
              </div>
              <div className="divider" />
              <div className="cartpage__summary-row cartpage__summary-row--total">
                <span>Total</span><span>${(grandTotal + total * 0.08).toFixed(2)}</span>
              </div>
            </div>

            {shipping > 0 && (
              <div className="cartpage__shipping-note">
                Add ${(50 - total).toFixed(2)} more for free shipping!
              </div>
            )}

            <div className="cartpage__promo">
              <input type="text" placeholder="Promo code" className="cartpage__promo-input" />
              <button className="btn btn-outline cartpage__promo-btn">Apply</button>
            </div>

            <Link to="/checkout" className="btn btn-gold cartpage__checkout">
              Proceed to Checkout →
            </Link>
            <Link to="/products" className="btn btn-outline cartpage__continue">
              ← Continue Shopping
            </Link>

            <div className="cartpage__trust">
              {['🔒 Secure Checkout', '↩️ Free Returns', '🚚 Fast Delivery'].map((t) => (
                <span key={t} className="cartpage__trust-item">{t}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
