'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

export default function StaffPage() {
  const router = useRouter();
  const [staff, setStaff] = useState([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    // Admin only: anyone else is sent back to Products
    const user = JSON.parse(localStorage.getItem('user'));
    if (user.role !== 'admin') router.replace('/products');
  }, [router]);

  useEffect(() => {
    api('/users')
      .then((data) => setStaff(data.users))
      .catch((err) => setError(err.message));
  }, [reload]);

  async function addStaff(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);
    try {
      await api('/users', { method: 'POST', body: { name, email, password } });
      setMessage(`Added ${name}`);
      setName('');
      setEmail('');
      setPassword('');
      setReload(reload + 1);
    } catch (err) {
      setError(err.message); // e.g. "This email is already in use"
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Staff</h1>
          <p className="muted">Add staff accounts. Staff can view products and place orders.</p>
        </div>
      </div>

      <form className="card" onSubmit={addStaff}>
        <h3 className="section-title">Add staff</h3>

        {error && <div className="alert">{error}</div>}
        {message && <div className="success">{message}</div>}

        <div className="order-meta">
          <div>
            <label>Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div>
            <label>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
        </div>
        <div className="order-meta">
          <div>
            <label>Password (at least 6 characters)</label>
            <input type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
        </div>
        <button className="btn" disabled={saving}>{saving ? 'Adding...' : 'Add staff'}</button>
      </form>

      <div className="card">
        <h3 className="section-title">All staff ({staff.length})</h3>
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Added on</th>
            </tr>
          </thead>
          <tbody>
            {staff.map((member) => (
              <tr key={member._id}>
                <td className="strong">{member.name}</td>
                <td>{member.email}</td>
                <td>{new Date(member.createdAt).toLocaleDateString('en-IN')}</td>
              </tr>
            ))}
            {staff.length === 0 && (
              <tr><td colSpan={3} className="muted">No staff yet</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}