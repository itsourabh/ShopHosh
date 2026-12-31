import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import API_BASE_URL from '../config/api';
import '../style/Admin.css';

const emptyProduct = { name: '', description: '', category: '', price: '', stock: '', imageUrl: '' };
const emptyAccount = { name: '', email: '', password: '', role: 'user' };
const emptyAd = { title: '', message: '', discountPercent: '', discountCode: '', active: true };
const emptySiteSettings = {
  siteName: 'ShopHosh',
  siteTagline: 'Good finds, every day.',
  metaDescription: 'Thoughtful finds for the little moments that make every day.',
  aboutHeading: 'Good finds, every day.',
  aboutContent: 'ShopHosh brings together useful everyday products and thoughtful finds for your home, work, and the people you care about.',
  aboutExtra: 'We want it to be easy to explore products, compare the details, and keep track of the things you like.',
  contactHeading: 'Contact us',
  contactContent: 'Questions about an order or product? Contact our team and include your order number if you have one.',
  contactEmail: '',
  contactPhone: '',
  invoiceEmail: '',
  invoicePhone: '',
  returnPolicy: 'Return eligibility, the return window, and item condition requirements can vary by product. Please review the product listing and contact us for help with a return.',
  disclaimer: 'Product details, prices, images, and availability may change. Please review the information shown at checkout before ordering. Payments and other features may rely on third-party services.',
  upiId: '',
  upiPayeeName: '',
  upiInstructions: 'Pay using the UPI ID above, then enter the transaction reference to place your order. Payment is confirmed after admin verification.'
};
const money = (amount) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(amount) || 0);
const orderStages = [
  { id: 'pending', label: 'Placed' },
  { id: 'processing', label: 'Processing' },
  { id: 'shipping', label: 'Shipping' },
  { id: 'shipped', label: 'Shipped' },
  { id: 'delivered', label: 'Delivered' }
];

const request = async (path, token, options = {}) => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.body && !(typeof FormData !== 'undefined' && options.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `Request failed (${response.status})`);
  return data;
};

