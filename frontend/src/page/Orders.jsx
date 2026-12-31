import React, { useContext, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import API_BASE_URL from '../config/api';
import '../style/orders.css';

const orderStages = [
  { id: 'pending', label: 'Order placed' },
  { id: 'processing', label: 'Processing' },
  { id: 'shipping', label: 'Shipping' },
  { id: 'shipped', label: 'Shipped' },
  { id: 'delivered', label: 'Delivered' }
];

const formatPrice = (amount) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2
}).format(Number(amount) || 0);

const Orders = () => {
  const { user } = useContext(AuthContext);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [removingOrderId, setRemovingOrderId] = useState('');

  useEffect(() => {
    if (!user?.token) return;
    let active = true;
    const loadOrders = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await fetch(`${API_BASE_URL}/api/orders`, {
          headers: { Authorization: `Bearer ${user.token}` }
        });
        const data = await response.json().catch(() => ([]));
        if (!response.ok) throw new Error(data.message || 'Unable to load your orders.');
        if (active) setOrders(Array.isArray(data) ? data : []);
      } catch (requestError) {
        if (active) setError(requestError.message || 'Unable to load your orders.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadOrders();
    return () => { active = false; };
  }, [user?.token]);

  const removeOrder = async (order) => {
    if (!window.confirm('Cancel and remove this unpaid order from your order list?')) return;
    setRemovingOrderId(order._id);
    setError('');
    setNotice('');
    try {
      const response = await fetch(`${API_BASE_URL}/api/orders/${order._id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${user.token}` }
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Unable to remove order.');
      setOrders((current) => current.filter((item) => item._id !== order._id));
      setNotice(data.message || 'Order removed from your list.');
    } catch (requestError) {
      setError(requestError.message || 'Unable to remove order.');
    } finally {
      setRemovingOrderId('');
    }
  };

  if (!user?.token) return <Navigate to="/login" replace state={{ from: '/orders' }} />;

  return (
    <main className="orders-page">
      <header className="orders-page__header">
        <span className="orders-page__eyebrow">Your ShopHosh purchases</span>
        <h1>Track your orders</h1>
        <p>Follow each order from processing through delivery.</p>
      </header>

      {error && <p className="orders-feedback" role="alert">{error}</p>}
      {notice && <p className="orders-notice" role="status">{notice}</p>}
      {loading ? (
        <div className="orders-empty" role="status">Loading your orders…</div>
      ) : orders.length ? (
        <div className="orders-list">
          {orders.map((order) => {
            const status = order.status || 'pending';
            const currentStage = orderStages.findIndex((stage) => stage.id === status);
            const paymentStatus = order.paymentStatus || (order.paymentId === 'completed' ? 'paid' : order.paymentId || 'pending');
            const canRemove = ['pending', 'processing'].includes(status)
              && !['paid', 'processing', 'refunded'].includes(paymentStatus);
            return (
              <article className="customer-order-card" key={order._id}>
                <header className="customer-order-card__header">
                  <div><span className="orders-page__eyebrow">Order</span><h2>#{String(order._id).slice(-8).toUpperCase()}</h2><p>Placed {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : 'date unavailable'}</p></div>
                  <strong className="customer-order-card__total">{formatPrice(order.total)}</strong>
                </header>

                {status === 'cancelled' ? (
                  <div className="order-cancelled" role="status">This order was cancelled.</div>
                ) : (
                  <ol className="order-tracker" aria-label={`Order tracking status: ${status}`}>
                    {orderStages.map((stage, index) => (
                      <li className={index <= currentStage ? 'order-tracker__step is-complete' : 'order-tracker__step'} key={stage.id}>
                        <span className="order-tracker__marker">{index < currentStage ? '✓' : index + 1}</span>
                        <span className="order-tracker__label">{stage.label}</span>
                      </li>
                    ))}
                  </ol>
                )}

                <div className="customer-order-shipping"><span>Shipping address</span><strong>{order.shippingAddress || 'No shipping address was saved for this order.'}</strong></div>
                {order.trackingId && <div className="customer-order-shipping"><span>Carrier tracking ID</span><strong>{order.trackingId}</strong></div>}

                <section className="customer-order-items" aria-label="Products in this order">
                  {order.items?.map((item, index) => (
                    <div className="customer-order-item" key={`${item.product || item.name}-${index}`}>
                      <div><strong>{item.name}</strong><span>Qty {item.quantity} · {formatPrice(item.unitPrice)} each</span></div>
                      <strong>{formatPrice((Number(item.unitPrice) || 0) * (Number(item.quantity) || 0))}</strong>
                    </div>
                  ))}
                </section>

                <footer className="customer-order-card__footer">
                  <span className={`order-payment order-payment--${paymentStatus}`}>Payment: {paymentStatus === 'paid' ? 'Paid' : paymentStatus}</span>
                  {order.paymentMethod === 'cash_on_delivery' && <span className="customer-order-card__status">Method: Cash on delivery</span>}
                  {order.paymentMethod === 'upi_manual' && <span className="customer-order-card__status">Method: UPI transfer · pending verification</span>}
                  <span className="customer-order-card__status">Status: {status}</span>
                  {canRemove && <button className="customer-order-remove" type="button" disabled={removingOrderId === order._id} onClick={() => removeOrder(order)}>{removingOrderId === order._id ? 'Removing…' : 'Remove order'}</button>}
                </footer>
              </article>
            );
          })}
        </div>
      ) : (
        <section className="orders-empty">
          <h2>No orders yet</h2>
          <p>When you place an order, you can follow its progress here.</p>
          <Link className="orders-shop-link" to="/shop">Browse the shop</Link>
        </section>
      )}
    </main>
  );
};

export default Orders;
