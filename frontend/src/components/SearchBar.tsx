import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Product } from '../types';
import { productAPI } from '../services/api';
import { MOCK_PRODUCTS } from '../hooks/useProducts';
import './SearchBar.css';

interface Props {
  className?: string;
}

export default function SearchBar({ className = '' }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    if (query.trim().length < 2) {
      setResults([]);
      setOpen(false);
      return;
    }

    const timer = window.setTimeout(async () => {
      try {
        const response = await productAPI.search(query.trim());
        if (!active) return;
        const found = response.data.slice(0, 5);
        setResults(found);
        setOpen(found.length > 0);
      } catch {
        if (!active) return;
        const q = query.toLowerCase();
        const found = MOCK_PRODUCTS.filter(
          (product) =>
            product.name.toLowerCase().includes(q) ||
            product.category.toLowerCase().includes(q) ||
            product.tags.some((tag) => tag.includes(q))
        ).slice(0, 5);
        setResults(found);
        setOpen(found.length > 0);
      }
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
        setFocused(false);
      }
    };

    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (query.trim()) {
      navigate(`/products?search=${encodeURIComponent(query.trim())}`);
      setOpen(false);
      setQuery('');
    }
  };

  const handleSelect = (product: Product) => {
    navigate(`/products/${product.id}`);
    setOpen(false);
    setQuery('');
  };

  return (
    <div ref={wrapRef} className={`searchbar ${focused ? 'searchbar--focused' : ''} ${className}`}>
      <form onSubmit={handleSubmit} className="searchbar__form">
        <svg className="searchbar__icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8" />
          <path d="M21 21l-4.35-4.35" />
        </svg>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => setFocused(true)}
          placeholder="Search products..."
          className="searchbar__input"
          autoComplete="off"
        />
        {query && (
          <button
            type="button"
            className="searchbar__clear"
            onClick={() => {
              setQuery('');
              setOpen(false);
              inputRef.current?.focus();
            }}
          >
            x
          </button>
        )}
      </form>

      {open && (
        <div className="searchbar__dropdown">
          {results.map((product) => (
            <button key={product.id} type="button" className="searchbar__result" onClick={() => handleSelect(product)}>
              <img src={product.image} alt={product.name} className="searchbar__result-img" />
              <div className="searchbar__result-info">
                <span className="searchbar__result-name">{product.name}</span>
                <span className="searchbar__result-cat">{product.category}</span>
              </div>
              <span className="searchbar__result-price">${product.price.toFixed(2)}</span>
            </button>
          ))}
          <button type="button" className="searchbar__see-all" onClick={() => navigate(`/products?search=${encodeURIComponent(query.trim())}`)}>
            {`See all results for "${query}" ->`}
          </button>
        </div>
      )}
    </div>
  );
}
