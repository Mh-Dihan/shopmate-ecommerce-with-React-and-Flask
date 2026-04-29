import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { orderAPI } from '../services/api';
import { Address } from '../types';
import './CheckoutPage.css';

type Step = 'address' | 'payment' | 'confirm';

const EMPTY_ADDR: Address = { fullName: '', street: '', city: '', state: '', zipCode: '', country: '' };

export default function CheckoutPage() {
  const { items, total, clearCart } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('address');
  const [address, setAddress] = useState<Address>(EMPTY_ADDR);
  const [payment, setPayment] = useState({ cardNumber: '', expiry: '', cvv: '', name: '' });
  const [placing, setPlacing] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const shipping = total > 50 ? 0 : 9.99;
  const tax = total * 0.08;
  const grand = total + shipping + tax;

  const updateAddr = (k: keyof Address, v: string) => setAddress((a) => ({ ...a, [k]: v }));
  const updatePay  = (k: string, v: string) => setPayment((p) => ({ ...p, [k]: v }));

  const addrValid = Object.values(address).every((v) => v.trim().length > 0);
  const payValid  = payment.cardNumber.length >= 16 && payment.expiry && payment.cvv.length >= 3 && payment.name;

  const placeOrder = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    setPlacing(true);
    setError('');

    try {
      await orderAPI.create(
        items.map(({ product, quantity }) => ({
          productId: product.id,
          quantity,
        })),
        address
      );
      clearCart();
      setDone(true);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to place your order right now.');
    } finally {
      setPlacing(false);
    }
  };

  if (done) {
    return (
      <div className="checkout__success">
        <div className="checkout__success-icon">✓</div>
        <h1 className="checkout__success-title">Order Placed!</h1>
        <p className="checkout__success-sub">Thank you for shopping with ShopMate. Your order confirmation has been sent to your email.</p>
        <div className="checkout__success-actions">
          <Link to="/" className="btn btn-gold">Back to Home</Link>
          <Link to="/products" className="btn btn-outline">Continue Shopping</Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="checkout__empty">
        <h2>Your cart is empty</h2>
        <Link to="/products" className="btn btn-gold">Shop Now →</Link>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="checkout__empty">
        <h2>Sign in to complete your order</h2>
        <p className="checkout__success-sub">Your cart is ready. Sign in first so we can save and track the order.</p>
        <Link to="/login?redirect=/checkout" className="btn btn-gold">Sign In</Link>
      </div>
    );
  }

  const STEPS: Step[] = ['address', 'payment', 'confirm'];
  const stepIdx = STEPS.indexOf(step);

  return (
    <div className="checkout">
      <div className="container">
        <h1 className="checkout__title">Checkout</h1>

        {/* Step indicators */}
        <div className="checkout__steps">
          {[['address','Shipping'], ['payment','Payment'], ['confirm','Review']].map(([s, label], i) => (
            <div key={s} className={`checkout__step ${stepIdx >= i ? 'checkout__step--done' : ''} ${step === s ? 'checkout__step--active' : ''}`}>
              <div className="checkout__step-circle">{stepIdx > i ? '✓' : i + 1}</div>
              <span className="checkout__step-label">{label}</span>
              {i < 2 && <div className={`checkout__step-line ${stepIdx > i ? 'checkout__step-line--done' : ''}`} />}
            </div>
          ))}
        </div>

        <div className="checkout__layout">
          {/* Forms */}
          <div className="checkout__form-wrap">

            {/* ADDRESS */}
            {step === 'address' && (
              <div className="checkout__card">
                <h2 className="checkout__card-title">Shipping Address</h2>
                <div className="checkout__grid">
                  <div className="checkout__field checkout__field--full">
                    <label>Full Name</label>
                    <input value={address.fullName} onChange={(e) => updateAddr('fullName', e.target.value)} placeholder="John Doe" />
                  </div>
                  <div className="checkout__field checkout__field--full">
                    <label>Street Address</label>
                    <input value={address.street} onChange={(e) => updateAddr('street', e.target.value)} placeholder="123 Main Street" />
                  </div>
                  <div className="checkout__field">
                    <label>City</label>
                    <input value={address.city} onChange={(e) => updateAddr('city', e.target.value)} placeholder="New York" />
                  </div>
                  <div className="checkout__field">
                    <label>State</label>
                    <input value={address.state} onChange={(e) => updateAddr('state', e.target.value)} placeholder="NY" />
                  </div>
                  <div className="checkout__field">
                    <label>ZIP Code</label>
                    <input value={address.zipCode} onChange={(e) => updateAddr('zipCode', e.target.value)} placeholder="10001" />
                  </div>
                  <div className="checkout__field">
                    <label>Country</label>
                    <input value={address.country} onChange={(e) => updateAddr('country', e.target.value)} placeholder="United States" />
                  </div>
                </div>
                <button className="btn btn-gold checkout__next" disabled={!addrValid} onClick={() => setStep('payment')}>
                  Continue to Payment →
                </button>
              </div>
            )}

            {/* PAYMENT */}
            {step === 'payment' && (
              <div className="checkout__card">
                <h2 className="checkout__card-title">Payment Details</h2>
                <div className="checkout__card-icons">
                  {['VISA', 'MC', 'AMEX', 'PayPal'].map((c) => (
                    <span key={c} className="checkout__card-icon">{c}</span>
                  ))}
                </div>
                <div className="checkout__grid">
                  <div className="checkout__field checkout__field--full">
                    <label>Name on Card</label>
                    <input value={payment.name} onChange={(e) => updatePay('name', e.target.value)} placeholder="John Doe" />
                  </div>
                  <div className="checkout__field checkout__field--full">
                    <label>Card Number</label>
                    <input
                      value={payment.cardNumber}
                      onChange={(e) => updatePay('cardNumber', e.target.value.replace(/\D/g, '').slice(0, 16))}
                      placeholder="1234 5678 9012 3456"
                      maxLength={16}
                    />
                  </div>
                  <div className="checkout__field">
                    <label>Expiry Date</label>
                    <input value={payment.expiry} onChange={(e) => updatePay('expiry', e.target.value)} placeholder="MM/YY" maxLength={5} />
                  </div>
                  <div className="checkout__field">
                    <label>CVV</label>
                    <input value={payment.cvv} onChange={(e) => updatePay('cvv', e.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="123" maxLength={4} type="password" />
                  </div>
                </div>
                <div className="checkout__nav">
                  <button className="btn btn-outline checkout__back" onClick={() => setStep('address')}>← Back</button>
                  <button className="btn btn-gold checkout__next" disabled={!payValid} onClick={() => setStep('confirm')}>
                    Review Order →
                  </button>
                </div>
              </div>
            )}

            {/* CONFIRM */}
            {step === 'confirm' && (
              <div className="checkout__card">
                <h2 className="checkout__card-title">Review Your Order</h2>
                {error && <div className="checkout__error">{error}</div>}
                <div className="checkout__review-section">
                  <h4 className="checkout__review-label">Shipping To</h4>
                  <p className="checkout__review-text">{address.fullName}, {address.street}, {address.city}, {address.state} {address.zipCode}, {address.country}</p>
                </div>
                <div className="checkout__review-section">
                  <h4 className="checkout__review-label">Payment</h4>
                  <p className="checkout__review-text">Card ending in •••• {payment.cardNumber.slice(-4)}</p>
                </div>
                <div className="checkout__items-review">
                  {items.map(({ product, quantity }) => (
                    <div key={product.id} className="checkout__review-item">
                      <img src={product.image} alt={product.name} className="checkout__review-img" />
                      <span className="checkout__review-name">{product.name}</span>
                      <span className="checkout__review-qty">×{quantity}</span>
                      <span className="checkout__review-price">${(product.price * quantity).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
                <div className="checkout__nav">
                  <button className="btn btn-outline checkout__back" onClick={() => setStep('payment')}>← Back</button>
                  <button
                    className="btn btn-gold checkout__place"
                    onClick={placeOrder}
                    disabled={placing}
                  >
                    {placing ? 'Placing Order…' : `Place Order — $${grand.toFixed(2)}`}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Order Summary */}
          <div className="checkout__summary">
            <h3 className="checkout__summary-title">Order Summary</h3>
            <div className="checkout__summary-items">
              {items.map(({ product, quantity }) => (
                <div key={product.id} className="checkout__summary-item">
                  <img src={product.image} alt={product.name} className="checkout__summary-img" />
                  <span className="checkout__summary-name">{product.name}</span>
                  <span className="checkout__summary-qty">×{quantity}</span>
                  <span className="checkout__summary-price">${(product.price * quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>
            <div className="divider" />
            <div className="checkout__summary-rows">
              <div className="checkout__summary-row"><span>Subtotal</span><span>${total.toFixed(2)}</span></div>
              <div className="checkout__summary-row"><span>Shipping</span><span className={shipping === 0 ? 'checkout__free' : ''}>{shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`}</span></div>
              <div className="checkout__summary-row"><span>Tax (8%)</span><span>${tax.toFixed(2)}</span></div>
              <div className="divider" />
              <div className="checkout__summary-row checkout__summary-row--total"><span>Total</span><span>${grand.toFixed(2)}</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
