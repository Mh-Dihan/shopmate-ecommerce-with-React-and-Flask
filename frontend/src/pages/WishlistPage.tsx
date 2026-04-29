import React from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import TrackOrderGuideModal from '../components/TrackOrderGuideModal';
import { useWishlist } from '../context/WishlistContext';
import './WishlistPage.css';

export default function WishlistPage() {
  const { items, clearWishlist } = useWishlist();
  const [guideOpen, setGuideOpen] = React.useState(false);

  if (items.length === 0) {
    return (
      <div className="wishlistpage wishlistpage--empty container">
        <h1 className="wishlistpage__title">Wishlist</h1>
        <p className="wishlistpage__sub">You have not saved any products yet.</p>
        <Link to="/products" className="btn btn-gold">Browse Products</Link>
      </div>
    );
  }

  return (
    <div className="wishlistpage">
      <div className="container">
        <div className="wishlistpage__header">
          <div>
            <h1 className="wishlistpage__title">Wishlist</h1>
            <p className="wishlistpage__sub">{items.length} saved {items.length === 1 ? 'item' : 'items'}</p>
          </div>
          <div className="wishlistpage__actions">
            <button type="button" className="btn btn-outline" onClick={() => setGuideOpen(true)}>Track Order</button>
            <button className="btn btn-outline" onClick={clearWishlist}>Clear Wishlist</button>
          </div>
        </div>

        <div className="wishlistpage__grid">
          {items.map((product, index) => (
            <ProductCard key={product.id} product={product} delay={index * 60} />
          ))}
        </div>
      </div>
      <TrackOrderGuideModal open={guideOpen} onClose={() => setGuideOpen(false)} />
    </div>
  );
}
