'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/format';


import Link from 'next/link';

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);

  
  // Check the saved user once, to decide whether to show admin buttons
  useEffect(() => {
    setIsAdmin(JSON.parse(localStorage.getItem('user')).role === 'admin');
  }, []);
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
  }, [search, page]);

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
      </div>
      {isAdmin && <Link href="/products/new" className="btn">Add product</Link>}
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

        <table className="table">
          <thead>
            <tr>
              <th>Product</th>
              <th>SKU</th>
              <th>Size</th>
              <th>Price (per unit)</th>
              <th>Stock</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ product, variant, first }) => (
              <tr key={variant ? variant._id : product._id}>
                <td className="strong">{first ? product.name : ''}</td>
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
              </tr>
            ))}
            {!loading && rows.length === 0 && (
              <tr><td colSpan={5} className="muted">No products found</td></tr>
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