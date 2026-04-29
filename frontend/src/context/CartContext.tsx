import React, { createContext, useContext, useReducer, useCallback, ReactNode } from 'react';
import { CartItem, Product } from '../types';

interface CartState { items: CartItem[]; isOpen: boolean; }

type Action =
  | { type: 'ADD'; product: Product }
  | { type: 'REMOVE'; id: number }
  | { type: 'UPDATE'; id: number; qty: number }
  | { type: 'CLEAR' }
  | { type: 'TOGGLE' }
  | { type: 'OPEN' }
  | { type: 'CLOSE' };

interface CartCtx {
  items: CartItem[];
  isOpen: boolean;
  itemCount: number;
  total: number;
  addItem: (p: Product) => void;
  removeItem: (id: number) => void;
  updateQuantity: (id: number, qty: number) => void;
  clearCart: () => void;
  toggleCart: () => void;
  openCart: () => void;
  closeCart: () => void;
}

const Ctx = createContext<CartCtx | undefined>(undefined);

function reducer(state: CartState, action: Action): CartState {
  switch (action.type) {
    case 'ADD': {
      const idx = state.items.findIndex((i) => i.product.id === action.product.id);
      if (idx >= 0) {
        const items = [...state.items];
        items[idx] = { ...items[idx], quantity: items[idx].quantity + 1 };
        return { ...state, items };
      }
      return { ...state, items: [...state.items, { product: action.product, quantity: 1 }] };
    }
    case 'REMOVE':
      return { ...state, items: state.items.filter((i) => i.product.id !== action.id) };
    case 'UPDATE':
      if (action.qty <= 0)
        return { ...state, items: state.items.filter((i) => i.product.id !== action.id) };
      return {
        ...state,
        items: state.items.map((i) =>
          i.product.id === action.id ? { ...i, quantity: action.qty } : i
        ),
      };
    case 'CLEAR': return { ...state, items: [] };
    case 'TOGGLE': return { ...state, isOpen: !state.isOpen };
    case 'OPEN': return { ...state, isOpen: true };
    case 'CLOSE': return { ...state, isOpen: false };
    default: return state;
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { items: [], isOpen: false });

  const addItem = useCallback((p: Product) => dispatch({ type: 'ADD', product: p }), []);
  const removeItem = useCallback((id: number) => dispatch({ type: 'REMOVE', id }), []);
  const updateQuantity = useCallback((id: number, qty: number) => dispatch({ type: 'UPDATE', id, qty }), []);
  const clearCart = useCallback(() => dispatch({ type: 'CLEAR' }), []);
  const toggleCart = useCallback(() => dispatch({ type: 'TOGGLE' }), []);
  const openCart = useCallback(() => dispatch({ type: 'OPEN' }), []);
  const closeCart = useCallback(() => dispatch({ type: 'CLOSE' }), []);

  const itemCount = state.items.reduce((s, i) => s + i.quantity, 0);
  const total = state.items.reduce((s, i) => s + i.product.price * i.quantity, 0);

  return (
    <Ctx.Provider value={{ items: state.items, isOpen: state.isOpen, itemCount, total, addItem, removeItem, updateQuantity, clearCart, toggleCart, openCart, closeCart }}>
      {children}
    </Ctx.Provider>
  );
}

export function useCart(): CartCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useCart must be inside CartProvider');
  return ctx;
}
