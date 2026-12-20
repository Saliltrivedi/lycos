'use client';

import { Modal, Button, Spinner } from 'react-bootstrap';
import { BsExclamationTriangle } from 'react-icons/bs';

export default function ConfirmModal({
  show,
  title = 'Are you sure?',
  message,
  confirmText = 'Delete',
  variant = 'danger',
  loading,
  onConfirm,
  onCancel,
}: {
  show: boolean;
  title?: string;
  message?: React.ReactNode;
  confirmText?: string;
  variant?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal show={show} onHide={onCancel} centered>
      <Modal.Body className="p-4 text-center">
        <div className={`mx-auto mb-3 rounded-4 d-grid bg-${variant}-subtle text-${variant}`} style={{ width: 64, height: 64, placeItems: 'center' }}>
          <BsExclamationTriangle size={28} />
        </div>
        <h2 className="h5 fw-800">{title}</h2>
        {message && <div className="text-muted mb-0">{message}</div>}
        <div className="d-flex gap-2 justify-content-center mt-4">
          <Button variant="light" onClick={onCancel} disabled={loading}>
            Cancel
          </Button>
          <Button variant={variant} onClick={onConfirm} disabled={loading}>
            {loading && <Spinner size="sm" />} {confirmText}
          </Button>
        </div>
      </Modal.Body>
    </Modal>
  );
}
