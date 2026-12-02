'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

export default function AppLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname(); // current URL, used to highlight the active link
  const [user, setUser] = useState(null);

  // Runs once on load: no token means not logged in, so go to /login
  useEffect(() => {
    const saved = localStorage.getItem('user');
    if (!localStorage.getItem('token') || !saved) {
      router.replace('/login');
      return;
    }
    // localStorage exists only in the browser, so the saved user is read here, after the first render
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUser(JSON.parse(saved));
  }, [router]);

  function logout() {
    localStorage.clear();
    router.replace('/login');
  }

  if (!user) return null; // render nothing until we know who the user is

  // Only admins see the Dashboard link
 
 
  const links = [
   { href: '/dashboard', label: 'Dashboard' },
    { href: '/products', label: 'Products' },
    { href: '/orders', label: 'Orders' },
    { href: '/stock', label: 'Stock' }
  ];
  if (user.role === 'admin') {
    // links.push({ href: '/stock', label: 'Stock' });
   
    links.push({ href: '/removed', label: 'Removed products' });
    links.push({ href: '/staff', label: 'Staff' });
  }

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">StockMS</div>
        <nav>
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={pathname.startsWith(link.href) ? 'nav-link active' : 'nav-link'}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="user-name">{user.name}</div>
          <div className="user-role">{user.role}</div>
          <button className="logout-btn" onClick={logout}>Log out</button>
        </div>
      </aside>

      <main className="content">{children}</main>
    </div>
  );
}