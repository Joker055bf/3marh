import React, { useEffect, useRef, useState } from 'react';
import { CircleCheck, CircleX, Info } from './icons';
import { tr } from '../utils/tr';

export type ToastType = 'success' | 'error' | 'info';
type ToastItem = { id: number; msg: string; type: ToastType };

const EVENT = 'app-toast';

/** Show a short message at the top of the screen (instead of a browser popup). */
export const notify = (msg: string, type: ToastType = 'error') => {
  if (typeof window === 'undefined' || !msg) return;
  window.dispatchEvent(new CustomEvent<Omit<ToastItem, 'id'>>(EVENT, { detail: { msg, type } }));
};

const fieldName = (el: HTMLElement): string => {
  const id = el.getAttribute('id');
  const label = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`) : el.closest('label');
  const text = label?.textContent?.trim() || el.getAttribute('aria-label') || el.getAttribute('placeholder') || '';
  return text.replace(/[:*]\s*$/, '').trim();
};

const invalidMessage = (el: HTMLInputElement): string => {
  const name = fieldName(el);
  const v = el.validity;
  if (v.valueMissing) return name ? `${tr('عبّئ خانة')} "${name}"` : tr('عبّئ الخانات المطلوبة');
  if (v.typeMismatch && el.type === 'email') return tr('اكتب بريد إلكتروني صحيح');
  if (v.tooShort) return `${name}: ${tr('القيمة أقصر من المطلوب')}`;
  return name ? `${tr('تأكد من خانة')} "${name}"` : tr('تأكد من البيانات المدخلة');
};

const STYLE: Record<ToastType, string> = {
  success: 'bg-emerald-600',
  error: 'bg-red-600',
  info: 'bg-slate-900 dark:bg-slate-700',
};

/** Mounted once at the app root: shows toasts and replaces the browser's own "fill out this field" bubbles. */
const Toaster: React.FC = () => {
  const [items, setItems] = useState<ToastItem[]>([]);
  const lastInvalid = useRef(0);

  useEffect(() => {
    let seq = 0;
    const push = (msg: string, type: ToastType) => {
      const id = ++seq;
      setItems(prev => [...prev.filter(i => i.msg !== msg), { id, msg, type }].slice(-3));
      setTimeout(() => setItems(prev => prev.filter(i => i.id !== id)), 3500);
    };
    const onToast = (e: Event) => {
      const { msg, type } = (e as CustomEvent<Omit<ToastItem, 'id'>>).detail;
      push(msg, type);
    };
    // A form with an empty or wrong field fires "invalid" on each bad field: show one toast for the first one.
    const onInvalid = (e: Event) => {
      const el = e.target as HTMLInputElement;
      if (!el || !('validity' in el)) return;
      e.preventDefault();
      const now = Date.now();
      if (now - lastInvalid.current < 400) return;
      lastInvalid.current = now;
      el.focus({ preventScroll: false });
      push(invalidMessage(el), 'error');
    };
    window.addEventListener(EVENT, onToast);
    document.addEventListener('invalid', onInvalid, true);
    return () => {
      window.removeEventListener(EVENT, onToast);
      document.removeEventListener('invalid', onInvalid, true);
    };
  }, []);

  if (!items.length) return null;
  return (
    <div className="fixed top-4 inset-x-0 z-[1000] flex flex-col items-center gap-2 px-4 pointer-events-none" aria-live="assertive">
      {items.map(item => {
        const Glyph = item.type === 'success' ? CircleCheck : item.type === 'error' ? CircleX : Info;
        return (
          <div key={item.id} role={item.type === 'error' ? 'alert' : 'status'} className={`flex max-w-md items-start gap-2 px-4 py-3 rounded-2xl shadow-2xl text-white text-sm font-bold animate-slide-up ${STYLE[item.type]}`}>
            <Glyph className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{item.msg}</span>
          </div>
        );
      })}
    </div>
  );
};

export default Toaster;
