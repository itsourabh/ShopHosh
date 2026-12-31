import React from 'react';
import { Link } from 'react-router-dom';
import '../style/productcard.css';

const ProductCard = ({ product, onAddToCart }) => {
  if (!product) return null;

  const productId = product._id || product.id;
  const rating = Number(product.rating) || 0;
  const reviews = Number(product.numReviews) || 0;
  const inStock = Number(product.stock) > 0;
  const price = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
  }).format(Number(product.price) || 0);

  return (
    <article className="product-card">
      <div className="product-card__media">
        {product.imageUrl ? (
          <img
            className="product-card__image"
            src={product.imageUrl}
            alt={product.name || 'ShopHosh product'}
            loading="lazy"
          />
        ) : (
          <div className="product-card__image-placeholder" aria-label="No product image">
            <span aria-hidden="true">S</span>
          </div>
        )}
        {product.category && <span className="product-card__category">{product.category}</span>}
        {!inStock && <span className="product-card__out-badge">Out of stock</span>}
      </div>

      <div className="product-card__content">
        {rating > 0 && (
          <div className="product-card__rating" aria-label={`${rating} out of 5 stars`}>
            <span aria-hidden="true">★</span>
            <strong>{rating.toFixed(1)}</strong>
            {reviews > 0 && <span className="product-card__reviews">({reviews})</span>}
          </div>
        )}
        <h2 className="product-card__title">{product.name || 'Untitled product'}</h2>
        <p className="product-card__description">
          {product.description || 'A thoughtful find, picked for everyday living.'}
        </p>

        <div className="product-card__bottom">
          <span className="product-card__price">{price}</span>
          <div className="product-card__actions">
            {productId && (
              <Link className="product-card__details-link" to={`/products/${productId}`}>
                View details
              </Link>
            )}
            {onAddToCart && (
              <button
                className="product-card__button"
                type="button"
                disabled={!inStock}
                onClick={() => onAddToCart(product)}
                aria-label={`Add ${product.name || 'product'} to cart`}
              >
                {inStock ? 'Add to cart' : 'Unavailable'}
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
