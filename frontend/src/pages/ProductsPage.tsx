import React, { useEffect, useRef } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import ProductCard, { ProductCardSkeleton } from '../components/ProductCard';
import { useProducts } from '../hooks/useProducts';
import './ProductsPage.css';

const CATEGORIES = ['All', 'Electronics', 'Fashion', 'Beauty', 'Home', 'Sports'];
const SORT_OPTIONS = [
  { value: 'featured',   label: 'Featured' },
  { value: 'price-asc',  label: 'Price: Low → High' },
  { value: 'price-desc', label: 'Price: High → Low' },
  { value: 'rating',     label: 'Top Rated' },
  { value: 'newest',     label: 'Newest' },
];

function Stars({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="filter__stars">
      {[1,2,3,4,5].map((s) => (
        <button key={s} className={`filter__star ${s <= value ? 'filter__star--on' : ''}`} onClick={() => onChange(s === value ? 0 : s)}>★</button>
      ))}
      {value > 0 && <button className="filter__star-clear" onClick={() => onChange(0)}>✕</button>}
    </div>
  );
}

export default function ProductsPage() {
  const { filteredProducts, isLoading, filter, setFilter } = useProducts();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const contentRef = useRef<HTMLDivElement | null>(null);

  // Sync URL params to filter
  useEffect(() => {
    const cat    = searchParams.get('category');
    const search = searchParams.get('search');
    if (cat)    setFilter((f) => ({ ...f, category: cat }));
    if (search) setFilter((f) => ({ ...f, searchQuery: search }));
  }, [searchParams, setFilter]);

  useEffect(() => {
    if (location.pathname !== '/products' || !contentRef.current) return;

    const frame = window.requestAnimationFrame(() => {
      const top = contentRef.current!.getBoundingClientRect().top + window.scrollY - 96;
      window.scrollTo({ top, behavior: 'smooth' });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [location.key, location.pathname, searchParams]);

  const resetFilters = () =>
    setFilter({ category: 'All', minPrice: 0, maxPrice: 1000, rating: 0, sortBy: 'featured', searchQuery: '' });

  return (
    <div className="products-page">
      <div className="products-page__hero">
        <div className="container">
          <h1 className="products-page__title">
            {filter.category !== 'All' ? filter.category : 'All Products'}
          </h1>
          <p className="products-page__sub">
            {filteredProducts.length} product{filteredProducts.length !== 1 ? 's' : ''} found
          </p>
        </div>
      </div>

      <div className="container products-page__layout">
        {/* Sidebar Filters */}
        <aside className="sidebar">
          <div className="sidebar__header">
            <h3 className="sidebar__title">Filters</h3>
            <button className="sidebar__reset" onClick={resetFilters}>Reset All</button>
          </div>

          {/* Categories */}
          <div className="sidebar__section">
            <h4 className="sidebar__label">Category</h4>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                className={`sidebar__cat-btn ${filter.category === cat ? 'sidebar__cat-btn--active' : ''}`}
                onClick={() => setFilter((f) => ({ ...f, category: cat }))}
              >
                {cat}
                <span className="sidebar__cat-count">
                  {cat === 'All' ? filteredProducts.length : filteredProducts.filter(p => p.category === cat).length}
                </span>
              </button>
            ))}
          </div>

          {/* Price Range */}
          <div className="sidebar__section">
            <h4 className="sidebar__label">Price Range</h4>
            <div className="sidebar__price-vals">
              <span>${filter.minPrice}</span>
              <span>${filter.maxPrice}</span>
            </div>
            <input
              type="range" min={0} max={500}
              value={filter.maxPrice}
              onChange={(e) => setFilter((f) => ({ ...f, maxPrice: +e.target.value }))}
              className="sidebar__range"
            />
          </div>

          {/* Rating */}
          <div className="sidebar__section">
            <h4 className="sidebar__label">Minimum Rating</h4>
            <Stars value={filter.rating} onChange={(v) => setFilter((f) => ({ ...f, rating: v }))} />
          </div>

          {/* Availability */}
          <div className="sidebar__section">
            <h4 className="sidebar__label">Availability</h4>
            <label className="sidebar__check">
              <input type="checkbox" defaultChecked /> In Stock Only
            </label>
          </div>
        </aside>

        {/* Products Grid */}
        <div className="products-page__content" ref={contentRef}>
          {/* Sort bar */}
          <div className="products-page__sort-bar">
            <div className="products-page__search-wrap">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
              </svg>
              <input
                type="text"
                value={filter.searchQuery}
                onChange={(e) => setFilter((f) => ({ ...f, searchQuery: e.target.value }))}
                placeholder="Search products…"
                className="products-page__search"
              />
            </div>
            <div className="products-page__sort-wrap">
              <span className="products-page__sort-label">Sort:</span>
              <select
                value={filter.sortBy}
                onChange={(e) => setFilter((f) => ({ ...f, sortBy: e.target.value as any }))}
                className="products-page__sort"
              >
                {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>

          {/* Grid */}
          <div className="products-page__grid">
            {isLoading
              ? Array.from({ length: 9 }).map((_, i) => <ProductCardSkeleton key={i} />)
              : filteredProducts.length > 0
                ? filteredProducts.map((p, i) => <ProductCard key={p.id} product={p} delay={i * 40} />)
                : (
                  <div className="products-page__empty">
                    <span className="products-page__empty-icon">🔍</span>
                    <h3>No products found</h3>
                    <p>Try adjusting your filters or search terms</p>
                    <button className="btn btn-gold" onClick={resetFilters}>Clear Filters</button>
                  </div>
                )
            }
          </div>
        </div>
      </div>
    </div>
  );
}
