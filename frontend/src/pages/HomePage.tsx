import React from 'react';
import { Link } from 'react-router-dom';
import HeroBanner from '../components/HeroBanner';
import CategoryGrid from '../components/CategoryGrid';
import ProductCard, { ProductCardSkeleton } from '../components/ProductCard';
import RecommendationSection from '../components/RecommendationSection';
import { useProducts } from '../hooks/useProducts';
import './HomePage.css';

const PERKS = [
  { icon: 'Ship', title: 'Free Shipping', desc: 'On all orders over $50' },
  { icon: 'Easy', title: '30-Day Returns', desc: 'Hassle-free return policy' },
  { icon: 'Safe', title: 'Secure Payment', desc: '256-bit SSL encryption' },
  { icon: 'Best', title: 'Quality Assured', desc: 'Curated premium products' },
];

export default function HomePage() {
  const { products, filteredProducts, isLoading } = useProducts();
  const featured = filteredProducts.slice(0, 8);

  return (
    <div className="home">
      <HeroBanner />

      <div className="home__perks">
        <div className="container home__perks-inner">
          {PERKS.map((p) => (
            <div key={p.title} className="home__perk">
              <span className="home__perk-icon">{p.icon}</span>
              <div>
                <span className="home__perk-title">{p.title}</span>
                <span className="home__perk-desc">{p.desc}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <CategoryGrid products={products} />

      <section className="section home__featured">
        <div className="container">
          <div className="home__featured-header">
            <div>
              <span className="section-label">Hand-Picked</span>
              <h2 className="section-title">Featured Products</h2>
              <span className="gold-bar" />
            </div>
            <Link to="/products" className="btn btn-outline home__view-all">
              View All Products -&gt;
            </Link>
          </div>

          <div className="home__products-grid">
            {isLoading
              ? Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)
              : featured.map((p, i) => <ProductCard key={p.id} product={p} delay={i * 60} />)}
          </div>
        </div>
      </section>

      <section className="home__promo">
        <div className="container home__promo-inner">
          <div className="home__promo-content">
            <span className="section-label" style={{ color: 'var(--gold-light)' }}>
              Limited Time
            </span>
            <h2 className="home__promo-title">Up to 40% Off</h2>
            <p className="home__promo-sub">On selected Fashion & Beauty items. Offer ends Sunday.</p>
            <Link to="/products?badge=Sale" className="btn home__promo-btn">
              Shop the Sale -&gt;
            </Link>
          </div>
        </div>
      </section>

      <RecommendationSection />

      <section className="section home__trust">
        <div className="container home__trust-inner">
          <div className="home__trust-text">
            <span className="section-label">Why ShopMate</span>
            <h2 className="section-title">Trusted by 50,000+ Shoppers</h2>
            <span className="gold-bar" />
            <p className="home__trust-desc">
              We handpick every product to ensure premium quality. From artisan crafts to
              cutting-edge technology, your satisfaction is our obsession.
            </p>
            <Link to="/products" className="btn btn-gold">
              Start Shopping -&gt;
            </Link>
          </div>
          <div className="home__trust-stats">
            {[
              { val: '50K+', label: 'Happy Customers' },
              { val: '4.9', label: 'Average Rating' },
              { val: '12K+', label: 'Products Listed' },
              { val: '99%', label: 'On-Time Delivery' },
            ].map(({ val, label }) => (
              <div key={label} className="home__trust-stat">
                <span className="home__trust-val">{val}</span>
                <span className="home__trust-label">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
