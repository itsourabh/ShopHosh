import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import ProductCard from '../component/ProductCard';
import { addToCart } from '../redux/cartSlice';
import API_BASE_URL from '../config/api';
import '../style/shop.css';

const ShopAll = () => {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All categories');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addedName, setAddedName] = useState('');
  const dispatch = useDispatch();

  useEffect(() => {
    let active = true;
    const loadProducts = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/products`);
        const data = await response.json().catch(() => []);
        if (!response.ok) throw new Error(data.message || 'Could not load products.');
        if (active) setProducts(Array.isArray(data) ? data : []);
      } catch (fetchError) {
        if (active) setError(fetchError.message || 'Could not connect to the shop.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProducts();
    return () => { active = false; };
  }, []);

  const categories = useMemo(() => [
    'All categories',
    ...new Set(products.map((product) => product.category).filter(Boolean))
  ], [products]);

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory = category === 'All categories' || product.category === category;
      const matchesSearch = !query || `${product.name || ''} ${product.description || ''} ${product.category || ''}`.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [products, search, category]);

  const handleAddToCart = (product) => {
    dispatch(addToCart(product));
    setAddedName(product.name || 'Product');
    window.setTimeout(() => setAddedName(''), 1800);
  };

  return (
    <main className="shop-page">
      <header className="shop-page__hero">
        <span className="shop-page__eyebrow">The ShopHosh collection</span>
        <h1>Shop all</h1>
        <p>Find practical favorites and thoughtful picks for every day.</p>
      </header>

      <section className="shop-page__catalog" aria-label="Product collection">
        <div className="shop-toolbar">
          <label className="shop-search">
            <span className="shop-search__label">Search products</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Try “backpack” or “home”"
            />
          </label>
          <label className="shop-category">
            <span className="shop-search__label">Category</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              {categories.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
          </label>
        </div>

        {addedName && <p className="shop-added" role="status">{addedName} added to your cart.</p>}
        {loading ? (
          <p className="shop-message">Loading the collection…</p>
        ) : error ? (
          <p className="shop-message shop-message--error">{error} Make sure the backend is running on port 5000.</p>
        ) : visibleProducts.length ? (
          <>
            <p className="shop-result-count">Showing {visibleProducts.length} {visibleProducts.length === 1 ? 'product' : 'products'}</p>
            <div className="product-list">
              {visibleProducts.map((product) => (
                <ProductCard
                  key={product._id || product.id || product.name}
                  product={product}
                  onAddToCart={handleAddToCart}
                />
              ))}
            </div>
          </>
        ) : (
          <p className="shop-message">No products match those filters.</p>
        )}
      </section>
    </main>
  );
};

export default ShopAll;
