'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Dropdown, Spinner } from 'react-bootstrap';
import { BsBoxArrowRight, BsBoxArrowUpRight, BsList, BsMoonStars, BsPerson, BsSun, BsLayoutSidebarInset } from 'react-icons/bs';
import { api } from '@/lib/admin-api';
import type { AdminUser, Role, SiteSettings } from '@/types';
import { AuthContext, canAccess, ROLE_LABEL } from './AuthContext';
import { NAV } from './nav';

export function Avatar({ user, size = 36 }: { user: Pick<AdminUser, 'name' | 'avatar'>; size?: number }) {
  if (user.avatar) return <img src={user.avatar} alt="" className="admin-avatar" style={{ width: size, height: size }} />;
  const initials = user.name.split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('');
  return (
    <span className="admin-avatar" style={{ width: size, height: size }} aria-hidden="true">
      {initials}
    </span>
  );
}

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const qc = useQueryClient();
  const [dark, setDark] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const me = useQuery({ queryKey: ['me'], queryFn: () => api.get<AdminUser>('/auth/me').then((r) => r.data), staleTime: 5 * 60_000 });
  const site = useQuery({ queryKey: ['settings-site'], queryFn: () => api.get<SiteSettings>('/admin/settings/site').then((r) => r.data), staleTime: 10 * 60_000, enabled: !!me.data });

  useEffect(() => {
    setDark(localStorage.getItem('admin-theme') === 'dark');
    setCollapsed(localStorage.getItem('admin-sidebar') === 'collapsed');
  }, []);
  useEffect(() => setMobileOpen(false), [pathname]);

  const toggleDark = () => {
    setDark((d) => {
      localStorage.setItem('admin-theme', d ? 'light' : 'dark');
      return !d;
    });
  };
  const toggleCollapse = () => {
    if (window.innerWidth < 992) return setMobileOpen((o) => !o);
    setCollapsed((c) => {
      localStorage.setItem('admin-sidebar', c ? 'open' : 'collapsed');
      return !c;
    });
  };

  const logout = useCallback(async () => {
    await api.post('/auth/logout').catch(() => undefined);
    qc.clear();
    router.replace('/admin/login');
  }, [qc, router]);

  const user = me.data;
  const can = useCallback((roles?: Role[]) => (user ? canAccess(user.role, roles) : false), [user]);
  const nav = useMemo(() => NAV.map((g) => ({ ...g, items: g.items.filter((i) => can(i.roles)) })).filter((g) => g.items.length), [can]);

  if (me.isLoading || !user) {
    return (
      <div className="d-grid min-vh-100" style={{ placeItems: 'center' }}>
        {me.isError ? (
          <div className="text-center">
            <p className="text-muted">Your session has expired.</p>
            <Link href="/admin/login" className="btn btn-primary">Sign in again</Link>
          </div>
        ) : (
          <Spinner animation="border" variant="primary" role="status" aria-label="Loading" />
        )}
      </div>
    );
  }

  const isActive = (href: string) => (href === '/admin' ? pathname === '/admin' : pathname.startsWith(href));

  return (
    <AuthContext.Provider value={{ user, can, logout }}>
      <div className={`admin-root ${collapsed ? 'sidebar-collapsed' : ''} ${mobileOpen ? 'sidebar-open' : ''}`} data-bs-theme={dark ? 'dark' : 'light'}>
        <aside className="admin-sidebar" aria-label="Admin navigation">
          <Link href="/admin" className="sidebar-brand">
            {site.data?.favicon ? <img src={site.data.favicon} alt="" className="brand-mark" /> : <span className="brand-mark bg-warning" />}
            <span className="brand-text">
              <span className="brand-name">{site.data?.instituteName ?? 'Admin'}</span>
              <span className="d-block small fw-semibold opacity-50">Admin Panel</span>
            </span>
          </Link>
          <nav className="sidebar-scroll">
            {nav.map((g) => (
              <div key={g.group}>
                <div className="nav-group-label">{g.group}</div>
                {g.items.map((i) => (
                  <Link key={i.href} href={i.href} className={`side-link ${isActive(i.href) ? 'active' : ''}`} title={collapsed ? i.label : undefined} aria-current={isActive(i.href) ? 'page' : undefined}>
                    <i.icon aria-hidden="true" />
                    <span className="side-label">{i.label}</span>
                  </Link>
                ))}
              </div>
            ))}
          </nav>
        </aside>
        {mobileOpen && <div className="sidebar-backdrop d-lg-none" onClick={() => setMobileOpen(false)} aria-hidden="true" />}

        <div className="admin-main">
          <header className="admin-topbar">
            <button type="button" className="icon-btn" onClick={toggleCollapse} aria-label="Toggle sidebar">
              <span className="d-lg-none"><BsList size={20} /></span>
              <span className="d-none d-lg-inline"><BsLayoutSidebarInset size={18} /></span>
            </button>
            <div className="ms-auto d-flex align-items-center gap-2">
              <a href="/" target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-outline-secondary rounded-pill d-none d-sm-inline-flex">
                <BsBoxArrowUpRight /> View Website
              </a>
              <button type="button" className="icon-btn" onClick={toggleDark} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}>
                {dark ? <BsSun /> : <BsMoonStars />}
              </button>
              <Dropdown align="end">
                <Dropdown.Toggle as="button" className="avatar-btn" aria-label="Account menu">
                  <Avatar user={user} />
                  <span className="d-none d-md-block text-start lh-sm">
                    <span className="d-block fw-bold small">{user.name}</span>
                    <span className="d-block text-muted" style={{ fontSize: '0.75rem' }}>{ROLE_LABEL[user.role]}</span>
                  </span>
                </Dropdown.Toggle>
                <Dropdown.Menu className="shadow border-0 rounded-4 p-2">
                  <Dropdown.Item as={Link} href="/admin/profile" className="rounded-3">
                    <BsPerson className="me-2" /> My profile
                  </Dropdown.Item>
                  <Dropdown.Divider />
                  <Dropdown.Item as="button" onClick={logout} className="rounded-3 text-danger">
                    <BsBoxArrowRight className="me-2" /> Sign out
                  </Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown>
            </div>
          </header>
          <main className="admin-content" id="admin-main">
            {children}
          </main>
        </div>
      </div>
    </AuthContext.Provider>
  );
}
