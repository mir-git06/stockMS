'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/format';

export default function NewOrderPage() {
  const router = useRouter();
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');

  const [search, setSearch] = useState('');
  const [results, setResults] = useState([]); // matching sizes shown in the dropdown
  const [showList, setShowList] = useState(false);

  const [cart, setCart] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // While typing, ask the server for matching products (debounced). Nothing is searched for empty text.
  useEffect(() => {
    // Nothing to search for (the dropdown is hidden while the box is empty)
    if (!search.trim()) return;
    const timer = setTimeout(async () => {
      try {
        const data = await api(`/products?limit=8&search=${encodeURIComponent(search.trim())}`);
        // One dropdown option per size, because a size is what gets ordered
        setResults(data.products.flatMap((product) => product.variants.map((variant) => ({ product, variant }))));
      } catch (err) {
        setError(err.message);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Selecting an option puts it in the order and clears the search box
  function selectItem(product, variant) {
    setSearch('');
    setResults([]);
    setShowList(false);

    const existing = cart.find((line) => line.variantId === variant._id);
    if (existing) {
      changeQuantity(variant._id, existing.quantity + 1);
      return;
    }
    setCart([
      ...cart,
      {
        productId: product._id,
        variantId: variant._id,
        name: product.name,
        label: `${variant.size} ${variant.unit}`,
        price: variant.price,
        stock: variant.stock,
        quantity: 1,
      },
    ]);
  }

  function changeQuantity(variantId, quantity) {
    setCart((current) => current.map((line) => (line.variantId === variantId ? { ...line,quantity: Math.min(quantity, line.stock)  } : line)));
  }

  function removeLine(variantId) {
    setCart(cart.filter((line) => line.variantId !== variantId));
  }

    // Returns a message if this line's quantity is not allowed, or '' if it is fine
    function quantityError(line) {
        if (!Number.isInteger(line.quantity) || line.quantity < 1) return 'Enter a whole number, 1 or more';
        if (line.quantity > line.stock) return `Only ${line.stock} in stock`;
        return '';
      }

  // Shown for information. The server calculates the real total from its own prices.
  const total = cart.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const quantitiesValid = cart.every((line) => quantityError(line) === '');
  const customerValid = customerName.trim() !== '' && /^\d{10}$/.test(customerPhone.trim());
  const canPlace = customerValid && cart.length > 0 && quantitiesValid && !saving;

  async function placeOrder() {
    setError('');
    setSaving(true);
    try {
      await api('/orders', {
        method: 'POST',
        body: {
          customerName,
          customerPhone,
          paymentMethod,
          items: cart.map((line) => ({
            productId: line.productId,
            variantId: line.variantId,
            quantity: line.quantity,
          })),
        },
      });
      router.push('/orders');
    } catch (err) {
      setError(err.message); // e.g. "Not enough stock, or an item is unavailable"
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>New order</h1>
          <p className="muted">Enter the customer, then add products</p>
        </div>
      </div>

      {error && <div className="alert">{error}</div>}

      <div className="card">
        <h3 className="section-title">1. Customer</h3>
        <div className="order-meta">
          <div>
            <label>Customer name</label>
            <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
          </div>
          <div>
            <label>Phone number</label>
            <input
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, ''))}
              inputMode="numeric"
              placeholder="10 digits"
              maxLength={10}
            />
          </div>
        </div>
      </div>

      <div className="card">
        <h3 className="section-title">2. Products</h3>

        {/* The search box with its dropdown */}
        <div className="combo">
          <input
            placeholder="Type a product name or SKU..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setShowList(true);
            }}
            onFocus={() => setShowList(true)}
            onBlur={() => setTimeout(() => setShowList(false), 150)} // small delay so a click on an option still registers
          />
          {showList && search.trim() && (
            <div className="combo-list">
              {results.length === 0 && <div className="combo-empty">No products found</div>}
              {results.map(({ product, variant }) => (
                <button
                  type="button"
                  key={variant._id}
                  className="combo-item"
                  disabled={variant.stock === 0}
                  onClick={() => selectItem(product, variant)}
                >
                  <span>
                    <strong>{product.name}</strong> · {variant.size} {variant.unit}
                    <span className="muted small"> {variant.sku}</span>
                  </span>
                  <span>
                    {formatMoney(variant.price)} · {variant.stock === 0 ? 'Out of stock' : `${variant.stock} in stock`}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {cart.length === 0 ? (
          <p className="muted">No items yet. Search above and pick a product.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Price</th>
                <th>Quantity</th>
                <th>Line total</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {cart.map((line) => (
                <tr key={line.variantId}>
                  <td className="strong">
                    {line.name} ({line.label})
                    <div className="muted small">{line.stock} in stock</div>
                  </td>
                  <td>{formatMoney(line.price)}</td>
                  <td>
                    <input
                      className={quantityError(line) ? 'qty invalid' : 'qty'}
                      type="number"
                      min="1"
                      step="1"
                      value={line.quantity}
                      onChange={(e) => changeQuantity(line.variantId, Number(e.target.value))}
                    />
                    {quantityError(line) && <div className="field-error">{quantityError(line)}</div>}
                  </td>
                  <td>{formatMoney(line.price * line.quantity)}</td>
                  <td>
                    <button className="link-btn danger" onClick={() => removeLine(line.variantId)}>Remove</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <h3 className="section-title">3. Payment</h3>
        <div className="order-meta pay-meta">
          <div>
            <label>Paid via</label>
            <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
              <option value="cash">Cash</option>
              <option value="upi">UPI</option>
              <option value="card">Card</option>
            </select>
          </div>
        </div>

        <div className="total-row">
          <span>Total: <strong>{formatMoney(total)}</strong></span>
          <button className="btn" disabled={!canPlace} onClick={placeOrder}>
            {saving ? 'Placing...' : 'Place order'}
          </button>
        </div>
      </div>
    </div>
  );
}