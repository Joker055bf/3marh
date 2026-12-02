import React, { ReactNode, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { tr } from '../utils/tr';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children }) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  // Escape closes the dialog
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div className="fixed top-0 left-0 w-full h-[100dvh] z-[100] overflow-y-auto" onClick={onClose}>
      {/* Centred on every screen size */}
      <div className="flex min-h-full items-center justify-center p-4 sm:p-6">

        {/* Background overlay */}
        <div className="modal-backdrop fixed top-0 left-0 w-full h-[100dvh] bg-slate-950/45 backdrop-blur-[6px]" aria-hidden="true" />

        {/* Modal panel */}
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="modal-panel relative w-full max-w-md rounded-[1.75rem] bg-white dark:bg-slate-900 p-5 shadow-2xl ring-1 ring-slate-900/5 dark:ring-white/10"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex justify-between items-center gap-3 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={tr('إغلاق')}
              className="flex-none w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div>
            {children}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default Modal;
