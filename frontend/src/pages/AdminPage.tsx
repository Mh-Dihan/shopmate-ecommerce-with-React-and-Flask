import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { adminAPI } from '../services/api';
import { AdminDashboard, Order, Product, User } from '../types';
import './AdminPage.css';

const ORDER_STATUSES: Order['status'][] = ['pending', 'processing', 'shipped', 'delivered', 'canceled'];
const ORDER_STATUS_LABELS: Record<Order['status'], string> = {
  pending: 'Order Confirmed',
  processing: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  canceled: 'Canceled',
};
const BADGE_OPTIONS: Array<Product['badge'] | ''> = ['', 'New', 'Sale', 'Limited'];
const EMPTY_PRODUCT_FORM = {
  name: '',
  price: '',
  originalPrice: '',
  category: '',
  description: '',
  tags: '',
  badge: '' as Product['badge'] | '',
  inStock: true,
};

export default function AdminPage() {
  const { isAuthenticated, user } = useAuth();
  const [dashboard, setDashboard] = useState<AdminDashboard | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [imageDrafts, setImageDrafts] = useState<Record<number, string>>({});
  const [imageFiles, setImageFiles] = useState<Record<number, File | null>>({});
  const [trackingTimeDrafts, setTrackingTimeDrafts] = useState<Record<number, string>>({});
  const [newProduct, setNewProduct] = useState(EMPTY_PRODUCT_FORM);
  const [newProductImageFile, setNewProductImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createProductError, setCreateProductError] = useState('');
  const [savingId, setSavingId] = useState<string>('');
  const activeOrders = orders.filter((order) => order.status !== 'delivered' && order.status !== 'canceled');
  const deliveredOrders = orders.filter((order) => order.status === 'delivered');
  const canceledOrders = orders.filter((order) => order.status === 'canceled');

  const getStatusTrackingValue = useCallback((order: Order, status: Order['status']) =>
    order.trackingHistory?.[status] || (status === 'pending' ? order.createdAt : '')
  , []);

  const getCurrentTrackingValue = useCallback((order: Order) =>
    getStatusTrackingValue(order, order.status) || order.trackingUpdatedAt || order.createdAt
  , [getStatusTrackingValue]);

  const formatAdminTime = (value?: string) => {
    if (!value) return 'Not updated yet';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Not updated yet';
    return date.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  const toDateTimeLocalValue = (value?: string) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const offset = date.getTimezoneOffset();
    const local = new Date(date.getTime() - offset * 60000);
    return local.toISOString().slice(0, 16);
  };

  const nowDateTimeLocal = () => {
    const now = new Date();
    const offset = now.getTimezoneOffset();
    return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 16);
  };

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'admin') {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError('');

    Promise.all([
      adminAPI.getDashboard(),
      adminAPI.getOrders(),
      adminAPI.getProducts(),
      adminAPI.getUsers(),
    ])
      .then(([dashboardRes, ordersRes, productsRes, usersRes]) => {
        if (!active) return;
        setDashboard(dashboardRes.data);
        setOrders(ordersRes.data);
        setProducts(productsRes.data);
        setUsers(usersRes.data);
        setImageDrafts(
          Object.fromEntries(productsRes.data.map((product) => [product.id, product.image]))
        );
        setTrackingTimeDrafts(
          Object.fromEntries(
            ordersRes.data.map((order) => [order.id, toDateTimeLocalValue(getCurrentTrackingValue(order))])
          )
        );
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || 'Unable to load the admin panel.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [getCurrentTrackingValue, isAuthenticated, user?.role]);

  const updateOrderStatus = async (orderId: number, status: Order['status']) => {
    setSavingId(`order-${orderId}`);
    try {
      const res = await adminAPI.updateOrder(orderId, status, trackingTimeDrafts[orderId]);
      setOrders((current) => current.map((order) => (order.id === orderId ? res.data : order)));
      setDashboard((current) =>
        current
          ? { ...current, recentOrders: current.recentOrders.map((order) => (order.id === orderId ? res.data : order)) }
          : current
      );
      setTrackingTimeDrafts((current) => ({
        ...current,
        [orderId]: toDateTimeLocalValue(getCurrentTrackingValue(res.data)),
      }));
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to update the order.');
    } finally {
      setSavingId('');
    }
  };

  const moveDeliveredOrderToRecent = async (order: Order) => {
    setTrackingTimeDrafts((current) => ({
      ...current,
      [order.id]: current[order.id] || toDateTimeLocalValue(getCurrentTrackingValue(order)),
    }));
    await updateOrderStatus(order.id, 'shipped');
  };

  const moveCanceledOrderToRecent = async (order: Order) => {
    setTrackingTimeDrafts((current) => ({
      ...current,
      [order.id]: current[order.id] || toDateTimeLocalValue(getCurrentTrackingValue(order)),
    }));
    await updateOrderStatus(order.id, 'pending');
  };

  const toggleInventory = async (product: Product) => {
    setSavingId(`product-${product.id}`);
    try {
      const res = await adminAPI.updateProduct(product.id, { inStock: !product.inStock });
      setProducts((current) => current.map((row) => (row.id === product.id ? res.data : row)));
      setDashboard((current) =>
        current
          ? {
            ...current,
            inventoryAlerts: current.inventoryAlerts
              .filter((row) => row.id !== product.id)
              .concat(!res.data.inStock ? [res.data] : []),
          }
          : current
      );
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to update inventory.');
    } finally {
      setSavingId('');
    }
  };

  const uploadExistingProductImage = async (product: Product) => {
    const file = imageFiles[product.id];
    if (!file) return;

    setSavingId(`upload-image-${product.id}`);
    try {
      const uploadRes = await adminAPI.uploadProductImage(file);
      setImageDrafts((current) => ({ ...current, [product.id]: uploadRes.data.url }));
      const res = await adminAPI.updateProduct(product.id, { image: uploadRes.data.url });
      setProducts((current) => current.map((row) => (row.id === product.id ? res.data : row)));
      setImageDrafts((current) => ({ ...current, [product.id]: res.data.image }));
      setImageFiles((current) => ({ ...current, [product.id]: null }));
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to upload product image.');
    } finally {
      setSavingId('');
    }
  };

  const createProduct = async () => {
    setSavingId('create-product');
    setError('');
    setCreateProductError('');
    try {
      let image = '';
      if (newProductImageFile) {
        const uploadRes = await adminAPI.uploadProductImage(newProductImageFile);
        image = uploadRes.data.url;
      }

      const res = await adminAPI.createProduct({
        name: newProduct.name,
        price: Number(newProduct.price),
        originalPrice: newProduct.originalPrice ? Number(newProduct.originalPrice) : null,
        category: newProduct.category,
        description: newProduct.description,
        image,
        tags: newProduct.tags,
        badge: newProduct.badge,
        inStock: newProduct.inStock,
      });
      setProducts((current) => [res.data, ...current]);
      setImageDrafts((current) => ({ ...current, [res.data.id]: res.data.image }));
      setDashboard((current) =>
        current
          ? {
            ...current,
            stats: { ...current.stats, products: current.stats.products + 1 },
            inventoryAlerts: !res.data.inStock ? [res.data, ...current.inventoryAlerts] : current.inventoryAlerts,
          }
          : current
      );
      setNewProduct(EMPTY_PRODUCT_FORM);
      setNewProductImageFile(null);
    } catch (err: any) {
      setCreateProductError(err.response?.data?.message || 'Unable to create product.');
    } finally {
      setSavingId('');
    }
  };

  const removeProduct = async (product: Product) => {
    setSavingId(`delete-${product.id}`);
    setError('');
    try {
      await adminAPI.deleteProduct(product.id);
      setProducts((current) => current.filter((row) => row.id !== product.id));
      setImageDrafts((current) => {
        const next = { ...current };
        delete next[product.id];
        return next;
      });
      setDashboard((current) =>
        current
          ? {
            ...current,
            stats: { ...current.stats, products: Math.max(0, current.stats.products - 1) },
            inventoryAlerts: current.inventoryAlerts.filter((row) => row.id !== product.id),
          }
          : current
      );
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to remove product.');
    } finally {
      setSavingId('');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="adminpage adminpage--empty container">
        <h1 className="adminpage__title">Admin Panel</h1>
        <p className="adminpage__sub">Sign in with an admin account to manage the store.</p>
        <Link to="/login?redirect=/admin" className="btn btn-gold">Sign In</Link>
      </div>
    );
  }

  if (user?.role !== 'admin') {
    return (
      <div className="adminpage adminpage--empty container">
        <h1 className="adminpage__title">Admin Panel</h1>
        <p className="adminpage__sub">Your account does not have access to the admin dashboard.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="adminpage container">
        <h1 className="adminpage__title">Admin Panel</h1>
        <p className="adminpage__sub">Loading store analytics...</p>
      </div>
    );
  }

  return (
    <div className="adminpage">
      <div className="container">
        <div className="adminpage__hero">
          <div>
            <span className="section-label">Store Control</span>
            <h1 className="adminpage__title">Admin Panel</h1>
            <p className="adminpage__sub">Monitor sales, manage orders, and keep inventory current.</p>
          </div>
          <div className="adminpage__hero-note">
            <span>Admin account</span>
            <strong>{user.email}</strong>
          </div>
        </div>

        {error && <div className="adminpage__error">{error}</div>}

        <section className="adminpage__stats">
          {dashboard && [
            ['Users', dashboard.stats.users],
            ['Products', dashboard.stats.products],
            ['Orders', dashboard.stats.orders],
            ['Revenue', `$${dashboard.stats.revenue.toFixed(2)}`],
          ].map(([label, value]) => (
            <article key={label} className="adminpage__stat">
              <span className="adminpage__stat-label">{label}</span>
              <strong className="adminpage__stat-value">{value}</strong>
            </article>
          ))}
        </section>

        <section className="adminpage__panel adminpage__panel--create">
          <div className="adminpage__panel-head">
            <h2>Add Product</h2>
            <span>Create a new listing</span>
          </div>
          {createProductError && (
            <div className="adminpage__notice" role="alert">
              <div>
                <strong>Product not added</strong>
                <span>{createProductError}</span>
              </div>
              <button
                type="button"
                className="adminpage__notice-close"
                aria-label="Dismiss product error"
                onClick={() => setCreateProductError('')}
              >
                x
              </button>
            </div>
          )}
          <div className="adminpage__create-grid">
            <input className="adminpage__input" placeholder="Product name" value={newProduct.name} onChange={(e) => setNewProduct((current) => ({ ...current, name: e.target.value }))} />
            <input className="adminpage__input" placeholder="Category" value={newProduct.category} onChange={(e) => setNewProduct((current) => ({ ...current, category: e.target.value }))} />
            <input className="adminpage__input" type="number" min="0" step="0.01" placeholder="Price" value={newProduct.price} onChange={(e) => setNewProduct((current) => ({ ...current, price: e.target.value }))} />
            <input className="adminpage__input" type="number" min="0" step="0.01" placeholder="Original price" value={newProduct.originalPrice} onChange={(e) => setNewProduct((current) => ({ ...current, originalPrice: e.target.value }))} />
            <label className="adminpage__upload">
              <span>Upload image from your device</span>
              <input
                className="adminpage__input"
                type="file"
                accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                onChange={(e) => setNewProductImageFile(e.target.files?.[0] || null)}
              />
            </label>
            <span className="adminpage__field-note">Upload a file directly from your computer for the product image.</span>
            <input className="adminpage__input adminpage__input--wide" placeholder="Tags separated by commas" value={newProduct.tags} onChange={(e) => setNewProduct((current) => ({ ...current, tags: e.target.value }))} />
            <textarea className="adminpage__input adminpage__input--wide adminpage__textarea" placeholder="Product description" value={newProduct.description} onChange={(e) => setNewProduct((current) => ({ ...current, description: e.target.value }))} />
            <select className="adminpage__select" value={newProduct.badge} onChange={(e) => setNewProduct((current) => ({ ...current, badge: e.target.value as Product['badge'] | '' }))}>
              <option value="">No badge</option>
              {BADGE_OPTIONS.filter(Boolean).map((badge) => (
                <option key={badge} value={badge!}>{badge}</option>
              ))}
            </select>
            <label className="adminpage__checkbox">
              <input type="checkbox" checked={newProduct.inStock} onChange={(e) => setNewProduct((current) => ({ ...current, inStock: e.target.checked }))} />
              In stock
            </label>
          </div>
          <button className="btn btn-gold adminpage__create-btn" disabled={savingId === 'create-product'} onClick={createProduct}>
            {savingId === 'create-product' ? 'Adding...' : 'Add Product'}
          </button>
        </section>

        <div className="adminpage__grid">
          <section className="adminpage__panel">
            <div className="adminpage__panel-head">
              <h2>Recent Orders</h2>
              <span>{activeOrders.length} active</span>
            </div>
            <div className="adminpage__order-list">
              {activeOrders.slice(0, 8).map((order) => {
                const activeIndex = ORDER_STATUSES.indexOf(order.status);
                return (
                  <article key={order.id} className="adminpage__order-card">
                    <div className="adminpage__order-top">
                      <div>
                        <strong className="adminpage__order-id">Order #{order.id}</strong>
                        <span className="adminpage__order-meta">
                          {order.userName || 'Customer'} | {order.userEmail}
                        </span>
                      </div>
                      <div className="adminpage__order-price-block">
                        <strong className="adminpage__order-total">${order.total.toFixed(2)}</strong>
                        <span className="adminpage__order-meta">
                          Updated {formatAdminTime(getCurrentTrackingValue(order))}
                        </span>
                      </div>
                    </div>

                    <div className="adminpage__order-roadmap">
                      {ORDER_STATUSES.map((status, index) => (
                        <div key={status} className="adminpage__order-step">
                          <div className={`adminpage__order-node ${index <= activeIndex ? 'is-active' : ''}`}>
                            <span>{index + 1}</span>
                          </div>
                          {index < ORDER_STATUSES.length - 1 && (
                            <span className={`adminpage__order-line ${index < activeIndex ? 'is-active' : ''}`} />
                          )}
                          <div className="adminpage__order-step-copy">
                            <strong>{ORDER_STATUS_LABELS[status]}</strong>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="adminpage__order-controls">
                      <div className="adminpage__order-stamp">
                        <span>Created</span>
                        <strong>{formatAdminTime(order.createdAt)}</strong>
                      </div>
                      <div className="adminpage__order-stamp">
                        <span>Tracking timestamp</span>
                        <strong>{formatAdminTime(getCurrentTrackingValue(order))}</strong>
                      </div>
                      <label className="adminpage__order-timestamp">
                        <span>Edit timestamp</span>
                        <input
                          type="datetime-local"
                          className="adminpage__input adminpage__input--timestamp"
                          value={trackingTimeDrafts[order.id] || ''}
                          min={toDateTimeLocalValue(order.createdAt)}
                          max={nowDateTimeLocal()}
                          onChange={(e) =>
                            setTrackingTimeDrafts((current) => ({ ...current, [order.id]: e.target.value }))
                          }
                        />
                      </label>
                      <select
                        value={order.status}
                        disabled={savingId === `order-${order.id}`}
                        onChange={(e) => updateOrderStatus(order.id, e.target.value as Order['status'])}
                        className="adminpage__select adminpage__select--status"
                      >
                        {ORDER_STATUSES.map((status) => (
                          <option key={status} value={status}>{ORDER_STATUS_LABELS[status]}</option>
                        ))}
                      </select>
                    </div>
                  </article>
                );
              })}
              {!activeOrders.length && (
                <p className="adminpage__empty-note">No active orders in tracking.</p>
              )}
            </div>
          </section>

          <section className="adminpage__panel">
            <div className="adminpage__panel-head">
              <h2>Inventory Alerts</h2>
              <span>{dashboard?.inventoryAlerts.length || 0} flagged</span>
            </div>
            <div className="adminpage__list">
              {(dashboard?.inventoryAlerts.length ? dashboard.inventoryAlerts : products.filter((product) => !product.inStock).slice(0, 6)).map((product) => (
                <article key={product.id} className="adminpage__list-item">
                  <div>
                    <strong>{product.name}</strong>
                    <span>{product.category}</span>
                  </div>
                  <button
                    className="btn btn-outline adminpage__action"
                    disabled={savingId === `product-${product.id}`}
                    onClick={() => toggleInventory(product)}
                  >
                    Mark In Stock
                  </button>
                </article>
              ))}
              {!(dashboard?.inventoryAlerts.length || products.some((product) => !product.inStock)) && (
                <p className="adminpage__empty-note">No out-of-stock alerts right now.</p>
              )}
            </div>
          </section>
        </div>

        <section className="adminpage__panel adminpage__panel--delivered">
          <div className="adminpage__panel-head">
            <h2>Delivered Orders</h2>
            <span>{deliveredOrders.length} completed</span>
          </div>
          <div className="adminpage__list">
            {deliveredOrders.slice(0, 10).map((order) => (
              <article key={order.id} className="adminpage__list-item adminpage__list-item--delivered">
                <div>
                  <strong>Order #{order.id}</strong>
                  <span>{order.userName || 'Customer'} | {order.userEmail}</span>
                  <span>{order.items.length} item{order.items.length !== 1 ? 's' : ''} | ${order.total.toFixed(2)}</span>
                </div>
                <div className="adminpage__delivered-side">
                  <span className="adminpage__pill">Delivered</span>
                  <span className="adminpage__delivered-time">
                    {formatAdminTime(getCurrentTrackingValue(order))}
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline adminpage__action adminpage__action--delivered"
                    disabled={savingId === `order-${order.id}`}
                    onClick={() => moveDeliveredOrderToRecent(order)}
                  >
                    {savingId === `order-${order.id}` ? 'Moving...' : 'Edit In Recent Orders'}
                  </button>
                </div>
              </article>
            ))}
            {!deliveredOrders.length && (
              <p className="adminpage__empty-note">Delivered orders will appear here.</p>
            )}
          </div>
        </section>

        <section className="adminpage__panel adminpage__panel--delivered">
          <div className="adminpage__panel-head">
            <h2>Canceled Orders</h2>
            <span>{canceledOrders.length} canceled</span>
          </div>
          <div className="adminpage__list">
            {canceledOrders.slice(0, 10).map((order) => (
              <article key={order.id} className="adminpage__list-item adminpage__list-item--delivered">
                <div>
                  <strong>Order #{order.id}</strong>
                  <span>{order.userName || 'Customer'} | {order.userEmail}</span>
                  <span>{order.items.length} item{order.items.length !== 1 ? 's' : ''} | ${order.total.toFixed(2)}</span>
                </div>
                <div className="adminpage__delivered-side">
                  <span className="adminpage__pill adminpage__pill--danger">Canceled</span>
                  <span className="adminpage__delivered-time">
                    {formatAdminTime(getCurrentTrackingValue(order))}
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline adminpage__action adminpage__action--delivered"
                    disabled={savingId === `order-${order.id}`}
                    onClick={() => moveCanceledOrderToRecent(order)}
                  >
                    {savingId === `order-${order.id}` ? 'Moving...' : 'Edit In Recent Orders'}
                  </button>
                </div>
              </article>
            ))}
            {!canceledOrders.length && (
              <p className="adminpage__empty-note">Canceled orders will appear here.</p>
            )}
          </div>
        </section>

        <div className="adminpage__grid adminpage__grid--bottom">
          <section className="adminpage__panel">
            <div className="adminpage__panel-head">
              <h2>Products</h2>
              <span>{products.length} listed</span>
            </div>
            <div className="adminpage__list adminpage__list--products">
              {products.map((product) => (
                <article key={product.id} className="adminpage__list-item adminpage__list-item--product">
                  <div className="adminpage__product-preview">
                    <img src={imageDrafts[product.id] || product.image} alt={product.name} className="adminpage__product-img" referrerPolicy="no-referrer" />
                  </div>
                  <div className="adminpage__product-details">
                    <strong>{product.name}</strong>
                    <span>${product.price.toFixed(2)} | {product.inStock ? 'In stock' : 'Out of stock'}</span>
                    <input
                      className="adminpage__input"
                      type="text"
                      value={imageDrafts[product.id] || product.image}
                      readOnly
                    />
                    <label className="adminpage__upload adminpage__upload--inline">
                      <span>Upload a new image</span>
                      <input
                        className="adminpage__input"
                        type="file"
                        accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                        onChange={(e) =>
                          setImageFiles((current) => ({ ...current, [product.id]: e.target.files?.[0] || null }))
                        }
                      />
                    </label>
                  </div>
                  <div className="adminpage__product-actions">
                    <button
                      className="btn btn-gold adminpage__action"
                      disabled={savingId === `upload-image-${product.id}` || !imageFiles[product.id]}
                      onClick={() => uploadExistingProductImage(product)}
                    >
                      {savingId === `upload-image-${product.id}` ? 'Uploading...' : 'Upload Image'}
                    </button>
                    <button
                      className={`btn ${product.inStock ? 'btn-outline' : 'btn-gold'} adminpage__action`}
                      disabled={savingId === `product-${product.id}`}
                      onClick={() => toggleInventory(product)}
                    >
                      {product.inStock ? 'Disable Stock' : 'Restore Stock'}
                    </button>
                    <button
                      className="btn btn-outline adminpage__action adminpage__action--danger"
                      disabled={savingId === `delete-${product.id}`}
                      onClick={() => removeProduct(product)}
                    >
                      Remove Product
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="adminpage__panel">
            <div className="adminpage__panel-head">
              <h2>Customers</h2>
              <span>{users.length} accounts</span>
            </div>
            <div className="adminpage__list">
              {users.slice(0, 8).map((account) => (
                <article key={account.id} className="adminpage__list-item">
                  <div>
                    <strong>{account.name}</strong>
                    <span>{account.email}</span>
                  </div>
                  <span className={`adminpage__pill ${account.role === 'admin' ? 'adminpage__pill--admin' : ''}`}>
                    {account.role || 'customer'}
                  </span>
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
