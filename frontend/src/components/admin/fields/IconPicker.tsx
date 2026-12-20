'use client';

import { ICON_NAMES, ICONS } from '@/lib/icons';

export default function IconPicker({ value, onChange }: { value?: string | null; onChange: (v: string) => void }) {
  return (
    <div className="icon-grid" role="radiogroup" aria-label="Choose an icon">
      {ICON_NAMES.map((name) => {
        const Icon = ICONS[name]!;
        return (
          <button key={name} type="button" role="radio" aria-checked={value === name} title={name.replace(/^Bs/, '')} className={value === name ? 'active' : ''} onClick={() => onChange(name)}>
            <Icon size={20} />
          </button>
        );
      })}
    </div>
  );
}
