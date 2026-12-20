import type { Request } from 'express';
import { prisma } from '../config/prisma';
import { logger } from '../config/logger';

export async function logActivity(
  req: Request,
  action: string,
  entity: string,
  entityId?: string | null,
  details?: Record<string, unknown>,
): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        adminUserId: req.user?.id ?? null,
        action,
        entity,
        entityId: entityId ?? null,
        details: (details as any) ?? undefined,
        ip: req.ip,
      },
    });
  } catch (err) {
    logger.warn('Failed to write activity log', { err });
  }
}
