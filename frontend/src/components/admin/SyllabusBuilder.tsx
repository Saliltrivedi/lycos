'use client';

import { BsArrowDown, BsArrowUp, BsPlus, BsTrash, BsX } from 'react-icons/bs';

export interface ModuleValue {
  title: string;
  topics: string[];
}

/** Modules → topics editor with add / remove / reorder. */
export default function SyllabusBuilder({ value, onChange, error }: { value: ModuleValue[]; onChange: (v: ModuleValue[]) => void; error?: string }) {
  const modules = value ?? [];
  const update = (i: number, patch: Partial<ModuleValue>) => onChange(modules.map((m, j) => (j === i ? { ...m, ...patch } : m)));
  const move = <T,>(arr: T[], i: number, d: number) => {
    const next = [...arr];
    const [x] = next.splice(i, 1);
    next.splice(i + d, 0, x!);
    return next;
  };
  return (
    <div className="syllabus-builder">
      {modules.map((m, i) => (
        <div key={i} className="module-box">
          <div className="d-flex gap-2 align-items-center mb-2">
            <span className="badge text-bg-primary rounded-pill">{i + 1}</span>
            <input className="form-control fw-semibold" placeholder="Module title, e.g. MS Excel" value={m.title} onChange={(e) => update(i, { title: e.target.value })} aria-label={`Module ${i + 1} title`} />
            <div className="btn-group">
              <button type="button" className="btn btn-light" onClick={() => onChange(move(modules, i, -1))} disabled={i === 0} aria-label="Move module up"><BsArrowUp /></button>
              <button type="button" className="btn btn-light" onClick={() => onChange(move(modules, i, 1))} disabled={i === modules.length - 1} aria-label="Move module down"><BsArrowDown /></button>
              <button type="button" className="btn btn-light text-danger" onClick={() => onChange(modules.filter((_, j) => j !== i))} aria-label="Remove module"><BsTrash /></button>
            </div>
          </div>
          <div className="ps-md-4 d-grid gap-2">
            {m.topics.map((t, k) => (
              <div key={k} className="input-group input-group-sm">
                <span className="input-group-text">{i + 1}.{k + 1}</span>
                <input className="form-control" value={t} placeholder="Topic" onChange={(e) => update(i, { topics: m.topics.map((x, z) => (z === k ? e.target.value : x)) })} aria-label={`Topic ${k + 1}`} />
                <button type="button" className="btn btn-outline-secondary" onClick={() => update(i, { topics: move(m.topics, k, -1) })} disabled={k === 0} aria-label="Move topic up"><BsArrowUp /></button>
                <button type="button" className="btn btn-outline-secondary" onClick={() => update(i, { topics: move(m.topics, k, 1) })} disabled={k === m.topics.length - 1} aria-label="Move topic down"><BsArrowDown /></button>
                <button type="button" className="btn btn-outline-danger" onClick={() => update(i, { topics: m.topics.filter((_, z) => z !== k) })} aria-label="Remove topic"><BsX /></button>
              </div>
            ))}
            <div>
              <button type="button" className="btn btn-sm btn-link px-0" onClick={() => update(i, { topics: [...m.topics, ''] })}><BsPlus /> Add topic</button>
            </div>
          </div>
        </div>
      ))}
      {error && <div className="invalid-feedback d-block mb-2">{error}</div>}
      <button type="button" className="btn btn-outline-primary" onClick={() => onChange([...modules, { title: '', topics: [''] }])}>
        <BsPlus /> Add module
      </button>
    </div>
  );
}
