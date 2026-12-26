import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, LayoutGrid } from './icons';
import { tr } from '../utils/tr';

export interface UnitOption {
  unit: string;
  tenantName?: string;
}

interface UnitFilterProps {
  units: UnitOption[];
  /** Selected unit numbers; empty means all units. */
  selected: string[];
  onChange: (selected: string[]) => void;
}

/**
 * Dropdown to pick one unit, several, or all of them. The list opens in the page flow (not
 * floating) so the card around it can't cut it off, and stays open while units are ticked.
 */
const UnitFilter: React.FC<UnitFilterProps> = ({ units, selected, onChange }) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const toggle = (unit: string) =>
    onChange(selected.includes(unit) ? selected.filter(u => u !== unit) : [...selected, unit]);

  const picked = units.filter(o => selected.includes(o.unit));
  const summary = picked.length === 0
    ? tr('كل الوحدات')
    : picked.length === 1
      ? `${tr('وحدة')} ${picked[0].unit}${picked[0].tenantName ? ` - ${picked[0].tenantName}` : ''}`
      : `${tr('الوحدات')} ${picked.map(o => o.unit).join('، ')}`;

  const row = (key: string, active: boolean, onClick: () => void, label: React.ReactNode, note?: string) => (
    <button
      key={key}
      type="button"
      role="checkbox"
      aria-checked={active}
      onClick={onClick}
      className="flex min-h-[46px] w-full items-center gap-3 px-3 py-2 text-start hover:bg-slate-50 dark:hover:bg-slate-800"
    >
      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 ${active
        ? 'border-slate-950 bg-slate-950 text-white dark:border-white dark:bg-white dark:text-slate-950'
        : 'border-slate-300 dark:border-slate-600'}`}>
        {active && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
      </span>
      <span className="shrink-0 text-sm font-bold text-slate-900 dark:text-slate-100">{label}</span>
      {note && <span className="min-w-0 flex-1 truncate text-end text-xs text-slate-500 dark:text-slate-400">{note}</span>}
    </button>
  );

  return (
    <div
      ref={rootRef}
      onKeyDown={e => {
        if (e.key === 'Escape' && open) { setOpen(false); triggerRef.current?.focus(); }
      }}
    >
      <p id="unit-filter-label" className="mb-1.5 text-xs font-bold text-slate-500 dark:text-slate-400">{tr('الوحدات')}:</p>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls="unit-filter-list"
        aria-labelledby="unit-filter-label unit-filter-value"
        onClick={() => setOpen(o => !o)}
        className="field flex w-full items-center gap-2 text-start"
      >
        <LayoutGrid className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
        <span id="unit-filter-value" className="min-w-0 flex-1 truncate text-sm font-bold">{summary}</span>
        <ChevronDown className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <div
          id="unit-filter-list"
          role="group"
          aria-labelledby="unit-filter-label"
          className="mt-1.5 max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-700 dark:bg-slate-900"
        >
          {row('all', selected.length === 0, () => onChange([]), tr('الكل'))}
          {units.map(({ unit, tenantName }) =>
            row(unit, selected.includes(unit), () => toggle(unit), `${tr('وحدة')} ${unit}`, tenantName))}
        </div>
      )}
    </div>
  );
};

export default UnitFilter;
