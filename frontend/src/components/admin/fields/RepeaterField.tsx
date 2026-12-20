'use client';

import { BsArrowDown, BsArrowUp, BsPlus, BsTrash } from 'react-icons/bs';

export interface SubField {
  name: string;
  label: string;
  type?: 'text' | 'textarea';
  placeholder?: string;
}

/** List of small objects, e.g. FAQs ({question, answer}) or menu links ({label, href}). */
export default function RepeaterField({ value, onChange, fields, addLabel = 'Add', itemLabel = 'Item' }: { value?: Record<string, string>[] | null; onChange: (v: Record<string, string>[]) => void; fields: SubField[]; addLabel?: string; itemLabel?: string }) {
  const items = value ?? [];
  const blank = Object.fromEntries(fields.map((f) => [f.name, '']));
  const set = (i: number, k: string, v: string) => onChange(items.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const move = (i: number, d: number) => {
    const next = [...items];
    const [x] = next.splice(i, 1);
    next.splice(i + d, 0, x!);
    onChange(next);
  };
  const inline = fields.every((f) => f.type !== 'textarea');
  return (
    <div className="d-grid gap-2">
      {items.map((item, i) => (
        <div key={i} className="border rounded-3 p-2 p-md-3 bg-body-tertiary">
          <div className="d-flex align-items-center justify-content-between mb-2">
            <span className="small fw-bold text-muted">{itemLabel} {i + 1}</span>
            <div className="btn-group btn-group-sm">
              <button type="button" className="btn btn-light" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up"><BsArrowUp /></button>
              <button type="button" className="btn btn-light" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Move down"><BsArrowDown /></button>
              <button type="button" className="btn btn-light text-danger" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Remove"><BsTrash /></button>
            </div>
          </div>
          <div className={inline ? 'row g-2' : 'd-grid gap-2'}>
            {fields.map((f) => (
              <div key={f.name} className={inline ? 'col-md' : ''}>
                <label className="form-label small mb-1" htmlFor={`rep-${f.name}-${i}`}>{f.label}</label>
                {f.type === 'textarea' ? (
                  <textarea id={`rep-${f.name}-${i}`} className="form-control" rows={3} value={item[f.name] ?? ''} placeholder={f.placeholder} onChange={(e) => set(i, f.name, e.target.value)} />
                ) : (
                  <input id={`rep-${f.name}-${i}`} className="form-control" value={item[f.name] ?? ''} placeholder={f.placeholder} onChange={(e) => set(i, f.name, e.target.value)} />
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
      <div>
        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onChange([...items, { ...blank }])}>
          <BsPlus /> {addLabel}
        </button>
      </div>
    </div>
  );
}
