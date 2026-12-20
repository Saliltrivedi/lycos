const MAP: Record<string, string> = {
  NEW: 'bg-new', CONTACTED: 'bg-contacted', FOLLOW_UP: 'bg-followup', CONVERTED: 'bg-converted', CLOSED: 'bg-closed',
  ACTIVE: 'bg-active', INACTIVE: 'bg-inactive', REVOKED: 'bg-revoked', DRAFT: 'bg-draft', PUBLISHED: 'bg-published',
};
const LABEL: Record<string, string> = { FOLLOW_UP: 'Follow-up' };

export function StatusBadge({ status }: { status: string }) {
  return <span className={`badge-soft ${MAP[status] ?? 'bg-inactive'}`}>{LABEL[status] ?? status.charAt(0) + status.slice(1).toLowerCase()}</span>;
}

export function Thumb({ src, round }: { src?: string | null; round?: boolean }) {
  return src ? <img src={src} alt="" className={round ? 'thumb-round' : 'thumb'} loading="lazy" /> : <span className={`${round ? 'thumb-round' : 'thumb'} d-inline-block`} />;
}
