import React from 'react';
import { Link } from 'react-router-dom';
import { Product } from '../types';
import './CategoryGrid.css';

const CATEGORIES = [
  { name: 'Electronics', slug: 'Electronics', image: '/assets/images/Electronics.jpg', color: '#60A5FA' },
  { name: 'Fashion', slug: 'Fashion', image: '/assets/images/FashionBanner.jpg', color: '#C084FC' },
  { name: 'Home & Living', slug: 'Home', image: '/assets/images/Home-livingBanner.jpg', color: '#4ADE80' },
  { name: 'Sports', slug: 'Sports', image: '/assets/images/SportsBanner.jpg', color: '#FB923C' },
  { name: 'Beauty', slug: 'Beauty', image: '/assets/images/BeautyBanner.jpg', color: '#F472B6' },
];

export default function CategoryGrid({ products }: { products: Product[] }) {
  const categoryCounts = products.reduce<Record<string, number>>((acc, product) => {
    acc[product.category] = (acc[product.category] || 0) + 1;
    return acc;
  }, {});

  const getCountLabel = (slug: string) => {
    const count = categoryCounts[slug] || 0;
    return `${count} ${count === 1 ? 'product' : 'products'}`;
  };

  return (
    <section className="section catgrid">
      <div className="container">
        <span className="section-label">Browse by</span>
        <h2 className="section-title">Shop by Category</h2>
        <span className="gold-bar" />

        <div className="catgrid__grid">
          <Link
            to={`/products?category=${CATEGORIES[0].slug}`}
            className="catgrid__card catgrid__card--featured"
            style={{ '--cat-color': CATEGORIES[0].color } as React.CSSProperties}
          >
            <img src={CATEGORIES[0].image} alt={CATEGORIES[0].name} className="catgrid__img" />
            <div className="catgrid__overlay">
              <span className="catgrid__count">{getCountLabel(CATEGORIES[0].slug)}</span>
              <h3 className="catgrid__name">{CATEGORIES[0].name}</h3>
              <span className="catgrid__arrow">Shop -&gt;</span>
            </div>
          </Link>

          <div className="catgrid__rest">
            {CATEGORIES.slice(1).map((cat) => (
              <Link
                key={cat.slug}
                to={`/products?category=${cat.slug}`}
                className="catgrid__card"
                style={{ '--cat-color': cat.color } as React.CSSProperties}
              >
                <img src={cat.image} alt={cat.name} className="catgrid__img" />
                <div className="catgrid__overlay">
                  <span className="catgrid__count">{getCountLabel(cat.slug)}</span>
                  <h3 className="catgrid__name">{cat.name}</h3>
                  <span className="catgrid__arrow">Shop -&gt;</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
