'use client';

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const tooltipStyle = { borderRadius: 12, border: '1px solid var(--bs-border-color)', background: 'var(--bs-body-bg)', color: 'var(--bs-body-color)', fontSize: 13 };

export function EnquiriesTrend({ data }: { data: { label: string; enquiries: number; converted: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="gEnq" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--brand-primary)" stopOpacity={0.35} />
            <stop offset="100%" stopColor="var(--brand-primary)" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="gConv" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity={0.3} />
            <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--bs-border-color)" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 12, fill: 'var(--bs-secondary-color)' }} axisLine={false} tickLine={false} />
        <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: 'var(--bs-secondary-color)' }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={tooltipStyle} />
        <Legend iconType="circle" wrapperStyle={{ fontSize: 13 }} />
        <Area type="monotone" dataKey="enquiries" name="Enquiries" stroke="var(--brand-primary)" strokeWidth={2.5} fill="url(#gEnq)" />
        <Area type="monotone" dataKey="converted" name="Converted" stroke="#10b981" strokeWidth={2.5} fill="url(#gConv)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function EnquiriesByCourse({ data }: { data: { course: string; count: number }[] }) {
  const rows = data.map((d) => ({ ...d, course: d.course.split(':')[0] }));
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--bs-border-color)" horizontal={false} />
        <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: 'var(--bs-secondary-color)' }} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="course" width={120} tick={{ fontSize: 12, fill: 'var(--bs-secondary-color)' }} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(var(--brand-primary-rgb), 0.06)' }} />
        <Bar dataKey="count" name="Enquiries" fill="var(--brand-primary)" radius={[0, 8, 8, 0]} barSize={16} />
      </BarChart>
    </ResponsiveContainer>
  );
}
