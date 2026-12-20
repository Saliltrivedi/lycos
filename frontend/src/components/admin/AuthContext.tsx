'use client';

import { createContext, useContext } from 'react';
import type { AdminUser, Role } from '@/types';

export interface AuthCtx {
  user: AdminUser;
  can: (roles?: Role[]) => boolean;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthCtx | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside the admin shell');
  return ctx;
}

export const ROLE_LABEL: Record<Role, string> = { SUPER_ADMIN: 'Super Admin', ADMIN: 'Admin', EDITOR: 'Editor' };

/** Role list helper: SUPER_ADMIN is implicitly allowed everywhere. */
export const canAccess = (role: Role, roles?: Role[]) => !roles || role === 'SUPER_ADMIN' || roles.includes(role);
