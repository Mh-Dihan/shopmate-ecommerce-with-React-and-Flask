import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Product, Review } from '../types';
import { MOCK_PRODUCTS } from '../hooks/useProducts';
import { useSimilarProducts } from '../hooks/useRecommendations';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { productAPI } from '../services/api';
import ProductCard from '../components/ProductCard';
import './ProductDetailPage.css';

const PRODUCT_REVIEWS: Record<number, Review[]> = {
  1: [
    { id: 101, userId: 1, userName: 'Daniel R.', rating: 5, comment: 'The case finishing looks premium in person and the clasp feels secure. I have worn it daily for three weeks without any issue.', date: '2026-02-11' },
    { id: 102, userId: 2, userName: 'Mira S.', rating: 5, comment: 'Very balanced size on the wrist and the sapphire crystal still looks flawless. Packaging also felt gift-ready.', date: '2026-01-28' },
    { id: 103, userId: 3, userName: 'Omar H.', rating: 4, comment: 'Elegant watch and accurate timekeeping so far. I only wish the strap had one extra adjustment hole.', date: '2025-12-19' },
  ],
  2: [
    { id: 201, userId: 4, userName: 'Ayesha N.', rating: 5, comment: 'Comfortable from the first wear and much lighter than I expected. Great for walking and light gym sessions.', date: '2026-03-04' },
    { id: 202, userId: 5, userName: 'Liam C.', rating: 4, comment: 'Cushioning is good and the upper breathes well. The fit is slightly snug, so half a size up worked better for me.', date: '2026-02-16' },
    { id: 203, userId: 6, userName: 'Ritu P.', rating: 5, comment: 'The sole has solid grip and the color looks exactly like the photos. Good value for everyday wear.', date: '2026-01-08' },
  ],
  3: [
    { id: 301, userId: 7, userName: 'Noah T.', rating: 5, comment: 'Used it on a weekend trip and the straps stayed comfortable even when fully packed. The laptop sleeve is better padded than expected.', date: '2026-02-09' },
    { id: 302, userId: 8, userName: 'Farah J.', rating: 4, comment: 'Smart layout and easy to organize. The water bottle pockets are tight at first but loosen up after use.', date: '2026-01-14' },
    { id: 303, userId: 9, userName: 'Sabbir M.', rating: 5, comment: 'Looks clean, carries well, and feels sturdy for the price. Good option for travel and office use together.', date: '2025-12-30' },
  ],
  4: [
    { id: 401, userId: 10, userName: 'Nadia F.', rating: 5, comment: 'The rose note is rich without becoming too powdery. It lasts well into the evening on skin and longer on fabric.', date: '2026-03-02' },
    { id: 402, userId: 11, userName: 'Hassan K.', rating: 5, comment: 'Bought this as a gift and the presentation was excellent. The scent opens floral and settles into a softer woody finish.', date: '2026-02-07' },
    { id: 403, userId: 12, userName: 'Tania G.', rating: 4, comment: 'Beautiful fragrance with very good longevity. I expected slightly more projection in the first hour.', date: '2025-12-22' },
  ],
  5: [
    { id: 501, userId: 13, userName: 'Elina W.', rating: 5, comment: 'Shine is tasteful and not overly yellow. I wore them all day and they stayed comfortable.', date: '2026-02-18' },
    { id: 502, userId: 14, userName: 'Rafi A.', rating: 4, comment: 'Nicely finished hoops with a secure latch. Slightly lighter than solid gold, but they still look polished.', date: '2026-01-21' },
    { id: 503, userId: 15, userName: 'Puja D.', rating: 5, comment: 'Exactly the size I wanted for daily wear. They match both casual and formal outfits easily.', date: '2025-12-12' },
  ],
  6: [
    { id: 601, userId: 16, userName: 'Marcus B.', rating: 4, comment: 'Lenses cut glare well while driving and the frame feels flexible. The included case is a nice extra.', date: '2026-02-26' },
    { id: 602, userId: 17, userName: 'Jerin L.', rating: 5, comment: 'Good clarity and surprisingly comfortable nose pads. I have used them on two beach trips already.', date: '2026-01-10' },
    { id: 603, userId: 18, userName: 'Khalid S.', rating: 4, comment: 'Classic shape and solid UV protection. Slightly oversized on a narrow face, but still wearable.', date: '2025-11-29' },
  ],
  7: [
    { id: 701, userId: 19, userName: 'Tasmia R.', rating: 5, comment: 'The fabric weight feels premium and the brushed interior is very soft. It keeps shape after washing too.', date: '2026-03-08' },
    { id: 702, userId: 20, userName: 'Ibrahim Q.', rating: 5, comment: 'Relaxed fit without looking sloppy. I ordered my usual size and got the oversized look I wanted.', date: '2026-02-05' },
    { id: 703, userId: 21, userName: 'Neha V.', rating: 4, comment: 'Comfort level is excellent and the cuffs stay neat. The hood drawstrings are longer than I prefer.', date: '2025-12-27' },
  ],
  8: [
    { id: 801, userId: 22, userName: 'Sami U.', rating: 5, comment: 'Leather feels smooth and the wallet stays slim even with several cards inside. Stitching is clean throughout.', date: '2026-02-14' },
    { id: 802, userId: 23, userName: 'Jade M.', rating: 4, comment: 'Good everyday wallet with useful compartment layout. It needed a few days to soften up properly.', date: '2026-01-06' },
    { id: 803, userId: 24, userName: 'Parvez H.', rating: 5, comment: 'Compact, sharp looking, and the RFID feature gives extra peace of mind. Nice gift item.', date: '2025-12-03' },
  ],
  9: [
    { id: 901, userId: 25, userName: 'Anika S.', rating: 5, comment: 'The glaze color is even better in natural light and the pot feels substantial. Great size for a small fern.', date: '2026-03-06' },
    { id: 902, userId: 26, userName: 'Ryan E.', rating: 4, comment: 'Looks handmade in a good way and the bamboo tray fits well. Drainage works as expected.', date: '2026-01-18' },
    { id: 903, userId: 27, userName: 'Moumita B.', rating: 5, comment: 'This added a clean accent to my shelf right away. No chips or glaze flaws on arrival.', date: '2025-11-24' },
  ],
  10: [
    { id: 1001, userId: 28, userName: 'Lara C.', rating: 5, comment: 'The color payoff is strong in one swipe and it fades evenly. Comfortable matte formula for daily wear.', date: '2026-02-28' },
    { id: 1002, userId: 29, userName: 'Samia T.', rating: 4, comment: 'Good pigment and not too drying if I prep with balm first. I would buy another shade from this line.', date: '2026-01-31' },
    { id: 1003, userId: 30, userName: 'Hridoy N.', rating: 4, comment: 'Stayed in place through coffee and a light meal. Reapplication after lunch gave the best finish.', date: '2025-12-09' },
  ],
  11: [
    { id: 1101, userId: 31, userName: 'Zara K.', rating: 4, comment: 'The denim has a nice stretch and the wash looks clean. I am waiting for my size to come back in stock.', date: '2026-02-03' },
    { id: 1102, userId: 32, userName: 'Tahmid R.', rating: 5, comment: 'Good taper, comfortable waist, and the fabric feels durable. Easy pair for everyday rotation.', date: '2026-01-13' },
    { id: 1103, userId: 33, userName: 'Olivia P.', rating: 4, comment: 'Fit is close through the thigh but not restrictive. Length was perfect without hemming for me.', date: '2025-11-18' },
  ],
  12: [
    { id: 1201, userId: 34, userName: 'Fahim A.', rating: 5, comment: 'The walnut finish looks warm and expensive. Frames arrived well packed with no scratches.', date: '2026-02-20' },
    { id: 1202, userId: 35, userName: 'Raisa M.', rating: 4, comment: 'Easy to style on a gallery wall and the sizes are practical. Back panels were a little stiff at first.', date: '2026-01-11' },
    { id: 1203, userId: 36, userName: 'Ben D.', rating: 5, comment: 'Solid wood feel and clean corners. They lifted the look of our hallway photos immediately.', date: '2025-12-05' },
  ],
};

