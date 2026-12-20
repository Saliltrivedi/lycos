'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { Nav, Spinner, Tab } from 'react-bootstrap';
import toast from 'react-hot-toast';
import { BsBoxArrowUpRight, BsCheck2 } from 'react-icons/bs';
import { useState } from 'react';
import { api, ApiError } from '@/lib/admin-api';
import { zs } from '@/lib/admin-schemas';
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges';
import FormField, { type FieldDef } from './fields/FormField';
import SyllabusBuilder from './SyllabusBuilder';

const schema = z
  .object({
    title: zs.req('Title', 200),
    slug: z.string().trim().max(140).optional(),
    categoryId: zs.uuidOrEmpty(),
    thumbnail: zs.url(),
    banner: zs.url(),
    shortDescription: zs.opt(500),
    description: z.string().nullable().optional(),
    duration: zs.opt(60),
    durationMonths: zs.optInt(0, 120),
    fees: zs.optInt(0, 10_000_000),
    discountedFees: zs.optInt(0, 10_000_000),
    eligibility: zs.opt(300),
    level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'ALL_LEVELS']),
    mode: z.enum(['OFFLINE', 'ONLINE', 'HYBRID']),
    batchTiming: zs.opt(200),
    learningOutcomes: zs.list(),
    highlights: zs.list(),
    careerOpportunities: zs.list(),
    faqs: z.array(z.object({ question: z.string().trim(), answer: z.string().trim() })).transform((a) => a.filter((f) => f.question && f.answer)),
    isFeatured: z.boolean(),
    status: z.enum(['DRAFT', 'PUBLISHED', 'INACTIVE']),
    sortOrder: zs.int(),
    metaTitle: zs.opt(70),
    metaDescription: zs.opt(170),
    metaKeywords: zs.opt(300),
    ogImage: zs.url(),
    modules: z
      .array(z.object({ title: z.string().trim(), topics: z.array(z.string()) }))
      .transform((ms) => ms.filter((m) => m.title).map((m) => ({ ...m, topics: m.topics.map((t) => t.trim()).filter(Boolean) }))),
  })
  .refine((d) => d.discountedFees == null || d.fees == null || d.discountedFees <= d.fees, { path: ['discountedFees'], message: 'Discounted fee cannot be higher than the regular fee' });

export const COURSE_DEFAULTS = {
  title: '', slug: '', categoryId: '', thumbnail: null, banner: null, shortDescription: '', description: '', duration: '', durationMonths: null, fees: null,
  discountedFees: null, eligibility: '', level: 'BEGINNER', mode: 'OFFLINE', batchTiming: '', learningOutcomes: [], highlights: [], careerOpportunities: [], faqs: [],
  isFeatured: false, status: 'DRAFT', sortOrder: 0, metaTitle: '', metaDescription: '', metaKeywords: '', ogImage: null, modules: [],
};

export function courseToForm(c: any) {
  return {
    ...COURSE_DEFAULTS,
    ...Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v ?? (COURSE_DEFAULTS as any)[k]])),
    categoryId: c.categoryId ?? '',
    learningOutcomes: c.learningOutcomes ?? [],
    highlights: c.highlights ?? [],
    careerOpportunities: c.careerOpportunities ?? [],
    faqs: c.faqs ?? [],
    modules: (c.modules ?? []).map((m: any) => ({ title: m.title, topics: m.topics.map((t: any) => t.title) })),
  };
}

const TABS: { key: string; label: string; fields: FieldDef[] }[] = [
  {
    key: 'basic',
    label: 'Basic info',
    fields: [
      { name: 'title', label: 'Course title', type: 'text', required: true, col: 8 },
      { name: 'status', label: 'Status', type: 'select', col: 4, options: [{ value: 'DRAFT', label: 'Draft' }, { value: 'PUBLISHED', label: 'Published' }, { value: 'INACTIVE', label: 'Inactive' }] },
      { name: 'slug', label: 'URL slug', type: 'slug', slugFrom: 'title', col: 8, help: 'Leave empty to generate from the title. Changing it changes the page URL.' },
      { name: 'categoryId', label: 'Category', type: 'select', col: 4, emptyOption: '— No category —', optionsFrom: ['/admin/course-categories', 'name'] },
      { name: 'shortDescription', label: 'Short description (cards & search results)', type: 'textarea', rows: 2 },
      { name: 'thumbnail', label: 'Thumbnail (16:10)', type: 'image', col: 6, folder: 'courses' },
      { name: 'banner', label: 'Banner (optional)', type: 'image', col: 6, folder: 'courses' },
      { name: 'isFeatured', label: 'Featured on home page', type: 'switch', col: 6 },
      { name: 'sortOrder', label: 'Display order', type: 'number', col: 6 },
    ],
  },
  {
    key: 'details',
    label: 'Fees & details',
    fields: [
      { name: 'fees', label: 'Fees (₹)', type: 'number', col: 4 },
      { name: 'discountedFees', label: 'Discounted fees (₹)', type: 'number', col: 4 },
      { name: 'duration', label: 'Duration (display)', type: 'text', col: 4, placeholder: '6 Months' },
      { name: 'durationMonths', label: 'Duration in months (for sorting)', type: 'number', col: 4 },
      { name: 'level', label: 'Level', type: 'select', col: 4, options: [{ value: 'BEGINNER', label: 'Beginner' }, { value: 'INTERMEDIATE', label: 'Intermediate' }, { value: 'ADVANCED', label: 'Advanced' }, { value: 'ALL_LEVELS', label: 'All levels' }] },
      { name: 'mode', label: 'Mode', type: 'select', col: 4, options: [{ value: 'OFFLINE', label: 'Classroom' }, { value: 'ONLINE', label: 'Online' }, { value: 'HYBRID', label: 'Online + Classroom' }] },
      { name: 'eligibility', label: 'Eligibility', type: 'text', col: 6 },
      { name: 'batchTiming', label: 'Batch timings', type: 'text', col: 6 },
      { name: 'description', label: 'Full description (overview)', type: 'richtext' },
    ],
  },
  { key: 'syllabus', label: 'Syllabus', fields: [] },
  {
    key: 'outcomes',
    label: 'Outcomes & careers',
    fields: [
      { name: 'learningOutcomes', label: 'Learning outcomes', type: 'list', addLabel: 'Add outcome', col: 6 },
      { name: 'highlights', label: 'Highlights', type: 'list', addLabel: 'Add highlight', col: 6 },
      { name: 'careerOpportunities', label: 'Career opportunities', type: 'list', addLabel: 'Add career', col: 6 },
      { name: 'faqs', label: 'FAQs', type: 'repeater', addLabel: 'Add FAQ', subfields: [{ name: 'question', label: 'Question' }, { name: 'answer', label: 'Answer', type: 'textarea' }] },
    ],
  },
  {
    key: 'seo',
    label: 'SEO',
    fields: [
      { name: 'metaTitle', label: 'Meta title (max 70)', type: 'text', help: 'Defaults to the course title.' },
      { name: 'metaDescription', label: 'Meta description (max 170)', type: 'textarea', rows: 2, help: 'Defaults to the short description.' },
      { name: 'metaKeywords', label: 'Keywords (comma separated)', type: 'text' },
      { name: 'ogImage', label: 'Social share image (1200×630)', type: 'image', col: 6, folder: 'seo' },
    ],
  },
];

