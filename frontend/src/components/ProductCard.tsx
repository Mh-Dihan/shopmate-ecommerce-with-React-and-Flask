import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Product } from '../types';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import './ProductCard.css';

interface Props {
  product: Product;
  delay?: number;
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className="stars">
      {[1, 2, 3, 4, 5].map((s) => (
        <span key={s} style={{ opacity: s <= Math.round(rating) ? 1 : 0.25 }}>
          *
        </span>
      ))}
    </span>
  );
}

export default function ProductCard({ product, delay = 0 }: Props) {
  const { addItem, openCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const [added, setAdded] = useState(false);
  const wishlist = isInWishlist(product.id);

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!product.inStock) return;
    addItem(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
    openCart();
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    toggleWishlist(product);
  };

  const discount = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : null;

  return (
    <Link
      to={`/products/${product.id}`}
      className="product-card"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="product-card__img-wrap">
        <img src={product.image} alt={product.name} className="product-card__img" loading="lazy" referrerPolicy="no-referrer" />

        <div className="product-card__badges">
          {product.badge && <span className={`badge badge-${product.badge}`}>{product.badge}</span>}
          {discount && <span className="badge badge-Sale">-{discount}%</span>}
        </div>

        <button
          className={`product-card__wishlist ${wishlist ? 'active' : ''}`}
          onClick={handleWishlist}
          aria-label="Add to wishlist"
        >
          {wishlist ? 'Saved' : 'Save'}
        </button>

        {!product.inStock && <div className="product-card__oos">Out of Stock</div>}

        <button
          className={`product-card__add ${added ? 'product-card__add--done' : ''}`}
          onClick={handleAdd}
          disabled={!product.inStock}
        >
          {added ? 'Added' : 'Add to Cart'}
        </button>
      </div>

      <div className="product-card__info">
        <span className="product-card__category">{product.category}</span>
        <h3 className="product-card__name">{product.name}</h3>
        <div className="product-card__meta">
          <Stars rating={product.rating} />
          <span className="product-card__reviews">({product.reviewCount})</span>
        </div>
        <div className="product-card__pricing">
          <span className="product-card__price">${product.price.toFixed(2)}</span>
          {product.originalPrice && (
            <span className="product-card__original">${product.originalPrice.toFixed(2)}</span>
          )}
        </div>
      </div>
    </Link>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="product-card product-card--skeleton">
      <div className="product-card__img-wrap skeleton" style={{ height: 280 }} />
      <div className="product-card__info">
        <div className="skeleton" style={{ height: 12, width: '40%', marginBottom: 8 }} />
        <div className="skeleton" style={{ height: 18, width: '80%', marginBottom: 6 }} />
        <div className="skeleton" style={{ height: 12, width: '60%', marginBottom: 12 }} />
        <div className="skeleton" style={{ height: 20, width: '35%' }} />
      </div>
    </div>
  );
}
