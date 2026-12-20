'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { BsAward, BsCamera, BsChatQuote, BsEnvelopePaper, BsJournalCheck, BsJournalCode, BsShieldCheck, BsPlusLg, BsArrowRight } from 'react-icons/bs';
import { api } from '@/lib/admin-api';
import { formatDateTime } from '@/lib/utils';
import PageHeader from '@/components/admin/PageHeader';
import { StatusBadge } from '@/components/admin/Badges';
import { useAuth } from '@/components/admin/AuthContext';
import { Skeleton } from '@/components/ui/Skeleton';
import EmptyState from '@/components/ui/EmptyState';

const EnquiriesTrend = dynamic(() => import('@/components/admin/DashboardCharts').then((m) => m.EnquiriesTrend), { ssr: false, loading: () => <Skeleton height="100%" /> });
const EnquiriesByCourse = dynamic(() => import('@/components/admin/DashboardCharts').then((m) => m.EnquiriesByCourse), { ssr: false, loading: () => <Skeleton height="100%" /> });

interface Stats {
  totalCourses: number;
  activeCourses: number;
  certificates: number;
  newEnquiries: number | null;
  enquiries30d: number | null;
  galleryItems: number;
  testimonials: number;
  verifications30d: number;
  recentEnquiries: { id: string; name: string; phone: string; status: string; createdAt: string; course: { title: string } | null }[];
  recentActivity: { id: string; action: string; entity: string; createdAt: string; adminUser: { name: string } | null; details: any }[];
}

const ACTION_VERB: Record<string, string> = { CREATE: 'created', UPDATE: 'updated', DELETE: 'deleted', STATUS: 'changed status of', REORDER: 'reordered', LOGIN: 'signed in to', BULK_DELETE: 'bulk-deleted', IMPORT: 'imported', EXPORT: 'exported', UPLOAD: 'uploaded', SEED: 'seeded' };

