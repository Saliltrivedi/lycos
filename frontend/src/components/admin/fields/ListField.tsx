'use client';

import { BsArrowDown, BsArrowUp, BsPlus, BsX } from 'react-icons/bs';

/** Editable list of strings (learning outcomes, highlights, phone numbers…). */
export default function ListField({ value, onChange, placeholder, addLabel = 'Add item', id }: { value?: string[] | null; onChange: (v: string[]) => void; placeholder?: string; addLabel?: string; id?: string }) {
  const items = value ?? [];
  const set = (i: number, v: string) => onChange(items.map((x, j) => (j === i ? v : x)));
  const move = (i: number, d: number) => {
    const next = [...items];
    const [x] = next.splice(i, 1);
    next.splice(i + d, 0, x!);
    onChange(next);
  };
  return (
    <div className="d-grid gap-2">
      {items.map((item, i) => (
        <div key={i} className="input-group">
          <input id={i === 0 ? id : undefined} className="form-control" value={item} placeholder={placeholder} onChange={(e) => set(i, e.target.value)} aria-label={`Item ${i + 1}`} />
          <button type="button" className="btn btn-outline-secondary" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up"><BsArrowUp /></button>
          <button type="button" className="btn btn-outline-secondary" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Move down"><BsArrowDown /></button>
          <button type="button" className="btn btn-outline-danger" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Remove"><BsX /></button>
        </div>
      ))}
      <div>
        <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => onChange([...items, ''])}>
          <BsPlus /> {addLabel}
        </button>
      </div>
    </div>
  );
}
