'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ZodTypeAny } from 'zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Spinner } from 'react-bootstrap';
import toast from 'react-hot-toast';
import { BsCheck2 } from 'react-icons/bs';
import { api, ApiError } from '@/lib/admin-api';
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges';
import { Skeleton } from '@/components/ui/Skeleton';
import FormField, { type FieldDef } from './fields/FormField';

/** Form bound to a single-row settings endpoint (GET + PUT). */
export default function SingletonForm({
  endpoint,
  saveEndpoint,
  schema,
  fields,
  toForm,
  toPayload,
  readOnly,
  children,
}: {
  endpoint: string;
  saveEndpoint?: string;
  schema: ZodTypeAny;
  fields: FieldDef[];
  toForm?: (d: any) => Record<string, any>;
  toPayload?: (v: any) => Record<string, any>;
  readOnly?: boolean;
  children?: (values: any) => React.ReactNode;
}) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: [endpoint], queryFn: () => api.get<any>(endpoint).then((r) => r.data) });
  const { register, control, handleSubmit, reset, setValue, setError, watch, formState: { errors, isDirty, isSubmitting } } = useForm({ resolver: zodResolver(schema as any) });
  useUnsavedChanges(isDirty);
  useEffect(() => {
    if (q.data) reset(toForm ? toForm(q.data) : q.data);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.data]);
  const values = watch();

  const submit = handleSubmit(async (v) => {
    try {
      const res = await api.put(saveEndpoint ?? endpoint, toPayload ? toPayload(v) : v);
      toast.success(res.message);
      qc.setQueryData([endpoint], res.data);
      reset(toForm ? toForm(res.data) : (res.data as any));
    } catch (e) {
      const err = e as ApiError;
      err.fieldErrors?.forEach((fe) => setError(fe.field as any, { message: fe.message }));
      toast.error(err.message);
    }
  }, (errs) => toast.error(`Please fix ${Object.keys(errs).length} field(s) highlighted in red`));

  if (q.isLoading) return <div className="admin-card admin-card-body d-grid gap-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} height={44} />)}</div>;

  return (
    <form onSubmit={submit} noValidate className="admin-card">
      <div className="admin-card-body">
        <fieldset disabled={readOnly}>
          <div className="row g-3">
            {fields.map((f) => <FormField key={f.name} field={f} control={control} register={register} errors={errors} setValue={setValue} values={values} />)}
          </div>
        </fieldset>
        {children?.(values)}
        {!readOnly && (
          <div className="unsaved-bar">
            {isDirty && <span className="small text-warning me-auto align-self-center">You have unsaved changes</span>}
            <button type="button" className="btn btn-light" disabled={!isDirty || isSubmitting} onClick={() => reset(toForm ? toForm(q.data) : q.data)}>Discard</button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>{isSubmitting ? <Spinner size="sm" /> : <BsCheck2 />} Save changes</button>
          </div>
        )}
      </div>
    </form>
  );
}
