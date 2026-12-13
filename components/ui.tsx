import React from 'react';

import {
  Building, Banknote, ReceiptText, NotebookPen, ClipboardList, Users, Bell, Search, ChartNoAxesCombined,
  TriangleExclamationPoint, Download, ChevronLeft, Plus, Pencil, CircleX, CircleCheck, Clock, Undo2, Trash,
  User, Dot, House, Settings, MessageCircle, LogOut, ArrowLeft, CalendarDays, type LucideIcon,
} from 'lucide-react';

// Shared line icons (Lucide) so every screen uses the same icon style.
export const ICONS = {
  building: Building,
  cash: Banknote,
  receipt: ReceiptText,
  note: NotebookPen,
  clipboard: ClipboardList,
  users: Users,
  bell: Bell,
  search: Search,
  chart: ChartNoAxesCombined,
  warning: TriangleExclamationPoint,
  download: Download,
  chevron: ChevronLeft,
  plus: Plus,
  pencil: Pencil,
  xCircle: CircleX,
  checkCircle: CircleCheck,
  half: Clock,
  undo: Undo2,
  trash: Trash,
  user: User,
  dot: Dot,
  home: House,
  cog: Settings,
  chat: MessageCircle,
  logout: LogOut,
  arrowLeft: ArrowLeft,
  calendar: CalendarDays,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

export const Icon: React.FC<{ name: IconName; className?: string; strokeWidth?: number }> = ({ name, className = 'w-5 h-5', strokeWidth = 2 }) => {
  const Glyph = ICONS[name];
  return <Glyph className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
};

// One empty-state look for every list in the app.
export const EmptyState: React.FC<{ icon: IconName; text: React.ReactNode; children?: React.ReactNode; className?: string }> = ({ icon, text, children, className = '' }) => (
  <div className={`text-center py-12 px-6 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/40 animate-fade-in ${className}`}>
    <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-900/40 dark:text-blue-300">
      <Icon name={icon} className="w-7 h-7" />
    </span>
    <p className="text-slate-500 dark:text-slate-400 font-medium">{text}</p>
    {children}
  </div>
);
