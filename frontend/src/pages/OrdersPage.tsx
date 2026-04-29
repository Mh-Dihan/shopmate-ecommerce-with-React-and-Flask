import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { orderAPI } from '../services/api';
import { Order } from '../types';
import './OrdersPage.css';

const ORDER_STATUSES: Order['status'][] = ['pending', 'processing', 'shipped', 'delivered'];
const ORDER_STATUS_LABELS: Record<Order['status'], string> = {
  pending: 'Order Confirmed',
  processing: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  canceled: 'Canceled',
};

export default function OrdersPage() {
  const { isAuthenticated } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);

  const formatOrderTime = (value?: string) => {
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

  const getStepDate = (order: Order, stepStatus: Order['status']) => {
    if (order.status === 'canceled') {
      if (stepStatus === 'pending') {
        return formatOrderTime(order.trackingHistory?.pending || order.createdAt);
      }
      return '';
    }

    const currentIndex = ORDER_STATUSES.indexOf(order.status);
    const stepIndex = ORDER_STATUSES.indexOf(stepStatus);

    if (stepStatus === 'pending') {
      return formatOrderTime(order.trackingHistory?.pending || order.createdAt);
    }

    if (stepIndex > currentIndex) {
      return '';
    }

    const stageTime = order.trackingHistory?.[stepStatus];
    return stageTime ? formatOrderTime(stageTime) : '';
  };

  useEffect(() => {
    if (!isAuthenticated) {
      setIsLoading(false);
      return;
    }

    let active = true;
    setIsLoading(true);
    setError('');

    orderAPI.getAll()
      .then((res) => {
        if (active) setOrders(res.data);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.response?.data?.message || 'Unable to load your orders.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <div className="orderspage orderspage--empty container">
        <h1 className="orderspage__title">My Orders</h1>
        <p className="orderspage__sub">Sign in to view and track your orders.</p>
        <Link to="/login?redirect=/orders" className="btn btn-gold">Sign In</Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="orderspage container">
        <h1 className="orderspage__title">My Orders</h1>
        <p className="orderspage__sub">Loading your orders...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="orderspage orderspage--empty container">
        <h1 className="orderspage__title">My Orders</h1>
        <p className="orderspage__sub">{error}</p>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="orderspage orderspage--empty container">
        <h1 className="orderspage__title">My Orders</h1>
        <p className="orderspage__sub">You have not placed any orders yet.</p>
        <Link to="/products" className="btn btn-gold">Start Shopping</Link>
      </div>
    );
  }

  return (
    <div className="orderspage">
      <div className="container">
        <div className="orderspage__header">
          <div>
            <h1 className="orderspage__title">My Orders</h1>
            <p className="orderspage__sub">{orders.length} total orders</p>
          </div>
        </div>

        <div className="orderspage__list">
          {orders.map((order) => {
            const activeIndex = ORDER_STATUSES.indexOf(order.status);

            return (
              <article key={order.id} className="orderspage__card">
                <div className="orderspage__top">
                  <div>
                    <span className="orderspage__label">Order #{order.id}</span>
                    <h2 className="orderspage__status">{ORDER_STATUS_LABELS[order.status]}</h2>
                  </div>
                  <div className="orderspage__meta">
                    <span>Placed {formatOrderTime(order.createdAt)}</span>
                    <strong>${order.total.toFixed(2)}</strong>
                  </div>
                </div>

                <div className="orderspage__track-actions">
                  <span className="orderspage__tracking-badge">{order.status}</span>
                  <button
                    type="button"
                    className="btn btn-outline orderspage__track-toggle"
                    onClick={() => setExpandedOrderId((current) => (current === order.id ? null : order.id))}
                  >
                    {expandedOrderId === order.id ? 'Hide Track' : 'Track Order'}
                  </button>
                </div>

                {expandedOrderId === order.id && (
                  <div className="orderspage__tracking">
                    <div className="orderspage__tracking-head">
                      <div>
                        <span className="orderspage__label">Order Track</span>
                        <p className="orderspage__tracking-time">
                          Updated {formatOrderTime(order.trackingHistory?.[order.status] || order.trackingUpdatedAt || order.createdAt)}
                        </p>
                      </div>
                    </div>

                    {order.status === 'canceled' ? (
                      <div className="orderspage__tracking-canceled">
                        <strong>Order canceled</strong>
                        <span>Canceled on {formatOrderTime(order.trackingHistory?.canceled || order.trackingUpdatedAt || order.createdAt)}</span>
                      </div>
                    ) : (
                      <div className="orderspage__tracking-roadmap">
                        {ORDER_STATUSES.map((status, index) => (
                          <div key={status} className="orderspage__tracking-step">
                            <div className="orderspage__tracking-rail">
                              <div className={`orderspage__tracking-node ${index <= activeIndex ? 'is-active' : ''}`}>
                                {index + 1}
                              </div>
                              {index < ORDER_STATUSES.length - 1 && (
                                <span className={`orderspage__tracking-line ${index < activeIndex ? 'is-active' : ''}`} />
                              )}
                            </div>
                            <div className="orderspage__tracking-copy">
                              <strong>{ORDER_STATUS_LABELS[status]}</strong>
                              {getStepDate(order, status) && (
                                <span className="orderspage__tracking-date">{getStepDate(order, status)}</span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="orderspage__items">
                  {order.items.map((item) => (
                    <div key={`${order.id}-${item.product?.id ?? item.productId}`} className="orderspage__item">
                      {item.product && (
                        <img src={item.product.image} alt={item.product.name} className="orderspage__item-img" />
                      )}
                      <div className="orderspage__item-info">
                        <span className="orderspage__item-name">{item.product?.name || `Product #${item.productId}`}</span>
                        <span className="orderspage__item-meta">Qty {item.quantity} | ${item.price.toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="orderspage__address">
                  <span className="orderspage__label">Ship To</span>
                  <p>
                    {order.shippingAddress.fullName}, {order.shippingAddress.street}, {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.zipCode}, {order.shippingAddress.country}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
