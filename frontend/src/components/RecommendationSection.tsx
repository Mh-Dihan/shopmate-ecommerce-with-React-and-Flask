import React from 'react';
import { useRecommendations } from '../hooks/useRecommendations';
import ProductCard, { ProductCardSkeleton } from './ProductCard';
import { useAuth } from '../context/AuthContext';
import './RecommendationSection.css';

export default function RecommendationSection() {
  const { user } = useAuth();
  const { products, reason, isLoading } = useRecommendations(user?.id);

  return (
    <section className="section recs">
      <div className="container">
        <div className="recs__header">
          <div>
            <span className="section-label">Personalised For You</span>
            <h2 className="section-title">Recommended Picks</h2>
            <span className="gold-bar" />
          </div>
          <div className="recs__badge">
            <span className="recs__badge-icon">✦</span>
            <span className="recs__badge-text">AI-Powered</span>
          </div>
        </div>

        {reason && !isLoading && (
          <p className="recs__reason">{reason}</p>
        )}

        <div className="recs__grid">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : products.map((p, i) => <ProductCard key={p.id} product={p} delay={i * 80} />)
          }
        </div>
      </div>
    </section>
  );
}
