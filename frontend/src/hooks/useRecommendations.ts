import { useState, useEffect } from 'react';
import { Product } from '../types';
import { recommendationAPI } from '../services/api';
import { MOCK_PRODUCTS } from './useProducts';

interface UseRecsReturn {
  products: Product[];
  reason: string;
  isLoading: boolean;
}

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

export function useRecommendations(userId?: number): UseRecsReturn {
  const [products, setProducts] = useState<Product[]>([]);
  const [reason, setReason] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    recommendationAPI.getForUser(userId)
      .then((res) => { setProducts(res.products); setReason(res.reason); })
      .catch(() => {
        setProducts(shuffle(MOCK_PRODUCTS).slice(0, 4));
        setReason('Trending picks curated for you');
      })
      .finally(() => setIsLoading(false));
  }, [userId]);

  return { products, reason, isLoading };
}

export function useSimilarProducts(productId: number): UseRecsReturn {
  const [products, setProducts] = useState<Product[]>([]);
  const [reason, setReason] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    recommendationAPI.getSimilar(productId)
      .then((res) => { setProducts(res.products); setReason(res.reason); })
      .catch(() => {
        const current = MOCK_PRODUCTS.find((p) => p.id === productId);
        const similar = MOCK_PRODUCTS
          .filter((p) => p.id !== productId)
          .sort((a, b) => {
            // Sort by same category first
            const aCat = a.category === current?.category ? 1 : 0;
            const bCat = b.category === current?.category ? 1 : 0;
            return bCat - aCat;
          })
          .slice(0, 4);
        setProducts(similar);
        setReason('Customers also viewed');
      })
      .finally(() => setIsLoading(false));
  }, [productId]);

  return { products, reason, isLoading };
}
