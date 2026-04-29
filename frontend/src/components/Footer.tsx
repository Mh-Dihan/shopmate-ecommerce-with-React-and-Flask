import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import TrackOrderGuideModal from './TrackOrderGuideModal';
import './Footer.css';

type SupportTopic = {
  title: string;
  body?: string[];
};

const SUPPORT_CONTENT: Record<string, SupportTopic> = {
  FAQ: {
    title: 'FAQ',
    body: [
      'Use your account to review orders, wishlist items, saved addresses, and checkout details in one place.',
      'For shipping, returns, sizing, or tracking help, open the matching support topic below for the fastest answer.',
    ],
  },
  'Track Order': {
    title: 'Track Order',
    body: [
      'Open the compact tracking guide to see each delivery stage. My Orders shows the live status of your order.',
    ],
  },
  Returns: {
    title: 'Returns',
    body: [
      'Returns are accepted within 30 days for unused items in original condition and packaging.',
      'Open My Orders and contact support with your order number if you need help starting a return.',
    ],
  },
  'Shipping Policy': {
    title: 'Shipping Policy',
    body: [
      'Orders are processed after payment confirmation and shipped based on stock availability.',
      'Delivery time varies by location, and promotional free-shipping offers can change during campaigns.',
    ],
  },
  'Contact Us': {
    title: 'Contact Us',
    body: [
      'Email support at support@shopmate.local for order, payment, account, or product issues.',
      'Include your order number and a short issue summary so support can respond faster.',
    ],
  },
  'Size Guide': {
    title: 'Size Guide',
    body: [
      'Check each fashion product page for fit notes, material details, and size guidance before ordering.',
      'If you are between sizes, choose the larger size for a looser fit unless the product notes say otherwise.',
    ],
  },
};

const SUPPORT_LINKS = Object.keys(SUPPORT_CONTENT) as Array<keyof typeof SUPPORT_CONTENT>;
const SHOP_LINKS = [
  { label: 'All Products', to: '/products' },
  { label: 'Electronics', to: '/products?category=Electronics' },
  { label: 'Fashion', to: '/products?category=Fashion' },
  { label: 'Beauty', to: '/products?category=Beauty' },
  { label: 'Home & Living', to: '/products?category=Home' },
  { label: 'Sports', to: '/products?category=Sports' },
];

export default function Footer() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [activeSupport, setActiveSupport] = useState<keyof typeof SUPPORT_CONTENT | null>(null);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) {
      setSubscribed(true);
      setEmail('');
    }
  };

  const activeTopic = activeSupport ? SUPPORT_CONTENT[activeSupport] : null;

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__top">
          <div className="footer__brand">
            <img src="/assets/images/logo.svg" alt="ShopMate" className="footer__logo" />
            <p className="footer__tagline">
              Curating premium products for discerning tastes. Experience luxury shopping, reimagined.
            </p>
            <div className="footer__socials">
              {['Instagram', 'Twitter', 'Pinterest', 'TikTok'].map((social) => (
                <a key={social} href="#!" className="footer__social" aria-label={social}>
                  {social[0]}
                </a>
              ))}
            </div>
          </div>

          <div className="footer__links-group">
            <h4 className="footer__heading">Shop</h4>
            <ul className="footer__links">
              {SHOP_LINKS.map((link) => (
                <li key={link.label}>
                  <Link to={link.to} className="footer__link">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer__links-group">
            <h4 className="footer__heading">Support</h4>
            <ul className="footer__links">
              {SUPPORT_LINKS.map((link) => (
                <li key={link}>
                  <button
                    type="button"
                    className="footer__link footer__link-button"
                    onClick={() => setActiveSupport(link)}
                  >
                    {link}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer__links-group">
            <h4 className="footer__heading">Company</h4>
            <ul className="footer__links">
              {['About Us', 'Careers', 'Press', 'Blog', 'Sustainability', 'Affiliates'].map((link) => (
                <li key={link}>
                  <a href="#!" className="footer__link">
                    {link}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer__newsletter">
            <h4 className="footer__heading">Stay in the Loop</h4>
            <p className="footer__newsletter-sub">Get exclusive deals and new arrivals in your inbox.</p>
            {subscribed ? (
              <div className="footer__subscribed">
                <span>&#10003;</span> You're subscribed!
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="footer__form">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email address"
                  className="footer__input"
                  required
                />
                <button type="submit" className="btn btn-gold footer__sub-btn">
                  Subscribe
                </button>
              </form>
            )}
            <div className="footer__trust">
              {['Free Shipping', '30-Day Returns', 'Secure Payment'].map((item) => (
                <span key={item} className="footer__trust-item">
                  &#10003; {item}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="footer__bottom">
          <span className="footer__copy">&copy; {new Date().getFullYear()} ShopMate. All rights reserved.</span>
          <div className="footer__legal">
            {['Privacy Policy', 'Terms of Service', 'Cookie Policy'].map((link) => (
              <a key={link} href="#!" className="footer__legal-link">
                {link}
              </a>
            ))}
          </div>
        </div>
      </div>

      {activeTopic && activeSupport !== 'Track Order' && (
        <div className="footer__support-overlay" onClick={() => setActiveSupport(null)}>
          <div
            className="footer__support-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="footer-support-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="footer__support-header">
              <div>
                <p className="footer__support-kicker">Support</p>
                <h3 id="footer-support-title" className="footer__support-title">
                  {activeTopic.title}
                </h3>
              </div>
              <button
                type="button"
                className="footer__support-close"
                aria-label="Close support dialog"
                onClick={() => setActiveSupport(null)}
              >
                x
              </button>
            </div>
            <div className="footer__support-body">
              {activeTopic.body?.map((paragraph) => (
                <p key={paragraph} className="footer__support-text">
                  {paragraph}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}

      <TrackOrderGuideModal open={activeSupport === 'Track Order'} onClose={() => setActiveSupport(null)} />
    </footer>
  );
}