export default function DashboardPage() {
  const { user, can } = useAuth();
  const stats = useQuery({ queryKey: ['dashboard-stats'], queryFn: () => api.get<Stats>('/admin/dashboard/stats').then((r) => r.data) });
  const charts = useQuery({
    queryKey: ['dashboard-charts'],
    queryFn: () => api.get<{ enquiriesPerMonth: any[]; enquiriesByCourse: any[] }>('/admin/dashboard/charts').then((r) => r.data),
    enabled: can(['ADMIN']),
  });
  const s = stats.data;

  const cards = [
    { label: 'Total courses', value: s?.totalCourses, icon: <BsJournalCode />, color: '#4f46e5', href: '/admin/courses' },
    { label: 'Published courses', value: s?.activeCourses, icon: <BsJournalCheck />, color: '#0891b2', href: '/admin/courses' },
    { label: 'Certificates issued', value: s?.certificates, icon: <BsAward />, color: '#d97706', href: '/admin/certificates' },
    ...(s?.newEnquiries !== null ? [{ label: 'New enquiries', value: s?.newEnquiries, icon: <BsEnvelopePaper />, color: '#db2777', href: '/admin/enquiries?status=NEW' }] : []),
    { label: 'Gallery items', value: s?.galleryItems, icon: <BsCamera />, color: '#059669', href: '/admin/gallery' },
    { label: 'Testimonials', value: s?.testimonials, icon: <BsChatQuote />, color: '#7c3aed', href: '/admin/testimonials' },
  ];

  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <>
      <PageHeader
        title={`${greet}, ${user.name.split(' ')[0]}`}
        subtitle="Here’s what’s happening on your website."
        actions={
          <>
            <Link href="/admin/courses/new" className="btn btn-primary"><BsPlusLg /> New course</Link>
            <Link href="/admin/certificates" className="btn btn-outline-secondary"><BsAward /> Issue certificate</Link>
          </>
        }
      />
      <div className="row g-3 mb-4">
        {cards.map((c) => (
          <div key={c.label} className="col-sm-6 col-xl-4 col-xxl-2">
            <Link href={c.href} className="admin-card stat-card text-reset">
              <span className="stat-ic" style={{ background: `${c.color}1a`, color: c.color }}>{c.icon}</span>
              <span>
                <span className="stat-num d-block">{stats.isLoading ? <Skeleton width={50} height={26} /> : (c.value ?? 0).toLocaleString('en-IN')}</span>
                <span className="stat-lbl">{c.label}</span>
              </span>
            </Link>
          </div>
        ))}
      </div>

      {can(['ADMIN']) && (
        <div className="row g-3 mb-4">
          <div className="col-xl-7">
            <div className="admin-card h-100">
              <div className="admin-card-header">
                <h2>Enquiries per month</h2>
                <span className="small text-muted">Last 12 months · {s?.enquiries30d ?? 0} in the last 30 days</span>
              </div>
              <div className="admin-card-body chart-box">{charts.data && <EnquiriesTrend data={charts.data.enquiriesPerMonth} />}</div>
            </div>
          </div>
          <div className="col-xl-5">
            <div className="admin-card h-100">
              <div className="admin-card-header"><h2>Enquiries by course</h2></div>
              <div className="admin-card-body chart-box">
                {charts.data && (charts.data.enquiriesByCourse.length ? <EnquiriesByCourse data={charts.data.enquiriesByCourse} /> : <EmptyState title="No enquiries yet" />)}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="row g-3">
        {can(['ADMIN']) && (
          <div className="col-xl-7">
            <div className="admin-card h-100">
              <div className="admin-card-header">
                <h2>Recent enquiries</h2>
                <Link href="/admin/enquiries" className="small fw-semibold">View all <BsArrowRight /></Link>
              </div>
              <div className="table-responsive data-table">
                <table className="table mb-0">
                  <thead><tr><th>Name</th><th>Course</th><th>Status</th><th>Received</th></tr></thead>
                  <tbody>
                    {stats.isLoading
                      ? Array.from({ length: 4 }).map((_, i) => <tr key={i}><td colSpan={4}><Skeleton /></td></tr>)
                      : s?.recentEnquiries.length
                        ? s.recentEnquiries.map((e) => (
                            <tr key={e.id}>
                              <td><Link href={`/admin/enquiries?open=${e.id}`} className="fw-semibold text-reset">{e.name}</Link><div className="small text-muted">{e.phone}</div></td>
                              <td className="small">{e.course?.title.split(':')[0] ?? <span className="text-muted">General</span>}</td>
                              <td><StatusBadge status={e.status} /></td>
                              <td className="small text-muted">{formatDateTime(e.createdAt)}</td>
                            </tr>
                          ))
                        : <tr><td colSpan={4}><EmptyState title="No enquiries yet" /></td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
        <div className={can(['ADMIN']) ? 'col-xl-5' : 'col-12'}>
          <div className="admin-card h-100">
            <div className="admin-card-header">
              <h2>Recent activity</h2>
              {can(['ADMIN']) && <Link href="/admin/activity" className="small fw-semibold">Activity log <BsArrowRight /></Link>}
            </div>
            <div className="admin-card-body">
              <div className="small text-muted mb-3 d-flex align-items-center gap-2"><BsShieldCheck className="text-success" /> {s?.verifications30d ?? 0} certificate verifications in the last 30 days</div>
              <ul className="list-unstyled d-grid gap-3 mb-0">
                {s?.recentActivity.map((a) => (
                  <li key={a.id} className="d-flex gap-3">
                    <span className="rounded-circle bg-primary flex-shrink-0 mt-2" style={{ width: 8, height: 8 }} />
                    <span className="small">
                      <strong>{a.adminUser?.name ?? 'System'}</strong> {ACTION_VERB[a.action] ?? a.action.toLowerCase()} <strong>{a.entity}</strong>
                      {a.details?.title && <> “{a.details.title}”</>}
                      <span className="d-block text-muted">{formatDateTime(a.createdAt)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
