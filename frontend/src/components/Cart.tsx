import React from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import './Cart.css';

export default function Cart() {
  const { items, isOpen, closeCart, removeItem, updateQuantity, total, itemCount } = useCart();

  if (!isOpen) return null;

  return (
    <>
      <div className="overlay" onClick={closeCart} />
      <aside className="cart">
        {/* Header */}
        <div className="cart__header">
          <div className="cart__title-wrap">
            <h2 className="cart__title">Your Cart</h2>
            {itemCount > 0 && <span className="cart__count">{itemCount} item{itemCount !== 1 ? 's' : ''}</span>}
          </div>
          <button className="cart__close" onClick={closeCart} aria-label="Close cart">✕</button>
        </div>

        {/* Items */}
        {items.length === 0 ? (
          <div className="cart__empty">
            <div className="cart__empty-icon">🛍</div>
            <p className="cart__empty-text">Your cart is empty</p>
            <p className="cart__empty-sub">Discover something you'll love</p>
            <button className="btn btn-gold" onClick={closeCart}>
              <Link to="/products" style={{ color: 'inherit' }}>Browse Products</Link>
            </button>
          </div>
        ) : (
          <>
            <div className="cart__items">
              {items.map(({ product, quantity }) => (
                <div key={product.id} className="cart__item">
                  <img src={product.image} alt={product.name} className="cart__item-img" />
                  <div className="cart__item-info">
                    <span className="cart__item-cat">{product.category}</span>
                    <h4 className="cart__item-name">{product.name}</h4>
                    <span className="cart__item-price">${(product.price * quantity).toFixed(2)}</span>
                  </div>
                  <div className="cart__item-actions">
                    <button className="cart__remove" onClick={() => removeItem(product.id)} aria-label="Remove">✕</button>
                    <div className="cart__qty">
                      <button className="cart__qty-btn" onClick={() => updateQuantity(product.id, quantity - 1)}>−</button>
                      <span className="cart__qty-val">{quantity}</span>
                      <button className="cart__qty-btn" onClick={() => updateQuantity(product.id, quantity + 1)}>+</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="cart__footer">
              <div className="cart__summary">
                <div className="cart__summary-row">
                  <span>Subtotal</span><span>${total.toFixed(2)}</span>
                </div>
                <div className="cart__summary-row">
                  <span>Shipping</span><span className="cart__free">Free</span>
                </div>
                <div className="divider" />
                <div className="cart__summary-row cart__summary-row--total">
                  <span>Total</span><span>${total.toFixed(2)}</span>
                </div>
              </div>
              <Link to="/checkout" className="btn btn-gold cart__checkout" onClick={closeCart}>
                Proceed to Checkout →
              </Link>
              <button className="btn btn-outline cart__continue" onClick={closeCart}>
                Continue Shopping
              </button>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
