'use client';

import dynamic from 'next/dynamic';
import { Controller, type Control, type FieldErrors, type UseFormRegister, type UseFormSetValue } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import { BsStarFill, BsStar } from 'react-icons/bs';
import { api } from '@/lib/admin-api';
import { slugify } from '@/lib/utils';
import ImageField from './ImageField';
import ListField from './ListField';
import RepeaterField, { type SubField } from './RepeaterField';
import IconPicker from './IconPicker';

const RichTextEditor = dynamic(() => import('./RichTextEditor'), {
  ssr: false,
  loading: () => <div className="tiptap-editor"><div className="ProseMirror text-muted">Loading editor…</div></div>,
});

export type FieldType =
  | 'text' | 'textarea' | 'number' | 'switch' | 'select' | 'image' | 'video' | 'richtext' | 'date'
  | 'color' | 'icon' | 'list' | 'repeater' | 'slug' | 'password' | 'email' | 'rating' | 'heading';

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  col?: number; // bootstrap md columns (default 12)
  help?: string;
  placeholder?: string;
  required?: boolean;
  options?: { value: string; label: string }[];
  /** Load select options from an admin endpoint: [endpoint, labelKey] */
  optionsFrom?: [string, string];
  emptyOption?: string;
  slugFrom?: string;
  subfields?: SubField[];
  addLabel?: string;
  folder?: string;
  square?: boolean;
  rows?: number;
  showIf?: (values: Record<string, any>) => boolean;
}

function getError(errors: FieldErrors, name: string): string | undefined {
  const parts = name.split('.');
  let cur: any = errors;
  for (const p of parts) cur = cur?.[p];
  return cur?.message as string | undefined;
}

function AsyncOptions({ endpoint, labelKey }: { endpoint: string; labelKey: string }) {
  const q = useQuery({ queryKey: [endpoint, 'options'], queryFn: () => api.get<any[]>(`${endpoint}?limit=100`).then((r) => r.data), staleTime: 60_000 });
  return (
    <>
      {(q.data ?? []).map((o) => (
        <option key={o.id} value={o.id}>
          {o[labelKey]}
        </option>
      ))}
    </>
  );
}

