'use client';

import { useEffect, useState } from 'react';
import { Modal, Spinner } from 'react-bootstrap';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { BsGripVertical } from 'react-icons/bs';
import { api } from '@/lib/admin-api';

function Row({ id, children }: { id: string; children: React.ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`sortable-row ${isDragging ? 'dragging' : ''}`}>
      <button type="button" className="drag-handle" {...attributes} {...listeners} aria-label="Drag to reorder">
        <BsGripVertical size={18} />
      </button>
      {children}
    </div>
  );
}

/** Drag & drop (or keyboard: space + arrows) ordering. Saves via PATCH {endpoint}/reorder. */
export function SortableList<T extends { id: string }>({ items, onChange, render }: { items: T[]; onChange: (items: T[]) => void; render: (item: T) => React.ReactNode }) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = items.findIndex((i) => i.id === e.active.id);
    const to = items.findIndex((i) => i.id === e.over!.id);
    onChange(arrayMove(items, from, to));
  };
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        {items.map((item) => (
          <Row key={item.id} id={item.id}>
            {render(item)}
          </Row>
        ))}
      </SortableContext>
    </DndContext>
  );
}

export default function ReorderModal<T extends { id: string }>({
  show,
  onHide,
  endpoint,
  label,
  onSaved,
}: {
  show: boolean;
  onHide: () => void;
  endpoint: string;
  label: (row: T) => React.ReactNode;
  onSaved: () => void;
}) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!show) return;
    setLoading(true);
    api
      .get<T[]>(`${endpoint}?limit=100&sort=sortOrder&order=asc`)
      .then((r) => setItems(r.data))
      .finally(() => setLoading(false));
  }, [show, endpoint]);

  const save = async () => {
    setSaving(true);
    try {
      await api.patch(`${endpoint}/reorder`, { ids: items.map((i) => i.id) });
      onSaved();
      onHide();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal show={show} onHide={onHide} centered scrollable>
      <Modal.Header closeButton>
        <Modal.Title className="h5 fw-800">Reorder</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <p className="small text-muted">Drag items (or focus the handle and use Space + arrow keys) into the order they should appear on the website.</p>
        {loading ? <div className="text-center py-4"><Spinner /></div> : <SortableList items={items} onChange={setItems} render={label} />}
      </Modal.Body>
      <Modal.Footer>
        <button type="button" className="btn btn-light" onClick={onHide}>Cancel</button>
        <button type="button" className="btn btn-primary" onClick={save} disabled={saving || loading}>
          {saving && <Spinner size="sm" />} Save order
        </button>
      </Modal.Footer>
    </Modal>
  );
}