const Admin = () => {
  const navigate = useNavigate();
  const { user, logout } = useContext(AuthContext);
  const [showPassword, setShowPassword] = useState(false);
  const [showEditPassword, setShowEditPassword] = useState(false);
  const isAdmin = String(user?.role || user?.accountType || '').toLowerCase() === 'admin';
  const [activeTab, setActiveTab] = useState('overview');
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [trackingEdits, setTrackingEdits] = useState({});
  const [ads, setAds] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [productForm, setProductForm] = useState(emptyProduct);
  const [productImageFile, setProductImageFile] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [editProductForm, setEditProductForm] = useState(emptyProduct);
  const [editProductImageFile, setEditProductImageFile] = useState(null);
  const [accountForm, setAccountForm] = useState(emptyAccount);
  const [adForm, setAdForm] = useState(emptyAd);
  const [siteSettings, setSiteSettings] = useState(emptySiteSettings);
  const [editingAd, setEditingAd] = useState(null);
  const [editingAccount, setEditingAccount] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', role: 'user', password: '' });
  const [stockEdits, setStockEdits] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadDashboard = useCallback(async () => {
    if (!user?.token || !isAdmin) return;
    setLoading(true);
    setError('');
    try {
      const [productData, userData, analyticsResult, orderData, adData, settingsData] = await Promise.all([
        request('/api/products', user.token),
        request('/api/auth/user', user.token),
        request('/api/analytics/summary', user.token),
        request('/api/orders?all=true', user.token),
        request('/api/ads/admin', user.token),
        request('/api/site-settings', user.token)
      ]);
      setProducts(Array.isArray(productData) ? productData : []);
      setUsers(Array.isArray(userData) ? userData : []);
      setAnalytics(analyticsResult?.data || null);
      setOrders(Array.isArray(orderData) ? orderData : []);
      setTrackingEdits(Object.fromEntries((Array.isArray(orderData) ? orderData : []).map((order) => [order._id, order.trackingId || ''])));
      setAds(Array.isArray(adData) ? adData : []);
      setSiteSettings({ ...emptySiteSettings, ...settingsData });
      setStockEdits(Object.fromEntries((Array.isArray(productData) ? productData : []).map((item) => [item._id, item.stock])));
    } catch (requestError) {
      setError(requestError.message || 'Unable to load the admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, user?.token]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const stats = useMemo(() => ({
    products: products.length,
    units: products.reduce((sum, item) => sum + (Number(item.stock) || 0), 0),
    customers: users.filter((item) => item.role !== 'admin').length,
    admins: users.filter((item) => item.role === 'admin').length
  }), [products, users]);

  if (!user) return <Navigate to="/login" replace state={{ from: '/admin' }} />;
  if (!isAdmin) return <Navigate to="/" replace />;

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const submitProduct = async (event) => {
    event.preventDefault();
    setBusy('create-product');
    setError('');
    setNotice('');
    try {
      const productData = new FormData();
      Object.entries({ ...productForm, price: Number(productForm.price), stock: Number(productForm.stock) }).forEach(([key, value]) => productData.append(key, value));
      if (productImageFile) productData.append('image', productImageFile);
      await request('/api/products', user.token, {
        method: 'POST',
        body: productData
      });
      setProductForm(emptyProduct);
      setProductImageFile(null);
      setNotice('Product created successfully.');
      setActiveTab('products');
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.message || 'Unable to create product.');
    } finally {
      setBusy('');
    }
  };

  const saveStock = async (product) => {
    const stock = Number(stockEdits[product._id]);
    if (!Number.isInteger(stock) || stock < 0) {
      setError('Product quantity must be a whole number of 0 or more.');
      setNotice('');
      return;
    }
    setBusy(`stock-${product._id}`);
    setError('');
    setNotice('');
    try {
      await request(`/api/products/${product._id}`, user.token, {
        method: 'PUT',
        body: JSON.stringify({ stock })
      });
      setNotice(`${product.name} quantity updated.`);
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.message || 'Unable to update quantity.');
    } finally {
      setBusy('');
    }
  };

  const deleteProduct = async (product) => {
    if (!window.confirm(`Delete “${product.name}”? This cannot be undone.`)) return;
    setBusy(`delete-${product._id}`);
    setError('');
    setNotice('');
    try {
      await request(`/api/products/${product._id}`, user.token, { method: 'DELETE' });
      setNotice(`${product.name} was deleted.`);
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.message || 'Unable to delete product.');
    } finally {
      setBusy('');
    }
  };

  const startEditingProduct = (product) => {
    setEditingProduct(product);
    setEditProductForm({
      name: product.name || '',
      description: product.description || '',
      category: product.category || '',
      price: product.price ?? '',
      stock: product.stock ?? '',
      imageUrl: product.imageUrl || ''
    });
    setEditProductImageFile(null);
    setError('');
    setNotice('');
  };

  const saveProductEdit = async (event) => {
    event.preventDefault();
    if (!editingProduct) return;
    setBusy(`edit-product-${editingProduct._id}`);
    setError('');
    setNotice('');
    try {
      const productData = new FormData();
      Object.entries({ ...editProductForm, price: Number(editProductForm.price), stock: Number(editProductForm.stock) }).forEach(([key, value]) => productData.append(key, value));
      if (editProductImageFile) productData.append('image', editProductImageFile);
      await request(`/api/products/${editingProduct._id}`, user.token, {
        method: 'PUT',
        body: productData
      });
      setEditingProduct(null);
      setNotice('Product updated successfully.');
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.message || 'Unable to update product.');
    } finally {
      setBusy('');
    }
  };

  const submitAccount = async (event) => {
    event.preventDefault();
    setBusy('create-account');
    setError('');
    setNotice('');
    try {
      const result = await request('/api/auth/admin/users', user.token, {
        method: 'POST',
        body: JSON.stringify(accountForm)
      });
      setAccountForm(emptyAccount);
      setShowPassword(false);
      setNotice(result.message || 'Account created successfully.');
      setActiveTab('accounts');
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.message || 'Unable to create account.');
    } finally {
      setBusy('');
    }
  };

  const startEditingAccount = (account) => {
    setEditingAccount(account);
    setShowEditPassword(false);
    setEditForm({ name: account.name || '', email: account.email || '', role: account.role || 'user', password: '' });
    setError('');
    setNotice('');
  };

  const saveAccountEdit = async (event) => {
    event.preventDefault();
    if (!editingAccount) return;
    setBusy(`edit-${editingAccount._id}`);
    setError('');
    setNotice('');
    try {
      const updates = { name: editForm.name, email: editForm.email, role: editForm.role };
      if (editForm.password) updates.password = editForm.password;
      const result = await request(`/api/auth/admin/users/${editingAccount._id}`, user.token, {
        method: 'PUT',
        body: JSON.stringify(updates)
      });
      setEditingAccount(null);
      setNotice(result.message || 'Account updated successfully.');
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.message || 'Unable to update account.');
    } finally {
      setBusy('');
    }
  };

  const deleteAccount = async (account) => {
    if (account._id === user.id || account._id === user._id) {
      setError('You cannot delete your own admin account.');
      setNotice('');
      return;
    }
    if (!window.confirm(`Delete the account for ${account.name}? This cannot be undone.`)) return;
    setBusy(`delete-account-${account._id}`);
    setError('');
    setNotice('');
    try {
      const result = await request(`/api/auth/admin/users/${account._id}`, user.token, { method: 'DELETE' });
      setNotice(result.message || 'Account deleted successfully.');
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.message || 'Unable to delete account.');
    } finally {
      setBusy('');
    }
  };

  const editAd = (ad) => {
    setEditingAd(ad);
    setAdForm({
      title: ad.title || '',
      message: ad.message || '',
      discountPercent: ad.discountPercent || '',
      discountCode: ad.discountCode || '',
      active: Boolean(ad.active)
    });
    setError('');
    setNotice('');
    setActiveTab('ads');
  };

  const saveAd = async (event) => {
    event.preventDefault();
    setBusy('save-ad');
    setError('');
    setNotice('');
    try {
      const payload = { ...adForm, discountPercent: Number(adForm.discountPercent) || 0 };
      await request(editingAd ? `/api/ads/${editingAd._id}` : '/api/ads', user.token, {
        method: editingAd ? 'PUT' : 'POST',
        body: JSON.stringify(payload)
      });
      setNotice(editingAd ? 'Ad updated successfully.' : 'Ad created successfully.');
      setAdForm(emptyAd);
      setEditingAd(null);
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.message || 'Unable to save ad.');
    } finally {
      setBusy('');
    }
  };

  const toggleAd = async (ad) => {
    setBusy(`ad-${ad._id}`);
    setError('');
    setNotice('');
    try {
      await request(`/api/ads/${ad._id}`, user.token, {
        method: 'PUT',
        body: JSON.stringify({ active: !ad.active })
      });
      setNotice(ad.active ? 'Ad hidden from the homepage.' : 'Ad is now showing on the homepage.');
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.message || 'Unable to update ad status.');
    } finally {
      setBusy('');
    }
  };

  const removeAd = async (ad) => {
    if (!window.confirm(`Delete the “${ad.title}” ad?`)) return;
    setBusy(`delete-ad-${ad._id}`);
    setError('');
    setNotice('');
    try {
      await request(`/api/ads/${ad._id}`, user.token, { method: 'DELETE' });
      setNotice('Ad deleted.');
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.message || 'Unable to delete ad.');
    } finally {
      setBusy('');
    }
  };

  const updateOrderField = async (order, field, value) => {
    const actionKey = `${field}-${order._id}`;
    setBusy(actionKey);
    setError('');
    setNotice('');
    try {
      const path = field === 'payment' ? 'payment-status' : 'status';
      const body = field === 'payment'
        ? { status: value }
        : {
          status: field === 'tracking' ? order.status || 'pending' : value,
          trackingId: field === 'tracking' ? value : trackingEdits[order._id]
        };
      const result = await request(`/api/orders/${order._id}/${path}`, user.token, {
        method: 'PATCH',
        body: JSON.stringify(body)
      });
      await loadDashboard();
      setNotice(result.invoiceEmail === 'sent'
        ? 'Payment verified and invoice emailed to the customer.'
        : result.message || `${field === 'payment' ? 'Payment' : 'Order'} status updated.`);
      if (result.invoiceEmailError) setError(result.invoiceEmailError);
      if (result.notificationErrors?.length) setError(result.notificationErrors.join(' '));
    } catch (requestError) {
      setError(requestError.message || 'Unable to update order.');
    } finally {
      setBusy('');
    }
  };

  const sendInvoice = async (order) => {
    const actionKey = `invoice-${order._id}`;
    setBusy(actionKey);
    setError('');
    setNotice('');
    try {
      const result = await request(`/api/orders/${order._id}/invoice`, user.token, { method: 'POST' });
      setNotice(result.message || 'Invoice sent to the customer.');
    } catch (requestError) {
      setError(requestError.message || 'Unable to send the invoice.');
    } finally {
      setBusy('');
    }
  };

  const saveSiteSettings = async (event) => {
    event.preventDefault();
    setBusy('save-site-settings');
    setError('');
    setNotice('');
    try {
      const result = await request('/api/site-settings', user.token, {
        method: 'PUT',
        body: JSON.stringify(siteSettings)
      });
      setSiteSettings({ ...emptySiteSettings, ...result.settings });
      setNotice(result.message || 'Store settings saved.');
    } catch (requestError) {
      setError(requestError.message || 'Unable to save store settings.');
    } finally {
      setBusy('');
    }
  };

  const tabs = [
    ['overview', 'Overview'],
    ['products', 'Products'],
    ['orders', 'Orders'],
    ['new-product', 'Add product'],
    ['accounts', 'Accounts'],
    ['new-account', 'Add account'],
    ['ads', 'Ads'],
    ['analytics', 'Analytics'],
    ['site-settings', 'Website settings']
  ];

  return (
    <main className="admin-page">
      <div className="admin-dashboard">
        <header className="admin-dashboard__header">
          <div>
            <span className="admin-panel__eyebrow">ShopHosh management</span>
            <h1>Admin dashboard</h1>
            <p>Manage products, inventory, and store accounts.</p>
          </div>
          <div className="admin-dashboard__header-actions">
            <span className="admin-panel__status"><span /> Admin workspace</span>
            <button className="admin-button admin-button--quiet" type="button" onClick={handleLogout}>Log out</button>
          </div>
        </header>

        <nav className="admin-tabs" aria-label="Admin sections">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={activeTab === id ? 'admin-tab is-active' : 'admin-tab'}
              aria-current={activeTab === id ? 'page' : undefined}
              onClick={() => { setActiveTab(id); setError(''); setNotice(''); }}
            >
              {label}
            </button>
          ))}
        </nav>

        {error && <p className="admin-feedback admin-feedback--error" role="alert">{error}</p>}
        {notice && <p className="admin-feedback" role="status">{notice}</p>}

        {loading ? (
          <div className="admin-empty-state" role="status">Loading store data…</div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <section className="admin-section" aria-labelledby="admin-overview-title">
                <div className="admin-section__heading">
                  <div><span className="admin-section__eyebrow">Store overview</span><h2 id="admin-overview-title">Your store at a glance</h2></div>
                  <button type="button" className="admin-button" onClick={loadDashboard}>Refresh data</button>
                </div>
                <div className="admin-stat-grid">
                  <article className="admin-stat-card"><span>Products</span><strong>{stats.products}</strong><small>Listed in your store</small></article>
                  <article className="admin-stat-card"><span>Inventory</span><strong>{stats.units}</strong><small>Total units in stock</small></article>
                  <article className="admin-stat-card"><span>Customers</span><strong>{stats.customers}</strong><small>Customer accounts</small></article>
                  <article className="admin-stat-card"><span>Admins</span><strong>{stats.admins}</strong><small>Store administrators</small></article>
                </div>
                <div className="admin-overview-grid">
                  <article className="admin-overview-card">
                    <span className="admin-section__eyebrow">Catalog</span>
                    <h3>Keep your products current</h3>
                    <p>Add a product, adjust available quantity, or remove an item from the catalog.</p>
                    <button type="button" className="admin-button admin-button--primary" onClick={() => setActiveTab('products')}>Manage products</button>
                  </article>
                  <article className="admin-overview-card admin-overview-card--warm">
                    <span className="admin-section__eyebrow">People</span>
                    <h3>Manage store access</h3>
                    <p>Create customer accounts or give a trusted team member admin access.</p>
                    <button type="button" className="admin-button admin-button--primary" onClick={() => setActiveTab('new-account')}>Create account</button>
                  </article>
                </div>
              </section>
            )}

            {activeTab === 'products' && (
              <section className="admin-section" aria-labelledby="admin-products-title">
                <div className="admin-section__heading"><div><span className="admin-section__eyebrow">Catalog</span><h2 id="admin-products-title">Products <span className="admin-count">{products.length}</span></h2></div><button type="button" className="admin-button admin-button--primary" onClick={() => setActiveTab('new-product')}>Add product</button></div>
                {products.length ? <div className="admin-product-list">
                  {products.map((product) => (
                    <article className="admin-product-row" key={product._id}>
                      <div className="admin-product-row__identity">
                        {product.imageUrl ? <img src={product.imageUrl} alt="" /> : <span className="admin-product-row__placeholder">H</span>}
                        <div><h3>{product.name}</h3><p>{product.category} · ₹{Number(product.price || 0).toFixed(2)}</p></div>
                      </div>
                      <div className="admin-product-row__controls">
                        <button className="admin-icon-button" type="button" aria-label={`Edit ${product.name}`} title="Edit product" onClick={() => startEditingProduct(product)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" /></svg></button>
                        <label>Quantity<input aria-label={`Quantity for ${product.name}`} type="number" min="0" step="1" value={stockEdits[product._id] ?? product.stock} onChange={(event) => setStockEdits((current) => ({ ...current, [product._id]: event.target.value }))} /></label>
                        <button className="admin-button" type="button" disabled={busy === `stock-${product._id}`} onClick={() => saveStock(product)}>{busy === `stock-${product._id}` ? 'Saving…' : 'Save stock'}</button>
                        <button className="admin-button admin-button--danger" type="button" disabled={busy === `delete-${product._id}`} onClick={() => deleteProduct(product)}>{busy === `delete-${product._id}` ? 'Deleting…' : 'Delete'}</button>
                      </div>
                    </article>
                  ))}
                </div> : <div className="admin-empty-state">No products yet. Add your first product to get started.</div>}
              </section>
            )}

            {activeTab === 'orders' && (
              <section className="admin-section" aria-labelledby="admin-orders-title">
                <div className="admin-section__heading"><div><span className="admin-section__eyebrow">Fulfillment</span><h2 id="admin-orders-title">Customer orders <span className="admin-count">{orders.length}</span></h2></div><button type="button" className="admin-button" onClick={loadDashboard}>Refresh data</button></div>
                {orders.length ? <div className="admin-order-list">{orders.map((order) => {
                  const customer = order.user && typeof order.user === 'object' ? order.user : {};
                  const paymentStatus = order.paymentStatus || (order.paymentId === 'completed' ? 'paid' : order.paymentId || 'pending');
                  return <article className="admin-order-card" key={order._id}>
                    <header className="admin-order-card__header"><div><span className="admin-section__eyebrow">Order</span><h3>#{String(order._id).slice(-8).toUpperCase()}</h3><p>{order.createdAt ? new Date(order.createdAt).toLocaleString() : 'Date unavailable'}</p></div><strong className="admin-order-total">{money(order.total)}</strong></header>
                    {order.status === 'cancelled' ? <p className="admin-order-cancelled">Order cancelled</p> : <ol className="admin-order-track">{orderStages.map((stage, index) => { const currentIndex = orderStages.findIndex((item) => item.id === order.status); return <li key={stage.id} className={index <= currentIndex ? 'is-complete' : ''}><span>{index < currentIndex ? '✓' : index + 1}</span><small>{stage.label}</small></li>; })}</ol>}
                    <div className="admin-order-customer"><div><span>Customer</span><strong>{customer.name || 'Customer details unavailable'}</strong></div><div><span>Email</span><strong>{customer.email || '—'}</strong></div><div><span>Mobile</span><strong>{customer.mobileNumber || '—'}</strong></div><div className="admin-order-customer__address"><span>Shipping address</span><strong>{order.shippingAddress || customer.address || 'No shipping address saved'}</strong></div></div>
                    <div className="admin-order-items"><h4>Items purchased</h4>{(order.items || []).map((item, index) => <div className="admin-order-item" key={`${item.product || item.name}-${index}`}><div><strong>{item.name}</strong><span>{item.quantity} × {money(item.unitPrice)}</span></div><strong>{money((Number(item.unitPrice) || 0) * (Number(item.quantity) || 0))}</strong></div>)}</div>
                    {order.paymentMethod === 'upi_manual' && <div className="admin-order-customer"><div><span>Manual UPI payment reference</span><strong>{order.paymentReference || 'Not provided'}</strong></div><div><span>Payment review</span><strong>{paymentStatus === 'paid' ? 'Verified' : 'Verify in your UPI account before marking paid'}</strong></div></div>}
                    <div className="admin-order-tracking-controls">
                      <label htmlFor={`tracking-${order._id}`}>Carrier tracking ID</label>
                      <div>
                        <input id={`tracking-${order._id}`} value={trackingEdits[order._id] || ''} maxLength={120} placeholder="Enter carrier tracking ID" onChange={(event) => setTrackingEdits((current) => ({ ...current, [order._id]: event.target.value }))} />
                        <button className="admin-button" type="button" disabled={busy === `tracking-${order._id}` || !(trackingEdits[order._id] || '').trim()} onClick={() => updateOrderField(order, 'tracking', trackingEdits[order._id])}>{busy === `tracking-${order._id}` ? 'Saving…' : 'Save tracking ID'}</button>
                      </div>
                    </div>
                    <footer className="admin-order-controls"><label>Payment status<select aria-label={`Payment status for order ${order._id}`} value={paymentStatus} disabled={busy === `payment-${order._id}`} onChange={(event) => updateOrderField(order, 'payment', event.target.value)}><option value="pending">Pending</option><option value="processing">Processing</option><option value="paid">Paid</option><option value="failed">Failed</option><option value="refunded">Refunded</option></select></label><label>Order status<select aria-label={`Order status for order ${order._id}`} value={order.status || 'pending'} disabled={busy === `order-${order._id}`} onChange={(event) => updateOrderField(order, 'order', event.target.value)}><option value="pending">Pending</option><option value="processing">Processing</option><option value="shipping">Shipping</option><option value="shipped">Shipped</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option></select></label></footer>
                    <div className="admin-order-tracking-controls">
                      <button className="admin-button" type="button" disabled={(paymentStatus !== 'paid' && order.paymentMethod !== 'cash_on_delivery') || busy === `invoice-${order._id}`} title={paymentStatus !== 'paid' && order.paymentMethod !== 'cash_on_delivery' ? 'Mark the order as paid before sending an invoice.' : undefined} onClick={() => sendInvoice(order)}>{busy === `invoice-${order._id}` ? 'Sending invoice…' : 'Send invoice'}</button>
                    </div>
                  </article>;
                })}</div> : <div className="admin-empty-state">No customer orders yet.</div>}
              </section>
            )}

            {activeTab === 'new-product' && (
              <section className="admin-section" aria-labelledby="admin-new-product-title">
                <div className="admin-section__heading"><div><span className="admin-section__eyebrow">Catalog</span><h2 id="admin-new-product-title">Create a product</h2></div></div>
                <form className="admin-form" onSubmit={submitProduct}>
                  <label>Product name<input required maxLength="120" value={productForm.name} onChange={(event) => setProductForm({ ...productForm, name: event.target.value })} /></label>
                  <label>Category<input required maxLength="80" placeholder="For example, Home or Electronics" value={productForm.category} onChange={(event) => setProductForm({ ...productForm, category: event.target.value })} /></label>
                  <label>Price (INR)<input required type="number" min="0.01" step="0.01" value={productForm.price} onChange={(event) => setProductForm({ ...productForm, price: event.target.value })} /></label>
                  <label>Quantity in stock<input required type="number" min="0" step="1" value={productForm.stock} onChange={(event) => setProductForm({ ...productForm, stock: event.target.value })} /></label>
                  <label className="admin-form__wide">Upload product image<input type="file" accept="image/*" onChange={(event) => setProductImageFile(event.target.files?.[0] || null)} />{productImageFile && <small className="admin-file-name">Selected: {productImageFile.name}</small>}</label>
                  <label className="admin-form__wide">Or use an image URL<input type="url" placeholder="https://…" value={productForm.imageUrl} onChange={(event) => setProductForm({ ...productForm, imageUrl: event.target.value })} /></label>
                  <label className="admin-form__wide">Description<textarea required rows="4" value={productForm.description} onChange={(event) => setProductForm({ ...productForm, description: event.target.value })} /></label>
                  <div className="admin-form__actions"><button className="admin-button" type="button" onClick={() => setActiveTab('products')}>Cancel</button><button className="admin-button admin-button--primary" type="submit" disabled={busy === 'create-product'}>{busy === 'create-product' ? 'Creating…' : 'Create product'}</button></div>
                </form>
              </section>
            )}

            {activeTab === 'accounts' && (
              <section className="admin-section" aria-labelledby="admin-accounts-title">
                <div className="admin-section__heading"><div><span className="admin-section__eyebrow">People</span><h2 id="admin-accounts-title">Accounts <span className="admin-count">{users.length}</span></h2></div><button type="button" className="admin-button admin-button--primary" onClick={() => setActiveTab('new-account')}>Create account</button></div>
                {users.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Name</th><th>Email</th><th>Account type</th><th>Verified</th><th>Actions</th></tr></thead><tbody>{users.map((account) => <tr key={account._id}><td>{account.name}</td><td>{account.email}</td><td><span className={`admin-role${account.role === 'admin' ? ' admin-role--admin' : ''}`}>{account.role || 'user'}</span></td><td>{account.verified ? 'Yes' : 'No'}</td><td><div className="admin-account-actions"><button className="admin-icon-button" type="button" aria-label={`Edit ${account.name}`} title="Edit account" onClick={() => startEditingAccount(account)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" /></svg></button><button className="admin-icon-button admin-icon-button--danger" type="button" aria-label={`Delete ${account.name}`} title="Delete account" disabled={account._id === user.id || account._id === user._id || busy === `delete-account-${account._id}`} onClick={() => deleteAccount(account)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="m19 6-1 14H6L5 6" /><path d="M10 11v5M14 11v5" /></svg></button></div></td></tr>)}</tbody></table></div> : <div className="admin-empty-state">No accounts found.</div>}
              </section>
            )}

            {activeTab === 'ads' && (
              <section className="admin-section" aria-labelledby="admin-ads-title">
                <div className="admin-section__heading">
                  <div><span className="admin-section__eyebrow">Homepage promotions</span><h2 id="admin-ads-title">Ads and discounts</h2></div>
                </div>
                <form className="admin-form admin-ad-form" onSubmit={saveAd}>
                  <label>Ad title<input required maxLength="100" placeholder="Weekend sale" value={adForm.title} onChange={(event) => setAdForm({ ...adForm, title: event.target.value })} /></label>
                  <label>Discount percent<input type="number" min="0" max="100" step="1" placeholder="0" value={adForm.discountPercent} onChange={(event) => setAdForm({ ...adForm, discountPercent: event.target.value })} /></label>
                  <label className="admin-form__wide">Ad message<input required maxLength="240" placeholder="Save on selected everyday essentials" value={adForm.message} onChange={(event) => setAdForm({ ...adForm, message: event.target.value })} /></label>
                  <label>Discount code<input maxLength="40" placeholder="Optional code" value={adForm.discountCode} onChange={(event) => setAdForm({ ...adForm, discountCode: event.target.value.toUpperCase() })} /></label>
                  <label>Homepage visibility<select value={adForm.active ? 'active' : 'hidden'} onChange={(event) => setAdForm({ ...adForm, active: event.target.value === 'active' })}><option value="active">Show on homepage</option><option value="hidden">Keep hidden</option></select></label>
                  <div className="admin-form__actions"><button className="admin-button" type="button" onClick={() => { setEditingAd(null); setAdForm(emptyAd); }}>Clear form</button><button className="admin-button admin-button--primary" type="submit" disabled={busy === 'save-ad'}>{busy === 'save-ad' ? 'Saving…' : editingAd ? 'Save ad' : 'Add ad'}</button></div>
                </form>
                <div className="admin-section__heading admin-ads-list-heading"><div><span className="admin-section__eyebrow">Manage promotions</span><h2>Saved ads <span className="admin-count">{ads.length}</span></h2></div></div>
                {ads.length ? <div className="admin-ad-list">{ads.map((ad) => <article className={`admin-ad-card${ad.active ? '' : ' admin-ad-card--hidden'}`} key={ad._id}><div className="admin-ad-card__copy"><div className="admin-ad-card__topline"><h3>{ad.title}</h3><span className={`admin-ad-state${ad.active ? ' admin-ad-state--active' : ''}`}>{ad.active ? 'Live' : 'Hidden'}</span></div><p>{ad.message}</p><div className="admin-ad-card__details">{Number(ad.discountPercent) > 0 && <strong>{ad.discountPercent}% off</strong>}{ad.discountCode && <span>Code: {ad.discountCode}</span>}</div></div><div className="admin-ad-card__actions"><button className="admin-button" type="button" onClick={() => editAd(ad)}>Edit</button><button className="admin-button" type="button" disabled={busy === `ad-${ad._id}`} onClick={() => toggleAd(ad)}>{ad.active ? 'Hide' : 'Publish'}</button><button className="admin-button admin-button--danger" type="button" disabled={busy === `delete-ad-${ad._id}`} onClick={() => removeAd(ad)}>Delete</button></div></article>)}</div> : <div className="admin-empty-state">No ads yet. Add a promotion above to show it on the homepage.</div>}
              </section>
            )}

            {activeTab === 'site-settings' && (
              <section className="admin-section" aria-labelledby="admin-site-settings-title">
                <div className="admin-section__heading">
                  <div><span className="admin-section__eyebrow">Storefront content</span><h2 id="admin-site-settings-title">Website settings</h2></div>
                  <p>Edit public storefront details. Never enter account passwords, API keys, or private credentials here.</p>
                </div>
                <form className="admin-form" onSubmit={saveSiteSettings}>
                  <label>Website name<input required maxLength="80" value={siteSettings.siteName} onChange={(event) => setSiteSettings({ ...siteSettings, siteName: event.target.value })} /></label>
                  <label>Tagline<input maxLength="160" value={siteSettings.siteTagline} onChange={(event) => setSiteSettings({ ...siteSettings, siteTagline: event.target.value })} /></label>
                  <label className="admin-form__wide">Website description / search description<textarea rows="2" maxLength="320" value={siteSettings.metaDescription} onChange={(event) => setSiteSettings({ ...siteSettings, metaDescription: event.target.value })} /></label>
                  <label>About heading<input maxLength="160" value={siteSettings.aboutHeading} onChange={(event) => setSiteSettings({ ...siteSettings, aboutHeading: event.target.value })} /></label>
                  <label className="admin-form__wide">About content<textarea rows="4" maxLength="12000" value={siteSettings.aboutContent} onChange={(event) => setSiteSettings({ ...siteSettings, aboutContent: event.target.value })} /></label>
                  <label className="admin-form__wide">More about the store<textarea rows="4" maxLength="12000" value={siteSettings.aboutExtra} onChange={(event) => setSiteSettings({ ...siteSettings, aboutExtra: event.target.value })} /></label>
                  <label>Contact heading<input maxLength="160" value={siteSettings.contactHeading} onChange={(event) => setSiteSettings({ ...siteSettings, contactHeading: event.target.value })} /></label>
                  <label>Public contact email<input type="email" maxLength="254" value={siteSettings.contactEmail} onChange={(event) => setSiteSettings({ ...siteSettings, contactEmail: event.target.value })} /></label>
                  <label>Public contact phone<input type="tel" maxLength="30" value={siteSettings.contactPhone} onChange={(event) => setSiteSettings({ ...siteSettings, contactPhone: event.target.value })} /></label>
                  <label>Invoice email shown to customers<input type="email" maxLength="254" value={siteSettings.invoiceEmail} onChange={(event) => setSiteSettings({ ...siteSettings, invoiceEmail: event.target.value })} /></label>
                  <label>Invoice phone shown to customers<input type="tel" maxLength="30" value={siteSettings.invoicePhone} onChange={(event) => setSiteSettings({ ...siteSettings, invoicePhone: event.target.value })} /></label>
                  <label className="admin-form__wide">Contact page content<textarea rows="3" maxLength="6000" value={siteSettings.contactContent} onChange={(event) => setSiteSettings({ ...siteSettings, contactContent: event.target.value })} /></label>
                  <label className="admin-form__wide">Return policy<textarea rows="7" maxLength="12000" value={siteSettings.returnPolicy} onChange={(event) => setSiteSettings({ ...siteSettings, returnPolicy: event.target.value })} /></label>
                  <label className="admin-form__wide">Disclaimer<textarea rows="7" maxLength="12000" value={siteSettings.disclaimer} onChange={(event) => setSiteSettings({ ...siteSettings, disclaimer: event.target.value })} /></label>
                  <label>UPI ID<input maxLength="256" placeholder="name@bank" value={siteSettings.upiId} onChange={(event) => setSiteSettings({ ...siteSettings, upiId: event.target.value })} /></label>
                  <label>UPI account holder / payee name<input maxLength="120" value={siteSettings.upiPayeeName} onChange={(event) => setSiteSettings({ ...siteSettings, upiPayeeName: event.target.value })} /></label>
                  <label className="admin-form__wide">UPI payment instructions<textarea rows="3" maxLength="2000" value={siteSettings.upiInstructions} onChange={(event) => setSiteSettings({ ...siteSettings, upiInstructions: event.target.value })} /></label>
                  <div className="admin-form__wide admin-empty-state">Manual UPI orders remain pending until you verify the reference in your UPI app and mark payment as paid under Orders. Do not mark an unverified payment as paid.</div>
                  <div className="admin-form__actions"><button className="admin-button admin-button--primary" type="submit" disabled={busy === 'save-site-settings'}>{busy === 'save-site-settings' ? 'Saving…' : 'Save website settings'}</button></div>
                </form>
              </section>
            )}

            {activeTab === 'analytics' && (
              <section className="admin-section" aria-labelledby="admin-analytics-title">
                <div className="admin-section__heading">
                  <div><span className="admin-section__eyebrow">Store performance</span><h2 id="admin-analytics-title">Analytics</h2></div>
                  <button type="button" className="admin-button" onClick={loadDashboard}>Refresh data</button>
                </div>
                <div className="admin-stat-grid admin-stat-grid--analytics">
                  <article className="admin-stat-card"><span>Total orders</span><strong>{analytics?.totals?.orders ?? 0}</strong><small>All order statuses</small></article>
                  <article className="admin-stat-card"><span>Paid revenue</span><strong>{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(analytics?.totals?.paidRevenue || 0)}</strong><small>Successful payments</small></article>
                  <article className="admin-stat-card"><span>Paid orders</span><strong>{analytics?.totals?.paidPayments ?? 0}</strong><small>Completed payments</small></article>
                  <article className="admin-stat-card"><span>Average paid order</span><strong>{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(analytics?.totals?.averagePaidOrderValue || 0)}</strong><small>Average order value</small></article>
                </div>
                <div className="admin-analytics-grid">
                  <section className="admin-analytics-card" aria-labelledby="admin-monthly-title">
                    <h3 id="admin-monthly-title">Monthly paid revenue</h3>
                    {(analytics?.monthlyPaidRevenue || []).length ? <div className="admin-revenue-list">{analytics.monthlyPaidRevenue.slice(-6).map((month) => {
                      const maxRevenue = Math.max(...analytics.monthlyPaidRevenue.slice(-6).map((entry) => Number(entry.revenue) || 0), 1);
                      const monthName = new Date(Number(month.year), Number(month.month) - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
                      return <div className="admin-revenue-row" key={`${month.year}-${month.month}`}><span>{monthName}</span><div className="admin-revenue-track"><span style={{ width: `${Math.max(5, (Number(month.revenue) / maxRevenue) * 100)}%` }} /></div><strong>{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(month.revenue || 0)}</strong></div>;
                    })}</div> : <p className="admin-analytics-empty">Paid revenue will appear here after the first successful payment.</p>}
                  </section>
                  <section className="admin-analytics-card" aria-labelledby="admin-status-title">
                    <h3 id="admin-status-title">Orders by status</h3>
                    {(analytics?.ordersByStatus || []).length ? <div className="admin-status-list">{analytics.ordersByStatus.map((item) => <div className="admin-status-row" key={item.status}><span>{item.status}</span><strong>{item.count}</strong></div>)}</div> : <p className="admin-analytics-empty">No orders have been placed yet.</p>}
                  </section>
                </div>
                <section className="admin-analytics-card admin-top-products" aria-labelledby="admin-top-products-title">
                  <h3 id="admin-top-products-title">Top products by units sold</h3>
                  {(analytics?.topProductsByUnitsSold || []).length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Product</th><th>Units sold</th><th>Revenue</th></tr></thead><tbody>{analytics.topProductsByUnitsSold.map((item) => <tr key={item.productId || item.name}><td>{item.name || 'Product'}</td><td>{item.unitsSold}</td><td>{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(item.revenue || 0)}</td></tr>)}</tbody></table></div> : <p className="admin-analytics-empty">Product sales will appear here after orders are placed.</p>}
                </section>
              </section>
            )}

            {activeTab === 'new-account' && (
              <section className="admin-section" aria-labelledby="admin-new-account-title">
                <div className="admin-section__heading"><div><span className="admin-section__eyebrow">People</span><h2 id="admin-new-account-title">Create an account</h2></div></div>
                <form className="admin-form admin-form--account" onSubmit={submitAccount}>
                  <label>Full name<input required maxLength="100" autoComplete="name" value={accountForm.name} onChange={(event) => setAccountForm({ ...accountForm, name: event.target.value })} /></label>
                  <label>Email address<input required type="email" autoComplete="email" value={accountForm.email} onChange={(event) => setAccountForm({ ...accountForm, email: event.target.value })} /></label>
                  <label className="admin-form__password-field"><span>Password</span><span className="admin-password-control"><input required type={showPassword ? 'text' : 'password'} minLength="8" autoComplete="new-password" value={accountForm.password} onChange={(event) => setAccountForm({ ...accountForm, password: event.target.value })} /><button className="admin-password-control__toggle" type="button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>{showPassword ? 'Hide' : 'Show'}</button></span></label>
                  <label>Account type<select value={accountForm.role} onChange={(event) => setAccountForm({ ...accountForm, role: event.target.value })}><option value="user">Customer</option><option value="admin">Admin</option></select></label>
                  <p className="admin-form__hint">Accounts created here are verified immediately. Share the temporary password with the account owner securely.</p>
                  <div className="admin-form__actions"><button className="admin-button" type="button" onClick={() => setActiveTab('accounts')}>Cancel</button><button className="admin-button admin-button--primary" type="submit" disabled={busy === 'create-account'}>{busy === 'create-account' ? 'Creating…' : 'Create account'}</button></div>
                </form>
              </section>
            )}
          </>
        )}
        {editingAccount && (
          <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditingAccount(null); }}>
            <section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="admin-edit-account-title">
              <div className="admin-modal__heading"><div><span className="admin-section__eyebrow">Account settings</span><h2 id="admin-edit-account-title">Edit account</h2></div><button className="admin-icon-button" type="button" aria-label="Close edit form" onClick={() => setEditingAccount(null)}>×</button></div>
              <form className="admin-form" onSubmit={saveAccountEdit}>
                <label>Full name<input required maxLength="100" value={editForm.name} onChange={(event) => setEditForm({ ...editForm, name: event.target.value })} /></label>
                <label>Email address<input required type="email" value={editForm.email} onChange={(event) => setEditForm({ ...editForm, email: event.target.value })} /></label>
                <label>Account type<select value={editForm.role} onChange={(event) => setEditForm({ ...editForm, role: event.target.value })}><option value="user">Customer</option><option value="admin">Admin</option></select></label>
                <label className="admin-form__password-field"><span>New password <span className="admin-optional">(optional)</span></span><span className="admin-password-control"><input type={showEditPassword ? 'text' : 'password'} minLength="8" autoComplete="new-password" placeholder="Leave blank to keep current" value={editForm.password} onChange={(event) => setEditForm({ ...editForm, password: event.target.value })} /><button className="admin-password-control__toggle" type="button" onClick={() => setShowEditPassword((shown) => !shown)} aria-label={showEditPassword ? 'Hide new password' : 'Show new password'} aria-pressed={showEditPassword}>{showEditPassword ? 'Hide' : 'Show'}</button></span></label>
                <div className="admin-form__actions"><button className="admin-button" type="button" onClick={() => setEditingAccount(null)}>Cancel</button><button className="admin-button admin-button--primary" type="submit" disabled={busy === `edit-${editingAccount._id}`}>{busy === `edit-${editingAccount._id}` ? 'Saving…' : 'Save changes'}</button></div>
              </form>
            </section>
          </div>
        )}
        {editingProduct && (
          <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditingProduct(null); }}>
            <section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="admin-edit-product-title">
              <div className="admin-modal__heading"><div><span className="admin-section__eyebrow">Catalog settings</span><h2 id="admin-edit-product-title">Edit product</h2></div><button className="admin-icon-button" type="button" aria-label="Close edit form" onClick={() => setEditingProduct(null)}>×</button></div>
              {editingProduct.imageUrl && <div className="admin-edit-product__current-image"><img src={editingProduct.imageUrl} alt={`Current ${editingProduct.name}`} /><span>Current product image</span></div>}
              <form className="admin-form" onSubmit={saveProductEdit}>
                <label>Product name<input required maxLength="120" value={editProductForm.name} onChange={(event) => setEditProductForm({ ...editProductForm, name: event.target.value })} /></label>
                <label>Category<input required maxLength="80" value={editProductForm.category} onChange={(event) => setEditProductForm({ ...editProductForm, category: event.target.value })} /></label>
                <label>Price (INR)<input required type="number" min="0.01" step="0.01" value={editProductForm.price} onChange={(event) => setEditProductForm({ ...editProductForm, price: event.target.value })} /></label>
                <label>Quantity in stock<input required type="number" min="0" step="1" value={editProductForm.stock} onChange={(event) => setEditProductForm({ ...editProductForm, stock: event.target.value })} /></label>
                <label className="admin-form__wide">Description<textarea required rows="4" value={editProductForm.description} onChange={(event) => setEditProductForm({ ...editProductForm, description: event.target.value })} /></label>
                <label className="admin-form__wide">Upload replacement image<input type="file" accept="image/*" onChange={(event) => setEditProductImageFile(event.target.files?.[0] || null)} />{editProductImageFile && <small className="admin-file-name">Selected: {editProductImageFile.name}</small>}</label>
                <label className="admin-form__wide">Or edit image URL<input type="url" placeholder="https://…" value={editProductForm.imageUrl} onChange={(event) => setEditProductForm({ ...editProductForm, imageUrl: event.target.value })} /></label>
                <div className="admin-form__actions"><button className="admin-button" type="button" onClick={() => setEditingProduct(null)}>Cancel</button><button className="admin-button admin-button--primary" type="submit" disabled={busy === `edit-product-${editingProduct._id}`}>{busy === `edit-product-${editingProduct._id}` ? 'Saving…' : 'Save product'}</button></div>
              </form>
            </section>
          </div>
        )}
      </div>
    </main>
  );
};

export default Admin;
