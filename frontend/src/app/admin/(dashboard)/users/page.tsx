'use client';

import { z } from 'zod';
import ResourceManager, { type ResourceConfig } from '@/components/admin/ResourceManager';
import RequireRole from '@/components/admin/RequireRole';
import { Avatar } from '@/components/admin/AdminShell';
import { ROLE_LABEL, useAuth } from '@/components/admin/AuthContext';
import { passwordRule } from '@/components/admin/PasswordForms';
import { formatDateTime } from '@/lib/utils';
import type { AdminUser, Role } from '@/types';

type U = AdminUser & { lockedUntil: string | null };

const roleOptions = (['SUPER_ADMIN', 'ADMIN', 'EDITOR'] as Role[]).map((r) => ({ value: r, label: ROLE_LABEL[r] }));

const base = {
  name: z.string().trim().min(2, 'Name is required').max(100),
  email: z.string().trim().email('Enter a valid email'),
  role: z.enum(['SUPER_ADMIN', 'ADMIN', 'EDITOR']),
  avatar: z.string().nullable().optional(),
  isActive: z.boolean(),
};

export default function UsersPage() {
  const { user: me } = useAuth();
  const cfg: ResourceConfig<U> = {
    endpoint: '/admin/admin-users',
    title: 'Admin Users',
    singular: 'Admin user',
    subtitle: 'Super Admin: everything. Admin: all content, no user management or website settings. Editor: courses, gallery, announcements, testimonials and certificates (no deleting certificates).',
    statusField: 'isActive',
    writeRoles: [],
    deleteRoles: [],
    filters: [{ key: 'role', label: 'Role', options: roleOptions }],
    columns: [
      { key: 'name', label: 'User', render: (r) => <span className="d-flex align-items-center gap-2"><Avatar user={r} size={34} /><span><span className="fw-semibold d-block">{r.name}{r.id === me.id && <span className="badge text-bg-light ms-2">You</span>}</span><span className="small text-muted">{r.email}</span></span></span> },
      { key: 'role', label: 'Role', render: (r) => <span className="badge-soft bg-role">{ROLE_LABEL[r.role]}</span> },
      { key: 'lastLoginAt', label: 'Last sign-in', render: (r) => (r.lastLoginAt ? formatDateTime(r.lastLoginAt) : <span className="text-muted">Never</span>) },
      { key: 'lockedUntil', label: 'Lock', render: (r) => (r.lockedUntil && new Date(r.lockedUntil) > new Date() ? <span className="badge-soft bg-revoked">Locked</span> : '') },
    ],
    // Password is required when creating, optional when editing (blank = keep current).
    schema: z.object({ ...base, password: z.union([z.literal(''), passwordRule]).optional() }),
    defaults: { name: '', email: '', role: 'EDITOR', avatar: null, isActive: true, password: '' },
    toForm: (r) => ({ name: r.name, email: r.email, role: r.role, avatar: r.avatar, isActive: r.isActive, password: '' }),
    toPayload: (v) => (v.password ? v : { ...v, password: undefined }),
    fields: [
      { name: 'avatar', label: 'Avatar', type: 'image', col: 4, square: true, folder: 'avatars' },
      { name: 'name', label: 'Full name', type: 'text', required: true, col: 8 },
      { name: 'email', label: 'Email', type: 'email', required: true, col: 6 },
      { name: 'role', label: 'Role', type: 'select', options: roleOptions, col: 6 },
      { name: 'password', label: 'Password', type: 'password', col: 6, help: 'Required for new users. When editing, leave blank to keep the current password.' },
      { name: 'isActive', label: 'Active (can sign in)', type: 'switch', col: 6 },
    ],
  };
  return (
    <RequireRole roles={[]}>
      <ResourceManager cfg={cfg} />
    </RequireRole>
  );
}
