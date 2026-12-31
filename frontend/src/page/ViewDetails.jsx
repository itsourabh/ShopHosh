import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { addToCart } from '../redux/cartSlice';
import API_BASE_URL from '../config/api';
import '../style/product-details.css';

const formatPrice = (amount) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2
}).format(Number(amount) || 0);

const ViewDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let active = true;
    const loadProduct = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/products/${id}`);
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || 'Could not load this product.');
        if (active) setProduct(data);
      } catch (fetchError) {
        if (active) setError(fetchError.message || 'Could not connect to the shop.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProduct();
    return () => { active = false; };
  }, [id]);

  const addSelectedToCart = () => {
    dispatch(addToCart({ ...product, quantity }));
    setAdded(true);
  };

  const buyNow = () => {
    addSelectedToCart();
    navigate('/cart');
  };

  if (loading) return <main className="product-details-page"><p className="product-details-message">Loading product…</p></main>;
  if (error || !product) {
    return (
      <main className="product-details-page">
        <p className="product-details-message product-details-message--error">{error || 'Product not found.'}</p>
        <Link className="product-details-back" to="/shop">Back to shop</Link>
      </main>
    );
  }

  const inStock = Number(product.stock) > 0;
  const maxQuantity = Math.max(1, Number(product.stock) || 1);

  return (
    <main className="product-details-page">
      <Link className="product-details-back" to="/shop">← Back to shop</Link>
      <article className="product-details">
        <div className="product-details__media">
          {product.imageUrl ? (
            <img src={product.imageUrl} alt={product.name || 'ShopHosh product'} />
          ) : (
            <div className="product-details__placeholder" aria-label="No product image"><span aria-hidden="true">S</span></div>
          )}
          {!inStock && <span className="product-details__out">Out of stock</span>}
        </div>

        <div className="product-details__content">
          {product.category && <span className="product-details__category">{product.category}</span>}
          <h1>{product.name}</h1>
          {Number(product.rating) > 0 && (
            <p className="product-details__rating">★ {Number(product.rating).toFixed(1)}
              {Number(product.numReviews) > 0 && <span> ({product.numReviews} reviews)</span>}
            </p>
          )}
          <p className="product-details__price">{formatPrice(product.price)}</p>
          <p className="product-details__description">{product.description || 'A thoughtful find, picked for everyday living.'}</p>
          <p className={`product-details__stock${inStock ? '' : ' is-out'}`}>
            {inStock ? `${product.stock} available` : 'Currently unavailable'}
          </p>

          {inStock && (
            <>
              <label className="product-details__quantity-label" htmlFor="product-quantity">Quantity</label>
              <input
                id="product-quantity"
                className="product-details__quantity"
                type="number"
                min="1"
                max={maxQuantity}
                value={quantity}
                onChange={(event) => {
                  const nextQuantity = Number(event.target.value);
                  if (Number.isInteger(nextQuantity) && nextQuantity >= 1 && nextQuantity <= maxQuantity) {
                    setQuantity(nextQuantity);
                  }
                }}
              />
              <div className="product-details__actions">
                <button className="product-details__add" type="button" onClick={addSelectedToCart}>Add to cart</button>
                <button className="product-details__buy" type="button" onClick={buyNow}>Buy now</button>
              </div>
              {added && <p className="product-details__added" role="status">Added to your cart.</p>}
            </>
          )}
        </div>
      </article>
    </main>
  );
};

export default ViewDetails;
