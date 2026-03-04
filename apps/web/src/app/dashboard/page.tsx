'use client';

import { useState, useEffect, useCallback, type ReactElement } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { DashboardLayout, type NavItem } from '@project-jinbao/ui';

const navItems: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', href: '/dashboard' },
  { key: 'users', label: 'Users', href: '/users' },
  { key: 'roles', label: 'Roles', href: '/roles' },
  { key: 'settings', label: 'Settings', href: '/settings' },
];

export default function DashboardPage(): ReactElement {
  const router = useRouter();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [loading, setLoading] = useState(true);

  // Restore sidebar collapse state from sessionStorage
  useEffect(() => {
    const saved = sessionStorage.getItem('sidebar-collapsed');
    if (saved === 'true') setCollapsed(true);
    // Mark loading complete — user identity is retrieved from server in prod
    setLoading(false);
  }, []);

  const handleToggleCollapse = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      sessionStorage.setItem('sidebar-collapsed', String(next));
      return next;
    });
  }, []);

  const handleLogout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  }, [router]);

  return (
    <DashboardLayout
      topBar={{
        displayName: 'User',
        loading,
        onLogout: () => void handleLogout(),
        onMenuToggle: handleToggleCollapse,
      }}
      sidebar={{
        navItems,
        activePath: pathname,
        collapsed,
        onToggleCollapse: handleToggleCollapse,
      }}
    >
      <div className="rounded-lg bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-gray-900">Dashboard</h2>
        <p className="mt-2 text-gray-600">Welcome to Project Jinbao.</p>
      </div>
    </DashboardLayout>
  );
}
