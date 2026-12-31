import React, { useContext, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { clearCart, removeFromCart, updateQuantity } from '../redux/cartSlice';
import { AuthContext } from '../context/AuthContext';
import API_BASE_URL from '../config/api';
import '../style/cart.css';
import { useSiteSettings } from '../context/SiteSettingsContext';

const studentCheckoutEnabled = process.env.NODE_ENV !== 'production'
  || process.env.REACT_APP_ENABLE_STUDENT_CHECKOUT === 'true';

const formatPrice = (amount) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2
}).format(Number(amount) || 0);

const ensureRazorpayScript = () => new Promise((resolve, reject) => {
  if (window.Razorpay) return resolve();
  const existingScript = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
  if (existingScript) {
    existingScript.addEventListener('load', resolve, { once: true });
    existingScript.addEventListener('error', reject, { once: true });
    return;
  }
  const script = document.createElement('script');
  script.src = 'https://checkout.razorpay.com/v1/checkout.js';
  script.async = true;
  script.onload = resolve;
  script.onerror = () => reject(new Error('Could not load Razorpay checkout.'));
  document.body.appendChild(script);
});

const apiRequest = async (path, token, options = {}) => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = [data.message, data.details].filter(Boolean).join(': ');
    throw new Error(message || `Request failed (${response.status}).`);
  }
  return data;
};

