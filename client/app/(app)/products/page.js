'use client';

import { useEffect, useState } from 'react';
import { api, API_ORIGIN } from '@/lib/api';
import { formatMoney } from '@/lib/format';

import { Pencil, Trash2 } from 'lucide-react';


import Link from 'next/link';
const UNITS = ['ml', 'l', 'g', 'kg', 'piece', 'pack'];
export default function ProductsPage() {
    const [products, setProducts] = useState([]);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    // Admin buttons are shown only to admins. The layout renders this page only in the browser
    // after login, so the saved user can be read right when the state is created.
    const [isAdmin] = useState(() => JSON.parse(localStorage.getItem('user') || '{}').role === 'admin');
    const [reload, setReload] = useState(0);
    const [message, setMessage] = useState('');
    const [editing, setEditing] = useState(null); // the size being edited, or null


    // Reload whenever the search text or the page changes
    useEffect(() => {
        // Wait 300ms after the last keystroke, so we don't call the API on every letter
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

        return () => clearTimeout(timer); // cancel the previous timer if the user keeps typing
    }, [search, page, reload]);
    // Shortcut: gives an input its value and its change handler for one field of the edit form
    const field = (name) => ({
        value: editing[name],
        onChange: (e) => setEditing({ ...editing, [name]: e.target.value }),
    });

    function startEdit(product, variant) {
        setError('');
        setMessage('');
        setEditing({
            productId: product._id,
            variantId: variant._id,
            name: `${product.name} (${variant.sku})`,
            sku: variant.sku,
            size: variant.size,
            unit: variant.unit,
            price: variant.price / 100, // paise -> rupees for the form
            lowStockLevel: variant.lowStockLevel,
            productName: product.name,
            originalName: product.name,
            newImage: null, // a new photo chosen in the form (optional)
        });
    }

    function chooseImage(e) {
        const file = e.target.files[0];
        if (!file) return setEditing({ ...editing, newImage: null });
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
            setError('Photo must be a JPEG, PNG or WebP image');
            e.target.value = '';
            return;
        }
        if (file.size > 2 * 1024 * 1024) {
            setError('Photo must be 2 MB or smaller');
            e.target.value = '';
            return;
        }
        setError('');
        setEditing({ ...editing, newImage: file });
    }

    async function saveEdit(e) {
        e.preventDefault();
        setError('');
        try {
            // 1. Save the size details
            await api(`/products/${editing.productId}/variants/${editing.variantId}`, {
                method: 'PATCH',
                body: {
                    sku: editing.sku,
                    size: Number(editing.size),
                    unit: editing.unit,
                    price: Math.round(Number(editing.price) * 100),
                    lowStockLevel: Number(editing.lowStockLevel),
                },
            });
            // 2. Rename the product only if the name was changed
            if (editing.productName.trim() !== editing.originalName) {
                await api(`/products/${editing.productId}`, {
                    method: 'PATCH',
                    body: { name: editing.productName },
                });
            }
            // 3. Replace the photo only if a new one was chosen
            if (editing.newImage) {
                const form = new FormData();
                form.append('image', editing.newImage);
                await api(`/products/${editing.productId}/image`, { method: 'POST', body: form });
            }
            setEditing(null);
            setMessage('Saved');
            setReload(reload + 1);
        } catch (err) {
            setError(err.message);
        }
    }
    async function removeProduct(product) {
        if (!confirm(`Remove "${product.name}"? It will no longer show in lists or be orderable.`)) return;
        setError('');
        setMessage('');
        try {
            await api(`/products/${product._id}`, { method: 'DELETE' });
            setMessage(`Removed ${product.name}`);
            setReload(reload + 1);
        } catch (err) {
            setError(err.message);
        }
    }

    // The table has one row per size, so flatten products into rows
    const rows = products.flatMap((product) =>
        product.variants.length
            ? product.variants.map((variant, i) => ({ product, variant, first: i === 0 }))
            : [{ product, variant: null, first: true }]
    );

    return (
        <div>
            <div className="page-head">
                <div>
                    <h1>Products</h1>
                    <p className="muted">Browse stock, search by name or SKU</p>
                </div>
                {isAdmin && <Link href="/products/new" className="btn">Add product</Link>}

            </div>
            <div className="card">
                <input
                    className="search"
                    placeholder="Search by product name or SKU..."
                    value={search}
                    onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1); // a new search always starts from page 1
                    }}
                />

                {error && <div className="alert">{error}</div>}
                {message && <div className="success">{message}</div>}

                {editing && (
                    <form className="edit-panel" onSubmit={saveEdit}>
                        <strong>Edit {editing.name}</strong>
                        <label>Product name (applies to all sizes of this product)</label>
                        <input {...field('productName')} required />
                        <label>Replace photo (optional)</label>
                        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseImage} />
                        <div className="edit-grid">
                            <div>
                                <label>SKU</label>
                                <input {...field('sku')} required />
                            </div>
                            <div>
                                <label>Size</label>
                                <input type="number" min="0" step="any" {...field('size')} required />
                            </div>
                            <div>
                                <label>Unit</label>
                                <select {...field('unit')}>
                                    {UNITS.map((u) => (
                                        <option key={u} value={u}>{u}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label>Price per unit (₹)</label>
                                <input type="number" min="0" step="0.01" {...field('price')} required />
                            </div>
                            <div>
                                <label>Low-stock level</label>
                                <input type="number" min="0" step="1" {...field('lowStockLevel')} required />
                            </div>
                        </div>
                        <button className="btn">Save</button>
                        <button type="button" className="btn-light" onClick={() => setEditing(null)}>Cancel</button>
                        <p className="muted small">To change the stock quantity, use the Stock page.</p>
                    </form>
                )}


                <table className="table">
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>SKU</th>
                            <th>Size</th>
                            <th>Price (per unit)</th>
                            <th>Stock</th>
                            {isAdmin && <th></th>}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map(({ product, variant, first }) => (
                            <tr key={variant ? variant._id : product._id}>
                                <td className="strong">
                                    {first && (
                                        <div className="product-name">
                                            {product.imageUrl ? (
                                                // eslint-disable-next-line @next/next/no-img-element
                                                <img className="thumb" src={`${API_ORIGIN}${product.imageUrl}`} alt={product.name} />
                                            ) : (
                                                <div className="thumb placeholder" />
                                            )}
                                            <span>{product.name}</span>
                                        </div>
                                    )}
                                </td>
                                {variant ? (
                                    <>
                                        <td>{variant.sku}</td>
                                        <td>{variant.size} {variant.unit}</td>
                                        <td>{formatMoney(variant.price)}</td>
                                        <td>
                                            {variant.stock === 0 ? (
                                                <span className="badge red">Out of stock</span>
                                            ) : variant.stock <= variant.lowStockLevel ? (
                                                <span className="badge amber">Low: {variant.stock}</span>
                                            ) : (
                                                variant.stock
                                            )}
                                        </td>
                                    </>
                                ) : (
                                    <td colSpan={4} className="muted">No sizes added yet</td>
                                )}
                                {isAdmin && (
                                    <td>
                                        <div className="row-actions">
                                            {variant && (
                                                <button
                                                    className="icon-btn"
                                                    title="Edit"
                                                    aria-label="Edit"
                                                    onClick={() => startEdit(product, variant)}
                                                >
                                                    <Pencil size={16} />
                                                </button>
                                            )}
                                            {first && (
                                                <button
                                                    className="icon-btn danger"
                                                    title="Remove product"
                                                    aria-label="Remove product"
                                                    onClick={() => removeProduct(product)}
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                )}
                            </tr>
                        ))}
                        {!loading && rows.length === 0 && (
                            <tr><td colSpan={isAdmin ? 6 : 5} className="muted">No products found</td></tr>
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