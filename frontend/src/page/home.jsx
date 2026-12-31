import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import ProductCard from '../component/ProductCard';
import { addToCart } from '../redux/cartSlice';
import API_BASE_URL from '../config/api';
import '../style/home.css';

const Home = () => {
  const [products, setProducts] = useState([]);
  const [ads, setAds] = useState([]);
  const [activeAdIndex, setActiveAdIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const dispatch = useDispatch();

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/products`);
        if (!response.ok) throw new Error('Products could not be loaded right now.');
        const data = await response.json();
        setProducts(Array.isArray(data) ? data : []);
      } catch (fetchError) {
        setError(fetchError.message || 'Products could not be loaded right now.');
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  useEffect(() => {
    if (ads.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = window.setInterval(() => {
      setActiveAdIndex((index) => (index + 1) % ads.length);
    }, 10000);
    return () => window.clearInterval(timer);
  }, [ads.length]);

  const activeAd = ads.length ? ads[activeAdIndex % ads.length] : null;
  const showPreviousAd = () => setActiveAdIndex((index) => (index - 1 + ads.length) % ads.length);
  const showNextAd = () => setActiveAdIndex((index) => (index + 1) % ads.length);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE_URL}/api/ads`)
      .then((response) => response.ok ? response.json() : [])
      .then((data) => { if (active) setAds(Array.isArray(data) ? data : []); })
      .catch(() => { if (active) setAds([]); });
    return () => { active = false; };
  }, []);

  return (
    <main className="home-page">
      <section className={`home-hero${activeAd ? ' home-hero--with-ad' : ''}`}>
        <div className="home-hero__copy">
          <span className="home-hero__eyebrow">Welcome to ShopHosh</span>
          <h1>Good finds for everyday living.</h1>
          <p>Discover useful little upgrades, thoughtful gifts, and favorites for your home.</p>
        </div>
        {activeAd && <article className="home-promo-card" key={activeAd._id} aria-label={`Promotion: ${activeAd.title}`} aria-live="polite">
          <span className="home-promo-card__eyebrow">A little something for you</span>
          {Number(activeAd.discountPercent) > 0 && <div className="home-promo-card__discount"><strong>{activeAd.discountPercent}%</strong><span>OFF</span></div>}
          <h2>{activeAd.title}</h2>
          <p>{activeAd.message}</p>
          {activeAd.discountCode && <div className="home-promo-card__code"><span>Use code</span><strong>{activeAd.discountCode}</strong></div>}
          {ads.length > 1 && <div className="home-promo-card__controls">
            <button type="button" aria-label="Previous promotion" onClick={showPreviousAd}>‹</button>
            <div className="home-promo-card__dots" aria-label={`Promotion ${activeAdIndex + 1} of ${ads.length}`}>
              {ads.map((ad, index) => <button type="button" key={ad._id} className={index === activeAdIndex ? 'is-active' : ''} aria-label={`Show promotion ${index + 1}`} onClick={() => setActiveAdIndex(index)} />)}
            </div>
            <button type="button" aria-label="Next promotion" onClick={showNextAd}>›</button>
          </div>}
        </article>}
      </section>

      <section className="home-products" aria-labelledby="home-products-title">
        <div className="home-products__heading">
          <div>
            <span className="home-section-eyebrow">Picked for you</span>
            <h2 id="home-products-title">Explore our collection</h2>
          </div>
          <span className="home-products__count">
            {loading ? 'Loading' : `${products.length} ${products.length === 1 ? 'item' : 'items'}`}
          </span>
        </div>

        {loading ? (
          <p className="home-message">Loading products…</p>
        ) : error ? (
          <p className="home-message home-message--error">{error} Check that the backend is running on port 5000.</p>
        ) : products.length ? (
          <div className="product-list">
            {products.map((product) => (
              <ProductCard
                key={product._id || product.id || product.name}
                product={product}
                onAddToCart={(item) => dispatch(addToCart(item))}
              />
            ))}
          </div>
        ) : (
          <p className="home-message">No products are available yet.</p>
        )}
      </section>
    </main>
  );
};

export default Home;