const YourCart = () => {
  const cartItems = useSelector((state) =>
    Array.isArray(state.cart?.cartItems) ? state.cart.cartItems : []
  );
  const dispatch = useDispatch();
  const { user } = useContext(AuthContext);
  const siteSettings = useSiteSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const [paying, setPaying] = useState(false);
  const [placingCodOrder, setPlacingCodOrder] = useState(false);
  const [placingUpiOrder, setPlacingUpiOrder] = useState(false);
  const [creatingDemoOrder, setCreatingDemoOrder] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [paymentReference, setPaymentReference] = useState('');
  const subtotal = cartItems.reduce(
    (total, item) => total + (Number(item.price) || 0) * (Number(item.quantity) || 0),
    0
  );
  const upiPaymentLink = siteSettings.upiId
    ? `upi://pay?pa=${encodeURIComponent(siteSettings.upiId)}&pn=${encodeURIComponent(siteSettings.upiPayeeName || siteSettings.siteName)}&am=${subtotal.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`${siteSettings.siteName || 'ShopHosh'} order`)}`
    : '';

  useEffect(() => {
    if (!user?.token) {
      setShippingAddress('');
      return undefined;
    }
    let active = true;
    apiRequest('/api/auth/profile', user.token)
      .then((profile) => {
        if (active && profile.address) setShippingAddress(profile.address);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [user?.token]);

  const handleProceedToPay = async () => {
    if (!user?.token) {
      navigate('/login', { state: { from: '/cart' } });
      return;
    }
    if (!cartItems.length || paying || placingCodOrder || placingUpiOrder || creatingDemoOrder) return;
    if (!shippingAddress.trim()) {
      setCheckoutError('Add a shipping address before checkout.');
      return;
    }

    setPaying(true);
    setCheckoutError('');
    try {
      await ensureRazorpayScript();
      const cartPayload = {
        items: cartItems.map((item) => ({
          productId: item.id || item._id,
          quantity: item.quantity
        }))
      };
      await apiRequest('/api/cart', user.token, {
        method: 'PUT',
        body: JSON.stringify(cartPayload)
      });
      const order = await apiRequest('/api/orders', user.token, {
        method: 'POST',
        body: JSON.stringify({ shippingAddress: shippingAddress.trim(), paymentMethod: 'razorpay' })
      });
      const payment = await apiRequest('/api/payment', user.token, {
        method: 'POST',
        body: JSON.stringify({ orderId: order._id })
      });

      const checkout = new window.Razorpay({
        key: payment.keyId,
        amount: payment.razorpayOrder.amount,
        currency: payment.razorpayOrder.currency,
        name: 'ShopHosh',
        description: `Order ${order._id}`,
        order_id: payment.razorpayOrder.id,
        prefill: { name: user.name, email: user.email },
        theme: { color: '#347454' },
        modal: { ondismiss: () => setPaying(false) },
        handler: async (result) => {
          try {
            const verification = await apiRequest('/api/payment/verify', user.token, {
              method: 'PUT',
              body: JSON.stringify({ orderId: order._id, ...result })
            });
            dispatch(clearCart());
            navigate(`/order-success/${order._id}`, {
              replace: true,
              state: {
                paymentSuccess: true,
                invoiceEmailStatus: verification.notifications?.invoiceEmail,
                invoiceEmailError: verification.notifications?.invoiceEmailError
              }
            });
          } catch (verifyError) {
            setCheckoutError(verifyError.message || 'Payment verification failed. Contact support before retrying payment.');
          } finally {
            setPaying(false);
          }
        }
      });
      checkout.on('payment.failed', (result) => {
        setCheckoutError(result.error?.description || 'Payment failed. You can try again.');
        setPaying(false);
      });
      checkout.open();
    } catch (error) {
      setCheckoutError(error.message || 'Could not start checkout. Please try again.');
      setPaying(false);
    }
  };

  const handleCashOnDelivery = async () => {
    if (!user?.token) {
      navigate('/login', { state: { from: '/cart' } });
      return;
    }
    if (!cartItems.length || paying || placingCodOrder || placingUpiOrder || creatingDemoOrder) return;
    if (!shippingAddress.trim()) {
      setCheckoutError('Add a shipping address before placing your order.');
      return;
    }

    setPlacingCodOrder(true);
    setCheckoutError('');
    try {
      await apiRequest('/api/cart', user.token, {
        method: 'PUT',
        body: JSON.stringify({
          items: cartItems.map((item) => ({
            productId: item.id || item._id,
            quantity: item.quantity
          }))
        })
      });
      const order = await apiRequest('/api/orders', user.token, {
        method: 'POST',
        body: JSON.stringify({
          shippingAddress: shippingAddress.trim(),
          paymentMethod: 'cash_on_delivery'
        })
      });
      dispatch(clearCart());
      navigate(`/order-success/${order._id}`, {
        replace: true,
        state: {
          cashOnDelivery: true
        }
      });
    } catch (error) {
      setCheckoutError(error.message || 'Could not place your cash-on-delivery order.');
    } finally {
      setPlacingCodOrder(false);
    }
  };

  const handleManualUpiOrder = async () => {
    if (!user?.token) {
      navigate('/login', { state: { from: '/cart' } });
      return;
    }
    if (!cartItems.length || paying || placingCodOrder || placingUpiOrder || creatingDemoOrder) return;
    if (!shippingAddress.trim()) {
      setCheckoutError('Add a shipping address before placing your order.');
      return;
    }
    if (paymentReference.trim().length < 6) {
      setCheckoutError('Enter the UPI transaction reference after completing the payment.');
      return;
    }

    setPlacingUpiOrder(true);
    setCheckoutError('');
    try {
      await apiRequest('/api/cart', user.token, {
        method: 'PUT',
        body: JSON.stringify({
          items: cartItems.map((item) => ({
            productId: item.id || item._id,
            quantity: item.quantity
          }))
        })
      });
      const order = await apiRequest('/api/orders', user.token, {
        method: 'POST',
        body: JSON.stringify({
          shippingAddress: shippingAddress.trim(),
          paymentMethod: 'upi_manual',
          paymentReference: paymentReference.trim()
        })
      });
      dispatch(clearCart());
      navigate(`/order-success/${order._id}`, {
        replace: true,
        state: { manualUpi: true }
      });
    } catch (error) {
      setCheckoutError(error.message || 'Could not place your UPI order.');
    } finally {
      setPlacingUpiOrder(false);
    }
  };

  const handleStudentCheckout = async () => {
    if (!user?.token) {
      navigate('/login', { state: { from: '/cart' } });
      return;
    }
    if (!cartItems.length || paying || placingCodOrder || placingUpiOrder || creatingDemoOrder) return;
    if (!shippingAddress.trim()) {
      setCheckoutError('Add a shipping address before creating the demo order.');
      return;
    }

    setCreatingDemoOrder(true);
    setCheckoutError('');
    try {
      await apiRequest('/api/cart', user.token, {
        method: 'PUT',
        body: JSON.stringify({
          items: cartItems.map((item) => ({
            productId: item.id || item._id,
            quantity: item.quantity
          }))
        })
      });
      const order = await apiRequest('/api/orders', user.token, {
        method: 'POST',
        body: JSON.stringify({ shippingAddress: shippingAddress.trim() })
      });
      dispatch(clearCart());
      navigate(`/order-success/${order._id}?demo=1`, { replace: true, state: { studentOrderSuccess: true } });
    } catch (error) {
      setCheckoutError(error.message || 'Could not create the student demo order.');
    } finally {
      setCreatingDemoOrder(false);
    }
  };

  return (
    <main className="cart-page">
      <header className="cart-page__header">
        <span className="cart-page__eyebrow">Your ShopHosh bag</span>
        <h1>Your cart</h1>
        <p>Review your picks and update quantities before you continue.</p>
      </header>

      {!cartItems.length ? (
        <section className="cart-empty">
          {location.state?.paymentSuccess ? (
            <>
              <span className="cart-empty__icon" aria-hidden="true">✓</span>
              <h2>Payment complete</h2>
              <p>Your order was paid successfully. Thanks for shopping with ShopHosh.</p>
            </>
          ) : location.state?.studentOrderSuccess ? (
            <>
              <span className="cart-empty__icon" aria-hidden="true">✓</span>
              <h2>Student demo order created</h2>
              <p>No payment was collected. The order is saved with payment status pending.</p>
            </>
          ) : (
            <>
              <span className="cart-empty__icon" aria-hidden="true">♡</span>
              <h2>Your cart is waiting for a good find.</h2>
              <p>Explore the collection and add something you like.</p>
            </>
          )}
          <Link className="cart-primary-link" to="/shop">Browse the shop</Link>
        </section>
      ) : (
        <div className="cart-layout">
          <section className="cart-items" aria-label="Items in your cart">
            <div className="cart-items__heading">
              <h2>Items <span>({cartItems.length})</span></h2>
              <button className="cart-text-button" type="button" onClick={() => dispatch(clearCart())}>
                Clear cart
              </button>
            </div>

            {cartItems.map((item) => (
              <article className="cart-item" key={item.id || item._id}>
                {item.imageUrl ? (
                  <img className="cart-item__image" src={item.imageUrl} alt={item.name || 'Product'} />
                ) : (
                  <div className="cart-item__placeholder" aria-hidden="true">S</div>
                )}
                <div className="cart-item__details">
                  <span className="cart-item__category">{item.category || 'ShopHosh find'}</span>
                  <h3>{item.name || 'Product'}</h3>
                  <span className="cart-item__unit-price">{formatPrice(item.price)} each</span>
                  <button
                    className="cart-text-button cart-item__remove"
                    type="button"
                    onClick={() => dispatch(removeFromCart(item.id || item._id))}
                  >
                    Remove
                  </button>
                </div>
                <div className="cart-item__actions">
                  <div className="quantity-control" aria-label={`Quantity for ${item.name || 'product'}`}>
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      onClick={() => dispatch(updateQuantity({ id: item.id || item._id, quantity: item.quantity - 1 }))}
                    >−</button>
                    <span>{item.quantity}</span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      onClick={() => dispatch(updateQuantity({ id: item.id || item._id, quantity: item.quantity + 1 }))}
                    >+</button>
                  </div>
                  <strong className="cart-item__total">{formatPrice((Number(item.price) || 0) * (Number(item.quantity) || 0))}</strong>
                </div>
              </article>
            ))}

            <Link className="cart-continue-link" to="/shop">← Continue shopping</Link>
          </section>

          <aside className="cart-summary" aria-label="Order summary">
            <h2>Order summary</h2>
            <div className="cart-summary__row">
              <span>Subtotal</span>
              <strong>{formatPrice(subtotal)}</strong>
            </div>
            <div className="cart-summary__row cart-summary__row--muted">
              <span>Shipping</span>
              <span>Calculated at checkout</span>
            </div>
            <div className="cart-summary__total">
              <span>Total</span>
              <strong>{formatPrice(subtotal)}</strong>
            </div>
            <p className="cart-summary__note">Choose a payment method. Shipping is calculated separately if applicable.</p>
            <label className="cart-shipping-address">
              <span>Shipping address</span>
              <textarea
                rows="3"
                autoComplete="street-address"
                placeholder="Enter the address where this order should be delivered"
                value={shippingAddress}
                onChange={(event) => setShippingAddress(event.target.value)}
                required
              />
              <small>This address will be saved with your order.</small>
            </label>
            {checkoutError && <p className="cart-checkout-error" role="alert">{checkoutError}</p>}
            <button className="cart-pay-button" type="button" onClick={handleProceedToPay} disabled={paying || placingCodOrder || placingUpiOrder || creatingDemoOrder}>
              {paying ? 'Preparing secure checkout…' : 'Pay online with Razorpay'}
            </button>
            {upiPaymentLink && (
              <section className="cart-upi-payment" aria-label="Manual UPI payment">
                <h3>Pay by UPI</h3>
                <p>{siteSettings.upiInstructions}</p>
                <p><strong>UPI ID:</strong> <span>{siteSettings.upiId}</span></p>
                <a className="cart-pay-button cart-pay-button--secondary" href={upiPaymentLink}>Open UPI app · {formatPrice(subtotal)}</a>
                <label className="cart-shipping-address">
                  <span>UPI transaction reference</span>
                  <input
                    type="text"
                    maxLength="120"
                    autoComplete="off"
                    placeholder="Enter UTR / transaction ID after payment"
                    value={paymentReference}
                    onChange={(event) => setPaymentReference(event.target.value)}
                  />
                </label>
                <button className="cart-pay-button" type="button" onClick={handleManualUpiOrder} disabled={paying || placingCodOrder || placingUpiOrder || creatingDemoOrder}>
                  {placingUpiOrder ? 'Placing order…' : 'Submit UPI payment reference'}
                </button>
                <small>Order payment remains pending until the store verifies your reference.</small>
              </section>
            )}
            <button className="cart-pay-button cart-pay-button--secondary" type="button" onClick={handleCashOnDelivery} disabled={paying || placingCodOrder || placingUpiOrder || creatingDemoOrder}>
              {placingCodOrder ? 'Placing order…' : 'Cash on delivery'}
            </button>
            {studentCheckoutEnabled && user?.token && (
              <div className="cart-student-checkout">
                <span>For classroom demos</span>
                <button className="cart-demo-button" type="button" onClick={handleStudentCheckout} disabled={paying || placingCodOrder || placingUpiOrder || creatingDemoOrder}>
                  {creatingDemoOrder ? 'Creating demo order…' : 'Place student demo order (no payment)'}
                </button>
              </div>
            )}
            {!user?.token && <p className="cart-summary__note">Log in is required to complete checkout.</p>}
          </aside>
        </div>
      )}
    </main>
  );
};

export default YourCart;
