'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

const UNITS = ['ml', 'l', 'g', 'kg', 'piece', 'pack'];

const emptySize = { sku: '', size: '', unit: 'ml', price: '', stock: '', lowStockLevel: '' };

export default function NewProductPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [sizes, setSizes] = useState([{ ...emptySize }]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [image, setImage] = useState(null); // the optional product photo

  // Change one field of one size row
  function updateSize(index, field, value) {
    setSizes(sizes.map((s, i) => (i === index ? { ...s, [field]: value } : s)));
  }

  function removeSize(index) {
    setSizes(sizes.filter((_, i) => i !== index));
  }

  // The photo is optional. Type and size are checked here for a quick message (the server checks again).
  function handleImageChange(e) {
    const file = e.target.files[0];
    setError('');
    setImage(null);
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Photo must be a JPEG, PNG or WebP image');
      e.target.value = ''; // clear the chosen file
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Photo must be 2 MB or smaller');
      e.target.value = '';
      return;
    }
    setImage(file);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const data = await api('/products', {
        method: 'POST',
        body: {
          name,
          variants: sizes.map((s) => ({
            sku: s.sku,
            size: Number(s.size),
            unit: s.unit,
            price: Math.round(Number(s.price) * 100), // rupees typed by the user -> paise for the API
            stock: Number(s.stock || 0),
            lowStockLevel: Number(s.lowStockLevel || 10),
          })),
        },
      });

      // The photo is optional: upload it only if one was chosen, now that the product exists
      if (image) {
        const form = new FormData();
        form.append('image', image);
        try {
          await api(`/products/${data.product._id}/image`, { method: 'POST', body: form });
        } catch (err) {
          // The product is already saved. Do not stay on this form, saving again would create a duplicate.
          alert(`The product was saved, but the photo could not be uploaded: ${err.message}`);
        }
      }

      router.push('/products');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Add product</h1>
          <p className="muted">A product has a name and one or more sizes</p>
        </div>
      </div>

      <form className="card" onSubmit={handleSubmit}>
        {error && <div className="alert">{error}</div>}

        <label>Product name</label>
        <input value={name} onChange={(e) => setName(e.target.value)} required />

        <label>Photo (optional: JPEG, PNG or WebP, up to 2 MB)</label>
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageChange} />

        <h3 className="section-title">Sizes</h3>
        {sizes.map((size, i) => (
          <div className="size-row" key={i}>
            <div>
              <label>SKU</label>
              <input value={size.sku} onChange={(e) => updateSize(i, 'sku', e.target.value)} required />
            </div>
            <div>
              <label>Size</label>
              <input type="number" min="0" step="any" value={size.size} onChange={(e) => updateSize(i, 'size', e.target.value)} placeholder="5" required />
            </div>
            <div>
              <label>Unit</label>
              <select value={size.unit} onChange={(e) => updateSize(i, 'unit', e.target.value)}>
                {UNITS.map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </div>
            <div>
              <label>Price (₹)</label>
              <input type="number" min="0" step="0.01" value={size.price} onChange={(e) => updateSize(i, 'price', e.target.value)} required />
            </div>
            <div>
              <label>Stock</label>
              <input type="number" min="0" step="1" value={size.stock} onChange={(e) => updateSize(i, 'stock', e.target.value)} placeholder="0" />
            </div>
            <div>
              <label>Low-stock level</label>
              <input type="number" min="0" step="1" value={size.lowStockLevel} onChange={(e) => updateSize(i, 'lowStockLevel', e.target.value)} placeholder="10" />
            </div>
            <button type="button" className="link-btn danger" onClick={() => removeSize(i)}>Remove</button>
          </div>
        ))}

        <button type="button" className="btn-light" onClick={() => setSizes([...sizes, { ...emptySize }])}>
          + Add size
        </button>

        <div>
          <button className="btn" disabled={saving}>{saving ? 'Saving...' : 'Save product'}</button>
        </div>
      </form>
    </div>
  );
}