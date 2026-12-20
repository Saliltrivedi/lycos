'use client';

import { BsShieldLock } from 'react-icons/bs';
import type { Role } from '@/types';
import EmptyState from '@/components/ui/EmptyState';
import { useAuth } from './AuthContext';

/** Hides a page from roles that cannot use it. The API enforces the same rules. */
export default function RequireRole({ roles, children }: { roles?: Role[]; children: React.ReactNode }) {
  const { can } = useAuth();
  if (!can(roles)) {
    return (
      <div className="admin-card">
        <EmptyState icon={<BsShieldLock size={40} />} title="Access restricted" message="Your role does not have permission to view this section. Contact a Super Admin if you need access." />
      </div>
    );
  }
  return <>{children}</>;
}