export default function FormField({
  field: f,
  control,
  register,
  errors,
  setValue,
  values,
}: {
  field: FieldDef;
  // Loosely typed so typed useForm() instances of any shape can be passed.
  control: Control<any, any, any> | any;
  register: UseFormRegister<any>;
  errors: FieldErrors<any>;
  setValue: UseFormSetValue<any>;
  values: Record<string, any>;
}) {
  if (f.showIf && !f.showIf(values)) return null;
  const id = `f-${f.name.replace(/\./g, '-')}`;
  const error = getError(errors, f.name);
  const col = `col-md-${f.col ?? 12}`;
  const label = (
    <label className="form-label" htmlFor={id}>
      {f.label} {f.required && <span className="text-danger">*</span>}
    </label>
  );
  const help = f.help && <div className="form-text">{f.help}</div>;
  const err = error && <div className="invalid-feedback d-block">{error}</div>;
  const cls = `form-control ${error ? 'is-invalid' : ''}`;

  if (f.type === 'heading') {
    return (
      <div className="col-12 pt-2">
        <h3 className="h6 fw-800 text-uppercase text-muted mb-0" style={{ letterSpacing: '0.08em' }}>{f.label}</h3>
        {f.help && <div className="small text-muted">{f.help}</div>}
        <hr className="mt-2 mb-0" />
      </div>
    );
  }

  if (f.type === 'switch') {
    return (
      <div className={col}>
        <div className="form-check form-switch mt-md-4 pt-md-2">
          <input className="form-check-input" type="checkbox" role="switch" id={id} {...register(f.name)} />
          <label className="form-check-label fw-semibold" htmlFor={id}>{f.label}</label>
        </div>
        {help}
      </div>
    );
  }

  let control_: React.ReactNode;
  switch (f.type) {
    case 'textarea':
      control_ = <textarea id={id} className={cls} rows={f.rows ?? 3} placeholder={f.placeholder} {...register(f.name)} />;
      break;
    case 'number':
      control_ = <input id={id} type="number" className={cls} placeholder={f.placeholder} {...register(f.name, { setValueAs: (v) => (v === '' || v === null ? null : Number(v)) })} />;
      break;
    case 'date':
      control_ = <input id={id} type="date" className={cls} {...register(f.name)} />;
      break;
    case 'password':
      control_ = <input id={id} type="password" autoComplete="new-password" className={cls} placeholder={f.placeholder} {...register(f.name)} />;
      break;
    case 'email':
      control_ = <input id={id} type="email" className={cls} placeholder={f.placeholder} {...register(f.name)} />;
      break;
    case 'select':
      control_ = (
        <select id={id} className={`form-select ${error ? 'is-invalid' : ''}`} {...register(f.name)}>
          {f.emptyOption !== undefined && <option value="">{f.emptyOption}</option>}
          {f.options?.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
          {f.optionsFrom && <AsyncOptions endpoint={f.optionsFrom[0]} labelKey={f.optionsFrom[1]} />}
        </select>
      );
      break;
    case 'slug':
      control_ = (
        <div className="input-group">
          <input id={id} className={cls} placeholder={f.placeholder ?? 'auto-generated-from-title'} {...register(f.name)} />
          {f.slugFrom && (
            <button type="button" className="btn btn-outline-secondary" onClick={() => setValue(f.name, slugify(values[f.slugFrom!] ?? ''), { shouldDirty: true })}>
              Generate
            </button>
          )}
        </div>
      );
      break;
    case 'color':
      control_ = (
        <Controller
          control={control}
          name={f.name}
          render={({ field }) => (
            <div className="input-group">
              <input type="color" className="form-control form-control-color color-swatch" value={field.value || '#000000'} onChange={(e) => field.onChange(e.target.value.toUpperCase())} aria-label={`${f.label} picker`} />
              <input id={id} className={cls} value={field.value ?? ''} onChange={(e) => field.onChange(e.target.value)} placeholder="#4F46E5" />
            </div>
          )}
        />
      );
      break;
    case 'image':
    case 'video':
      control_ = (
        <Controller control={control} name={f.name} render={({ field }) => <ImageField id={id} value={field.value} onChange={(v) => field.onChange(v)} folder={f.folder} square={f.square} kind={f.type === 'video' ? 'video' : 'image'} invalid={!!error} />} />
      );
      break;
    case 'richtext':
      control_ = <Controller control={control} name={f.name} render={({ field }) => <RichTextEditor id={id} value={field.value} onChange={field.onChange} placeholder={f.placeholder} />} />;
      break;
    case 'icon':
      control_ = <Controller control={control} name={f.name} render={({ field }) => <IconPicker value={field.value} onChange={field.onChange} />} />;
      break;
    case 'list':
      control_ = <Controller control={control} name={f.name} render={({ field }) => <ListField id={id} value={field.value} onChange={field.onChange} placeholder={f.placeholder} addLabel={f.addLabel} />} />;
      break;
    case 'repeater':
      control_ = <Controller control={control} name={f.name} render={({ field }) => <RepeaterField value={field.value} onChange={field.onChange} fields={f.subfields ?? []} addLabel={f.addLabel} />} />;
      break;
    case 'rating':
      control_ = (
        <Controller
          control={control}
          name={f.name}
          render={({ field }) => (
            <div className="d-flex gap-1 fs-4 text-warning" role="radiogroup" aria-label={f.label}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={field.value === n} className="btn btn-link p-0 text-warning" onClick={() => field.onChange(n)} aria-label={`${n} star${n > 1 ? 's' : ''}`}>
                  {n <= (field.value ?? 0) ? <BsStarFill /> : <BsStar />}
                </button>
              ))}
            </div>
          )}
        />
      );
      break;
    default:
      control_ = <input id={id} className={cls} placeholder={f.placeholder} {...register(f.name)} />;
  }

  return (
    <div className={col}>
      {label}
      {control_}
      {err}
      {help}
    </div>
  );
}
