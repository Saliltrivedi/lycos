import { revalidateTag } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * On-demand ISR. The backend calls this after admin saves, with the shared secret,
 * so the public site updates immediately instead of waiting for the revalidate window.
 */
export async function POST(req: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || req.headers.get('x-revalidate-secret') !== secret) {
    return NextResponse.json({ success: false, message: 'Invalid secret' }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as { tags?: string[] };
  const allowed = new Set(['all', 'settings', 'contact', 'seo', 'home', 'about', 'courses', 'gallery', 'announcements']);
  const tags = (body.tags ?? []).filter((t) => allowed.has(t));
  tags.forEach((t) => revalidateTag(t));
  return NextResponse.json({ success: true, revalidated: tags, now: Date.now() });
}