export default function CourseForm({ initial, id, slug }: { initial: Record<string, any>; id?: string; slug?: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const [tab, setTab] = useState('basic');
  const { register, control, handleSubmit, setValue, setError, watch, reset, formState: { errors, isDirty, isSubmitting } } = useForm({ resolver: zodResolver(schema as any), defaultValues: initial });
  useUnsavedChanges(isDirty);
  const values = watch();

  const fieldTab: Record<string, string> = Object.fromEntries(TABS.flatMap((t) => t.fields.map((f) => [f.name, t.key])));

  const submit = handleSubmit(
    async (v) => {
      try {
        const res = id ? await api.put<any>(`/admin/courses/${id}`, v) : await api.post<any>('/admin/courses', v);
        toast.success(res.message);
        qc.invalidateQueries({ queryKey: ['/admin/courses'] });
        reset(courseToForm(res.data));
        if (!id) router.replace(`/admin/courses/${res.data.id}`);
      } catch (e) {
        const err = e as ApiError;
        err.fieldErrors?.forEach((fe) => setError(fe.field as any, { message: fe.message }));
        const first = err.fieldErrors?.[0]?.field;
        if (first && fieldTab[first]) setTab(fieldTab[first]!);
        toast.error(err.message);
      }
    },
    (errs) => {
      const first = Object.keys(errs)[0];
      if (first && fieldTab[first]) setTab(fieldTab[first]!);
      toast.error('Please fix the highlighted fields');
    },
  );

  const errorCount = (t: string) => Object.keys(errors).filter((k) => fieldTab[k] === t || (t === 'syllabus' && k === 'modules')).length;

  return (
    <form onSubmit={submit} noValidate>
      <Tab.Container activeKey={tab} onSelect={(k) => setTab(k ?? 'basic')}>
        <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
          <Nav variant="pills" className="gap-2">
            {TABS.map((t) => (
              <Nav.Item key={t.key}>
                <Nav.Link eventKey={t.key}>
                  {t.label} {errorCount(t.key) > 0 && <span className="badge text-bg-danger ms-1">{errorCount(t.key)}</span>}
                </Nav.Link>
              </Nav.Item>
            ))}
          </Nav>
          {slug && values.status === 'PUBLISHED' && (
            <a href={`/courses/${slug}`} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-outline-secondary ms-auto">
              <BsBoxArrowUpRight /> View on website
            </a>
          )}
        </div>
        <div className="admin-card">
          <div className="admin-card-body">
            <Tab.Content>
              {TABS.map((t) => (
                <Tab.Pane key={t.key} eventKey={t.key}>
                  {t.key === 'syllabus' ? (
                    <>
                      <p className="text-muted">Add modules and the topics inside each module. They appear as an accordion on the course page.</p>
                      <Controller control={control} name="modules" render={({ field }) => <SyllabusBuilder value={field.value} onChange={field.onChange} error={(errors.modules as any)?.message} />} />
                    </>
                  ) : (
                    <div className="row g-3">
                      {t.fields.map((f) => <FormField key={f.name} field={f} control={control} register={register} errors={errors} setValue={setValue} values={values} />)}
                    </div>
                  )}
                </Tab.Pane>
              ))}
            </Tab.Content>
            <div className="unsaved-bar">
              {isDirty && <span className="small text-warning me-auto align-self-center">Unsaved changes</span>}
              <Link href="/admin/courses" className="btn btn-light">Back to courses</Link>
              <button type="submit" className="btn btn-primary" disabled={isSubmitting}>{isSubmitting ? <Spinner size="sm" /> : <BsCheck2 />} {id ? 'Save course' : 'Create course'}</button>
            </div>
          </div>
        </div>
      </Tab.Container>
    </form>
  );
}