function Stars({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'lg' }) {
  return (
    <span className={`stars stars--${size}`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span key={star} style={{ opacity: star <= Math.round(rating) ? 1 : 0.25 }}>*</span>
      ))}
    </span>
  );
}

export default function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState<'desc' | 'reviews' | 'shipping'>('desc');
  const [added, setAdded] = useState(false);
  const { addItem, openCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { products: similar } = useSimilarProducts(Number(id));

  useEffect(() => {
    let active = true;
    setLoading(true);

    productAPI.getById(Number(id))
      .then((res) => {
        if (active) setProduct(res.data);
      })
      .catch(() => {
        if (!active) return;
        const found = MOCK_PRODUCTS.find((row) => row.id === Number(id));
        setProduct(found || null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    window.scrollTo(0, 0);

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="detail__not-found">
        <h2>Loading product...</h2>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="detail__not-found">
        <h2>Product not found</h2>
        <Link to="/products" className="btn btn-gold">Back to Shop</Link>
      </div>
    );
  }

  const reviews = PRODUCT_REVIEWS[product.id] || [];

  const handleAdd = () => {
    for (let i = 0; i < qty; i += 1) addItem(product);
    setAdded(true);
    openCart();
    setTimeout(() => setAdded(false), 2000);
  };

  const discount = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : null;

  return (
    <div className="detail">
      <div className="container">
        <nav className="detail__breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <Link to="/products">Shop</Link>
          <span>/</span>
          <Link to={`/products?category=${product.category}`}>{product.category}</Link>
          <span>/</span>
          <span className="detail__breadcrumb-current">{product.name}</span>
        </nav>

        <div className="detail__main">
          <div className="detail__img-wrap">
            {product.badge && <span className={`badge badge-${product.badge} detail__badge`}>{product.badge}</span>}
            <img src={product.image} alt={product.name} className="detail__img" referrerPolicy="no-referrer" />
            {!product.inStock && <div className="detail__oos">Out of Stock</div>}
          </div>

          <div className="detail__info">
            <span className="detail__category">{product.category}</span>
            <h1 className="detail__name">{product.name}</h1>

            <div className="detail__rating">
              <Stars rating={product.rating} size="lg" />
              <span className="detail__rating-val">{product.rating}</span>
              <span className="detail__rating-count">({product.reviewCount} reviews)</span>
            </div>

            <div className="detail__pricing">
              <span className="detail__price">${product.price.toFixed(2)}</span>
              {product.originalPrice && (
                <>
                  <span className="detail__original">${product.originalPrice.toFixed(2)}</span>
                  <span className="detail__discount badge badge-Sale">-{discount}%</span>
                </>
              )}
            </div>

            <p className="detail__desc">{product.description}</p>

            <div className="detail__tags">
              {product.tags.map((tag) => (
                <span key={tag} className="detail__tag">#{tag}</span>
              ))}
            </div>

            <div className="detail__purchase">
              <div className="detail__qty">
                <button className="detail__qty-btn" onClick={() => setQty(Math.max(1, qty - 1))}>-</button>
                <span className="detail__qty-val">{qty}</span>
                <button className="detail__qty-btn" onClick={() => setQty(qty + 1)}>+</button>
              </div>
              <button
                className={`btn btn-gold detail__add ${added ? 'detail__add--done' : ''}`}
                onClick={handleAdd}
                disabled={!product.inStock}
              >
                {added ? 'Added to Cart' : product.inStock ? 'Add to Cart' : 'Out of Stock'}
              </button>
              <button className="btn btn-outline detail__wish" onClick={() => toggleWishlist(product)}>
                {isInWishlist(product.id) ? 'Saved' : 'Save'}
              </button>
            </div>

            <div className="detail__perks">
              {['Free Shipping', '30-Day Returns', 'Secure Checkout'].map((text) => (
                <span key={text} className="detail__perk">{text}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="detail__tabs">
          <div className="detail__tab-nav">
            {(['desc', 'reviews', 'shipping'] as const).map((section) => (
              <button
                key={section}
                className={`detail__tab-btn ${tab === section ? 'detail__tab-btn--active' : ''}`}
                onClick={() => setTab(section)}
              >
                {section === 'desc' ? 'Description' : section === 'reviews' ? `Reviews (${reviews.length})` : 'Shipping'}
              </button>
            ))}
          </div>

          <div className="detail__tab-content">
            {tab === 'desc' && (
              <p className="detail__tab-text">
                {product.description} This piece is selected for dependable materials, consistent finish quality, and day-to-day usability.
              </p>
            )}

            {tab === 'reviews' && (
              <div className="detail__reviews">
                {reviews.map((review) => (
                  <div key={review.id} className="detail__review">
                    <div className="detail__review-header">
                      <span className="detail__review-name">{review.userName}</span>
                      <Stars rating={review.rating} />
                      <span className="detail__review-date">{review.date}</span>
                    </div>
                    <p className="detail__review-text">{review.comment}</p>
                  </div>
                ))}
              </div>
            )}

            {tab === 'shipping' && (
              <div className="detail__tab-text">
                <strong>Standard Shipping</strong> (3-7 business days) on qualifying orders.<br /><br />
                <strong>Express Shipping</strong> (1-2 business days) available at checkout.<br /><br />
                <strong>Returns:</strong> 30-day returns for unused items in original packaging.
              </div>
            )}
          </div>
        </div>

        {similar.length > 0 && (
          <section className="detail__similar">
            <span className="section-label">You May Also Like</span>
            <h2 className="section-title">Similar Products</h2>
            <span className="gold-bar" />
            <div className="detail__similar-grid">
              {similar.map((item, index) => <ProductCard key={item.id} product={item} delay={index * 80} />)}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
