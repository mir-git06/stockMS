'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/format';

export default function DashboardPage() {
    const [data, setData] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        // Admins get everything. Staff get only their own sales (the server decides).
        api('/dashboard')
            .then(setData)
            .catch((err) => setError(err.message));
    }, []);

    if (error) return <div className="alert">{error}</div>;
    if (!data) return <p className="muted">Loading...</p>;

    // Only admins receive low-stock data
    const isAdminView = Boolean(data.lowStock);

    const totalOrders = data.last7Days.reduce((sum, day) => sum + day.orders, 0);
    const totalRevenue = data.last7Days.reduce((sum, day) => sum + day.revenue, 0);

    return (
        <div>
            <div className="page-head">
                <div>
                    <h1>Dashboard</h1>
                    <p className="muted">
                        {isAdminView ? 'Low stock and the last 7 days of sales' : 'Your sales for the last 7 days'}
                    </p>
                </div>
            </div>

            <div className="stats">
                <div className="card stat">
                    <div className="muted">All-time orders</div>
                    <div className="stat-value">{data.allTime.orders}</div>
                </div>
                <div className="card stat">
                    <div className="muted">All-time revenue</div>
                    <div className="stat-value">{formatMoney(data.allTime.revenue)}</div>
                </div>
            </div>


            <div className="stats">
                <div className="card stat">
                    <div className="muted">Orders (7 days)</div>
                    <div className="stat-value">{totalOrders}</div>
                </div>
                <div className="card stat">
                    <div className="muted">Revenue (7 days)</div>
                    <div className="stat-value">{formatMoney(totalRevenue)}</div>
                </div>

                {isAdminView && (
                    <div className="card stat">
                        <div className="muted">Low-stock sizes</div>
                        <div className="stat-value">{data.lowStock.length}</div>
                    </div>
                )}
            </div>

            <div className="card">
                <h3 className="section-title">{isAdminView ? 'Last 7 days' : 'Your last 7 days'}</h3>
                <table className="table">
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>Orders</th>
                            <th>Revenue</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data.last7Days.map((day) => (
                            <tr key={day.date}>
                                <td>{day.date}</td>
                                <td>{day.orders}</td>
                                <td>{formatMoney(day.revenue)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {isAdminView && (
                <div className="card">
                    <h3 className="section-title">Low stock</h3>
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th>SKU</th>
                                <th>Size</th>
                                <th>In stock</th>
                                <th>Low-stock level</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.lowStock.map((item) => (
                                <tr key={item.sku}>
                                    <td className="strong">{item.name}</td>
                                    <td>{item.sku}</td>
                                    <td>{item.size} {item.unit}</td>
                                    <td>
                                        <span className={item.stock === 0 ? 'badge red' : 'badge amber'}>{item.stock}</span>
                                    </td>
                                    <td>{item.lowStockLevel}</td>
                                </tr>
                            ))}
                            {data.lowStock.length === 0 && (
                                <tr><td colSpan={5} className="muted">Nothing is low on stock</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}