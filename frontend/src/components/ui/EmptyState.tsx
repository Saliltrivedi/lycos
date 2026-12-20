import { BsInbox } from 'react-icons/bs';

export default function EmptyState({
  title,
  message,
  icon,
  action,
}: {
  title: string;
  message?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty-state" role="status">
      <div className="empty-illustration">{icon ?? <BsInbox size={40} />}</div>
      <h3 className="h5 fw-800 mb-2">{title}</h3>
      {message && <p className="text-muted mb-3 mx-auto" style={{ maxWidth: 420 }}>{message}</p>}
      {action}
    </div>
  );
}
