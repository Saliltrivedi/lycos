import type { Metadata } from 'next';
import QueryProvider from '@/components/admin/QueryProvider';
import '@/styles/admin-panel.scss';

export const metadata: Metadata = { title: 'Admin', robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <QueryProvider>{children}</QueryProvider>;
}
