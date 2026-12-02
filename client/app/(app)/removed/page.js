'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RotateCcw } from 'lucide-react';
import { api } from '@/lib/api';

export default function RemovedProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    // Admin only: staff are sent back to Products
    const user = JSON.parse(localStorage.getItem('user'));
    if (user.role !== 'admin') router.replace('/products');
  }, [router]);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await api(
          `/products?removed=true&page=${page}&limit=10&search=${encodeURIComponent(search)}`
        );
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

  async function restore(product) {
    setError('');
    setMessage('');
    try {
      await api(`/products/${product._id}/restore`, { method: 'PATCH' });
      setMessage(`Restored ${product.name}`);
      setReload(reload + 1);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Removed products</h1>
          <p className="muted">Removed products are hidden everywhere. Restore one to use it again.</p>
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
              <th>Sizes</th>
              <th>Removed on</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product._id}>
                <td className="strong">{product.name}</td>
                <td>
                  {product.variants.length === 0 && <span className="muted">No sizes</span>}
                  {product.variants.map((variant) => (
                    <div key={variant._id}>
                      {variant.sku} <span className="muted">({variant.size} {variant.unit})</span>
                    </div>
                  ))}
                </td>
                <td>{new Date(product.updatedAt).toLocaleDateString('en-IN')}</td>
                <td>
                  <div className="row-actions">
                    <button
                      className="icon-btn"
                      title="Restore"
                      aria-label="Restore"
                      onClick={() => restore(product)}
                    >
                      <RotateCcw size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!loading && products.length === 0 && (
              <tr><td colSpan={4} className="muted">No removed products</td></tr>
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