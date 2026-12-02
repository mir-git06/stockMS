'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function StockPage() {
    const [products, setProducts] = useState([]);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [amounts, setAmounts] = useState({}); // what the admin typed, per size: { variantId: '25' }
    const [reload, setReload] = useState(0); // bump this number to load the list again


    // Only admins can add stock. The layout renders this page only in the browser after login,
    // so the saved user can be read right when the state is created.
    const [isAdmin] = useState(() => JSON.parse(localStorage.getItem('user') || '{}').role === 'admin');


    useEffect(() => {
        const timer = setTimeout(async () => {
            setLoading(true);
            setError('');
            try {
                const data = await api(`/products?page=${page}&limit=10&search=${encodeURIComponent(search)}`);
                setProducts(data.products);
                setTotalPages(data.totalPages);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        }, 300);
        return () => clearTimeout(timer);
    }, [search, page, reload]);

    async function addStock(product, variant) {
        const quantity = Number(amounts[variant._id]);
        setError('');
        setMessage('');
        try {
            await api(`/products/${product._id}/variants/${variant._id}/stock`, {
                method: 'PATCH',
                body: { quantity },
            });
            setMessage(`Added ${quantity} to ${variant.sku}`);
            setAmounts({ ...amounts, [variant._id]: '' });
            setReload(reload + 1);
        } catch (err) {
            setError(err.message);
        }
    }

    // One row per size
    const rows = products.flatMap((product) => product.variants.map((variant) => ({ product, variant })));

    return (
        <div>
            <div className="page-head">
                <div>
                    <h1>Stock</h1>
                    <p className="muted">See what is in stock and add new deliveries</p>
                </div>
            </div>

            <div className="card">
                <input
                    className="search"
                    placeholder="Search by product name or SKU..."
                    value={search}
                    onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1);
                    }}
                />

                {error && <div className="alert">{error}</div>}
                {message && <div className="success">{message}</div>}

                <table className="table">
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>SKU</th>
                            <th>Size</th>
                            <th>In stock</th>
                            <th>Low-stock level</th>
                            <th>Status</th>
                            {isAdmin && <th>Add stock</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map(({ product, variant }) => (
                            <tr key={variant._id}>
                                <td className="strong">{product.name}</td>
                                <td>{variant.sku}</td>
                                <td>{variant.size} {variant.unit}</td>
                                <td>{variant.stock}</td>
                                <td>{variant.lowStockLevel}</td>
                                <td>
                                    {variant.stock === 0 ? (
                                        <span className="badge red">Out of stock</span>
                                    ) : variant.stock <= variant.lowStockLevel ? (
                                        <span className="badge amber">Low</span>
                                    ) : (
                                        <span className="badge green">OK</span>
                                    )}
                                </td>

                                <td>
                                    <div className="add-stock">
                                        <input
                                            type="number"
                                            min="1"
                                            step="1"
                                            placeholder="Qty"
                                            value={amounts[variant._id] || ''}
                                            onChange={(e) => setAmounts({ ...amounts, [variant._id]: e.target.value })}
                                        />
                                        <button className="btn-light" disabled={!amounts[variant._id]} onClick={() => addStock(product, variant)}>
                                            Add
                                        </button>                 </div>
                                </td>

                            </tr>
                        ))}
                        {!loading && rows.length === 0 && (
                            <tr><td colSpan={isAdmin ? 7 : 6} className="muted">No sizes found</td></tr>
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