import React, { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { Product } from '../types';
import { productAPI } from '../services/api';

interface WishlistCtx {
  items: Product[];
  itemCount: number;
  isInWishlist: (productId: number) => boolean;
  toggleWishlist: (product: Product) => void;
  clearWishlist: () => void;
}

const STORAGE_KEY = 'shoplux_wishlist';
const Ctx = createContext<WishlistCtx | undefined>(undefined);

function readInitialWishlist(): Product[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Product[]>(readInitialWishlist);

  useEffect(() => {
    let active = true;

    if (!items.length) return;

    productAPI.getAll()
      .then((response) => {
        if (!active) return;

        const liveProducts = new Map(response.data.map((product) => [product.id, product]));
        setItems((current) =>
          current.map((item) => {
            const live = liveProducts.get(item.id);
            if (!live) return item;
            return { ...item, ...live };
          })
        );
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [items.length]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const value = useMemo<WishlistCtx>(() => ({
    items,
    itemCount: items.length,
    isInWishlist: (productId: number) => items.some((item) => item.id === productId),
    toggleWishlist: (product: Product) => {
      setItems((current) =>
        current.some((item) => item.id === product.id)
          ? current.filter((item) => item.id !== product.id)
          : [...current, product]
      );
    },
    clearWishlist: () => setItems([]),
  }), [items]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useWishlist(): WishlistCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useWishlist must be inside WishlistProvider');
  return ctx;
}
