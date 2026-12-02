'use client';

import { Fragment, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/format';


export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [reload, setReload] = useState(0);

  const [openId, setOpenId] = useState(null); // which order is expanded
  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const data = await api(`/orders?page=${page}&limit=10`);
        setOrders(data.orders);
        setTotalPages(data.totalPages);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [page, reload]);

  async function cancelOrder(order) {
    if (!confirm('Cancel this order? The stock will be put back.')) return;
    setError('');
    setMessage('');
    try {
      await api(`/orders/${order._id}/cancel`, { method: 'PATCH' });
      setMessage('Order cancelled and stock restored');
      setReload(reload + 1);
    } catch (err) {
      setError(err.message); // e.g. "Staff can only cancel orders within 24 hours"
    }
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Orders</h1>
          <p className="muted">Place orders and see order history</p>
        </div>
        <Link href="/orders/new" className="btn">New order</Link>
      </div>

      <div className="card">
        {error && <div className="alert">{error}</div>}
        {message && <div className="success">{message}</div>}

        <table className="table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Date</th>
              <th>Placed by</th>
              <th>Status</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <Fragment key={order._id}>
                {/* Click the row to open or close its details */}
                <tr
                  className="clickable"
                  onClick={() => setOpenId(openId === order._id ? null : order._id)}
                >
                  <td className="strong">#{order._id.slice(-6).toUpperCase()}</td>
                  <td>{new Date(order.createdAt).toLocaleString('en-IN')}</td>
                  <td>{order.createdBy?.name}</td>
                  <td>
                    <span className={order.status === 'placed' ? 'badge green' : 'badge red'}>
                      {order.status}
                    </span>
                  </td>
                  <td>{formatMoney(order.totalAmount)}</td>
                </tr>

                {openId === order._id && (
                  <tr className="detail-row">
                    <td colSpan={5}>
                      <table className="table inner">
                        <thead>
                          <tr>
                            <th>Item</th>
                            <th>SKU</th>
                            <th>Quantity</th>
                            <th>Price</th>
                            <th>Line total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {order.items.map((item) => (
                            <tr key={item.variantId}>
                              <td>{item.name} ({item.unit})</td>
                              <td>{item.sku}</td>
                              <td>{item.quantity}</td>
                              <td>{formatMoney(item.unitPrice)}</td>
                              <td>{formatMoney(item.unitPrice * item.quantity)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>

                      <div className="detail-meta">
                        <div>Customer: {order.customerName || '-'}</div>
                        <div>Phone: {order.customerPhone || '-'}</div>
                        <div>Paid via: {order.paymentMethod ? order.paymentMethod.toUpperCase() : '-'}</div>
                        {order.status === 'cancelled' && (
                          <div>Cancelled on {new Date(order.cancelledAt).toLocaleString('en-IN')}</div>
                        )}
                      </div>

                      {order.status === 'placed' && (
                        <button className="btn-danger" onClick={() => cancelOrder(order)}>
                          Cancel order
                        </button>
                      )}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
            {!loading && orders.length === 0 && (
              <tr><td colSpan={5} className="muted">No orders yet</td></tr>
            )}
          </tbody>
        </table>

        <div className="pagination">
          <button className="btn-light" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button className="btn-light" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      </div>
    </div>
  );
}