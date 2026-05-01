import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import './HeroBanner.css';

const SLIDES = [
  {
    label: 'New Collection',
    title: 'Luxury Redefined',
    sub: 'Discover curated pieces that speak to your unique style.',
    cta: 'Shop Now',
    ctaLink: '/products',
    accent: '#C084FC',
    bg: 'linear-gradient(135deg,#050505 0%,#140A1F 60%,#261138 100%)',
    image: '/assets/images/pexels-ann-h-45017-24740676.jpg',
  },
  {
    label: 'This Season',
    title: 'Fashion Forward',
    sub: 'The latest trends, handpicked for the modern connoisseur.',
    cta: 'Explore Fashion',
    ctaLink: '/products?category=Fashion',
    accent: '#C084FC',
    bg: 'linear-gradient(135deg,#050505 0%,#16081F 60%,#2E1242 100%)',
    image: '/assets/images/FashionBanner.jpg',
  },
  {
    label: 'Tech Essentials',
    title: 'Power Your Day',
    sub: 'Premium electronics engineered for performance and elegance.',
    cta: 'Shop Electronics',
    ctaLink: '/products?category=Electronics',
    accent: '#E9D5FF',
    bg: 'linear-gradient(135deg,#050505 0%,#0D0A14 55%,#201133 100%)',
    image: '/assets/images/Electronics.jpg',
  },
];

export default function HeroBanner() {
  const [current, setCurrent] = useState(0);
  const [animating, setAnimating] = useState(false);

  useEffect(() => {
    const intervalId = setInterval(() => {
      setAnimating(true);
      setTimeout(() => {
        setCurrent((prev) => (prev + 1) % SLIDES.length);
        setAnimating(false);
      }, 400);
    }, 5500);

    return () => clearInterval(intervalId);
  }, []);

  const goTo = (idx: number) => {
    if (animating || idx === current) return;
    setAnimating(true);
    setTimeout(() => {
      setCurrent(idx);
      setAnimating(false);
    }, 400);
  };

  const slide = SLIDES[current];

  return (
    <section className="hero">
      <div
        className={`hero__bg ${animating ? 'hero__bg--fade' : ''}`}
        style={{ background: slide.bg }}
      />

      <div className="hero__img-wrap">
        <img src={slide.image} alt="" className="hero__img" aria-hidden />
      </div>

      <div className="hero__rings" style={{ borderColor: `${slide.accent}22` }} />
      <div className="hero__rings hero__rings--2" style={{ borderColor: `${slide.accent}14` }} />

      <div className={`container hero__content ${animating ? 'hero__content--fade' : ''}`}>
        <span
          className="hero__label"
          style={{ color: slide.accent, borderColor: `${slide.accent}33` }}
        >
          {slide.label}
        </span>
        <h1 className="hero__title">{slide.title}</h1>
        <p className="hero__sub">{slide.sub}</p>
        <div className="hero__actions">
          <Link to={slide.ctaLink} className="btn btn-gold hero__cta">
            {slide.cta} -&gt;
          </Link>
          <Link to="/products" className="btn btn-outline hero__cta2">
            View All
          </Link>
        </div>

        <div className="hero__stats">
          {[['12K+', 'Products'], ['4.9', 'Rating'], ['Free', 'Shipping']].map(([val, label]) => (
            <div key={label} className="hero__stat">
              <span className="hero__stat-val" style={{ color: slide.accent }}>
                {val}
              </span>
              <span className="hero__stat-label">{label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="hero__dots">
        {SLIDES.map((_, i) => (
          <button
            key={i}
            className={`hero__dot ${i === current ? 'hero__dot--active' : ''}`}
            onClick={() => goTo(i)}
            style={i === current ? { background: slide.accent } : {}}
            aria-label={`Slide ${i + 1}`}
          />
        ))}
      </div>

      <div className="hero__scroll">
        <span>Scroll</span>
        <div className="hero__scroll-line" />
      </div>
    </section>
  );
}
