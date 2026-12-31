import React, { useContext, useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import API_BASE_URL from '../config/api';
import '../style/orderSuccess.css';

const formatPrice = (amount) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2
}).format(Number(amount) || 0);

const OrderSuccess = () => {
  const { user } = useContext(AuthContext);
  const { orderId } = useParams();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(Boolean(orderId));
  const [error, setError] = useState('');
  const isStudentDemo = searchParams.get('demo') === '1' || location.state?.studentOrderSuccess;

  useEffect(() => {
    if (!user?.token || !orderId) {
      setLoading(false);
      return undefined;
    }
    let active = true;
    const loadOrder = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/orders/${orderId}`, {
          headers: { Authorization: `Bearer ${user.token}` }
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || 'Unable to load order details.');
        if (active) setOrder(data);
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load order details.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadOrder();
    return () => { active = false; };
  }, [orderId, user?.token]);

  if (!user?.token) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  const isPaid = order?.paymentStatus === 'paid'
    || order?.paymentId === 'completed'
    || location.state?.paymentSuccess;

  return (
    <main className="order-success-page">
      <section className="order-success-card" aria-labelledby="order-success-title">
        <div className={`order-success-mark${isPaid ? ' order-success-mark--paid' : ''}`} aria-hidden="true">✓</div>
        <span className="order-success-eyebrow">ShopHosh order update</span>
        <h1 id="order-success-title">{isPaid ? 'Payment complete' : isStudentDemo ? 'Student demo order created' : 'Order placed'}</h1>
        <p className="order-success-message">
          {isPaid
            ? 'Your payment was verified and your order is confirmed.'
            : isStudentDemo
              ? 'No payment was collected. This classroom demo order is saved with payment pending.'
              : 'Your order is saved. Payment is still pending.'}
        </p>

        {orderId && <div className="order-success-summary">
          <div><span>Order number</span><strong>#{String(orderId).slice(-8).toUpperCase()}</strong></div>
          {loading ? <p className="order-success-loading">Loading order details…</p> : order && <>
            <div><span>Order total</span><strong>{formatPrice(order.total)}</strong></div>
            <div><span>Order status</span><strong className="order-success-capitalize">{order.status || 'pending'}</strong></div>
            <div><span>Payment status</span><strong className="order-success-capitalize">{order.paymentStatus || (order.paymentId === 'completed' ? 'paid' : order.paymentId || 'pending')}</strong></div>
            <div><span>Shipping address</span><strong>{order.shippingAddress || 'No shipping address saved'}</strong></div>
            {order.trackingId && <div><span>Carrier tracking ID</span><strong>{order.trackingId}</strong></div>}
          </>}
          {location.state?.invoiceEmailStatus === 'sent' && <p className="order-success-message">Your PDF invoice was emailed to {user.email}.</p>}
          {location.state?.invoiceEmailError && <p className="order-success-error" role="alert">{location.state.invoiceEmailError}</p>}
          {error && <p className="order-success-error" role="status">{error} You can still check the order in My orders.</p>}
        </div>}

        <div className="order-success-actions">
          <Link className="order-success-primary" to="/orders">Track my order</Link>
          <Link className="order-success-secondary" to="/shop">Continue shopping</Link>
        </div>
      </section>
    </main>
  );
};

export default OrderSuccess;
