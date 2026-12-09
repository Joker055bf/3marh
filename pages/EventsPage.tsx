import React, { useState, useEffect, useMemo } from 'react';
import { tr, isEnglish, trLogDescription } from '../utils/tr';
import { Icon, IconName, EmptyState } from '../components/ui';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import { getActivityLog } from '../services/dbService';
import { ActivityLog } from '../types';
import { usePermissions } from '../hooks/usePermissions';
import AccessDenied from '../components/AccessDenied';

const TYPE_LABELS: Record<string, { label: string; color: string; icon: IconName }> = {
  tenant_added:      { label: 'إضافة مستأجر', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400', icon: 'plus' },
  tenant_edited:     { label: 'تعديل مستأجر', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400', icon: 'pencil' },
  tenant_terminated: { label: 'إنهاء عقد', color: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400', icon: 'xCircle' },
  payment_paid:      { label: 'دفعة مكتملة', color: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400', icon: 'checkCircle' },
  payment_partial:   { label: 'دفعة جزئية', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400', icon: 'half' },
  payment_unpaid:    { label: 'إلغاء دفع', color: 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-400', icon: 'undo' },
  expense_added:     { label: 'مصروف مضاف', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400', icon: 'receipt' },
  expense_deleted:   { label: 'حذف مصروف', color: 'bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-400', icon: 'trash' },
  deposit_added:     { label: 'إيداع مضاف', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400', icon: 'cash' },
  deposit_deleted:   { label: 'حذف إيداع', color: 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-400', icon: 'trash' },
  worker_action:     { label: 'فعل عامل', color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400', icon: 'user' },
};

const FILTER_TYPES = [
  { key: 'all',      label: 'الكل' },
  { key: 'tenants',  label: 'المستأجرون' },
  { key: 'overdue',  label: 'المتأخرة' },
  { key: 'partial',  label: 'الجزئية' },
  { key: 'workers',  label: 'العمال' },
];

// Groups logs (already in display order) under a readable day heading.
const groupByDay = <T extends { date: string; timestamp: number }>(logs: T[]): [string, T[]][] => {
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86400000).toDateString();
  const groups = new Map<string, T[]>();
  logs.forEach(log => {
    const d = new Date(log.timestamp);
    const key = d.toDateString() === today ? tr('اليوم')
      : d.toDateString() === yesterday ? tr('أمس')
      : new Intl.DateTimeFormat(isEnglish() ? 'en-GB' : 'ar-SA', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', calendar: 'gregory' }).format(d);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(log);
  });
  return Array.from(groups.entries());
};

const EventsPage: React.FC = () => {
  const navigate = useNavigate();
  const { buildingName } = useParams<{ buildingName?: string }>();
  const decodedBuildingName = buildingName ? decodeURIComponent(buildingName) : undefined;
  const { can, canAccessBuilding } = usePermissions();

  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [filterType, setFilterType] = useState('all');
  const [filterYear, setFilterYear]   = useState('');
  const [filterMonth, setFilterMonth] = useState('');
  const [filterDay, setFilterDay]     = useState('');

  useEffect(() => {
    if (!can('canViewEvents')) return;
    let allLogs = getActivityLog().filter(l => canAccessBuilding(l.buildingName));
    // If viewing from a specific building, filter by building
    if (decodedBuildingName) {
      if (!canAccessBuilding(decodedBuildingName)) {
        setLogs([]);
        return;
      }
      allLogs = allLogs.filter(l => l.buildingName === decodedBuildingName);
    }
    setLogs(allLogs);
  }, [can, canAccessBuilding, decodedBuildingName]);

  const years = useMemo(() => {
    const s = new Set(logs.map(l => l.date?.slice(0, 4)).filter(Boolean));
    return [...s].sort().reverse();
  }, [logs]);

  const months = useMemo(() => {
    if (!filterYear) return [];
    const s = new Set(logs.filter(l => l.date?.startsWith(filterYear)).map(l => l.date?.slice(5, 7)).filter(Boolean));
    return [...s].sort();
  }, [logs, filterYear]);

  const days = useMemo(() => {
    const prefix = filterYear && filterMonth ? `${filterYear}-${filterMonth}` : filterYear || '';
    if (!prefix) return [];
    const s = new Set(logs.filter(l => l.date?.startsWith(prefix)).map(l => l.date?.slice(8, 10)).filter(Boolean));
    return [...s].sort();
  }, [logs, filterYear, filterMonth]);

  const filtered = useMemo(() => {
    return logs.filter(l => {
      // Type filter
      if (filterType === 'tenants' && !['tenant_added', 'tenant_edited', 'tenant_terminated'].includes(l.type)) return false;
      if (filterType === 'overdue' && l.type !== 'payment_paid') return false;
      if (filterType === 'partial' && l.type !== 'payment_partial') return false;
      if (filterType === 'workers' && !l.isWorkerAction) return false;
      // Date filters
      if (filterYear && !l.date?.startsWith(filterYear)) return false;
      if (filterMonth && !l.date?.slice(5, 7).startsWith(filterMonth)) return false;
      if (filterDay && !l.date?.slice(8, 10).startsWith(filterDay)) return false;
      return true;
    });
  }, [logs, filterType, filterYear, filterMonth, filterDay]);

  const MONTH_NAMES: Record<string, string> = {
    '01':tr('يناير'),'02':tr('فبراير'),'03':tr('مارس'),'04':tr('أبريل'),'05':tr('مايو'),'06':tr('يونيو'),
    '07':tr('يوليو'),'08':tr('أغسطس'),'09':tr('سبتمبر'),'10':tr('أكتوبر'),'11':tr('نوفمبر'),'12':tr('ديسمبر')
  };

  if (!can('canViewEvents')) {
    return (
      <Layout>
        <AccessDenied backTo={decodedBuildingName ? `/${buildingName}` : '/'} />
      </Layout>
    );
  }

  return (
    <Layout>
      {/* Custom Styled Header for Events */}
      <header className="topbar -mx-4 mb-5 animate-fade-in">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate(-1)}
              className="icon-btn bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-800"
              title={tr('رجوع')}
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5 rtl:rotate-180 transform">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
              </svg>
            </button>
            <div>
              <h1 className="font-display text-xl md:text-2xl font-bold text-slate-950 dark:text-white">{tr('سجل الأحداث')}</h1>
              {decodedBuildingName && (
                <p className="text-xs text-blue-700 dark:text-blue-300 font-bold inline-flex items-center gap-1"><Icon name="building" className="w-3.5 h-3.5" /> {decodedBuildingName}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {(filterYear || filterMonth || filterDay || filterType !== 'all') && (
              <button onClick={() => { setFilterYear(''); setFilterMonth(''); setFilterDay(''); setFilterType('all'); }}
                className="text-[10px] font-bold text-red-500 bg-red-50 dark:bg-red-900/30 px-3 py-1 rounded-full hover:bg-red-100 transition-colors border border-red-100 dark:border-red-900/50">
                {tr('إعادة ضبط')}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Filters */}
      <section className="surface p-3 mb-5 space-y-3 animate-fade-in" aria-label={tr('تصفية الأحداث')}>
        <div className="segmented w-full grid grid-cols-3 sm:grid-cols-5">
          {FILTER_TYPES.map(f => (
            <button key={f.key} onClick={() => setFilterType(f.key)} aria-pressed={filterType === f.key}
              className="transition-all duration-300 text-center">
              {tr(f.label)}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <select value={filterYear} onChange={e => { setFilterYear(e.target.value); setFilterMonth(''); setFilterDay(''); }}
            aria-label={tr('السنة')}
            className="field py-2.5 px-3 text-sm font-bold cursor-pointer">
            <option value="">{tr('السنة')}</option>
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <select value={filterMonth} onChange={e => { setFilterMonth(e.target.value); setFilterDay(''); }}
            disabled={!filterYear}
            aria-label={tr('الشهر')}
            className="field py-2.5 px-3 text-sm font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
            <option value="">{tr('الشهر')}</option>
            {months.map(m => <option key={m} value={m}>{tr(MONTH_NAMES[m] || m)}</option>)}
          </select>
          <select value={filterDay} onChange={e => setFilterDay(e.target.value)}
            disabled={!filterMonth}
            aria-label={tr('اليوم')}
            className="field py-2.5 px-3 text-sm font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
            <option value="">{tr('اليوم')}</option>
            {days.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>
      </section>

      {/* Count */}
      <div className="flex items-center justify-between mb-3 px-1">
        <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">{tr('الأحداث')}</h2>
        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full px-3 py-1">
          {filtered.length} {filtered.length !== logs.length ? `${tr('من')} ${logs.length}` : ''}
        </span>
      </div>

      {/* Events List: grouped by day */}
      {filtered.length === 0 ? (
        <EmptyState
          icon="clipboard"
          text={decodedBuildingName ? `${tr('لا توجد أحداث مسجلة لمبنى')} ${decodedBuildingName}` : tr('ستظهر هنا جميع أحداث النظام تلقائياً')}
        />
      ) : (
        <div className="space-y-6 pb-8">
          {groupByDay(filtered).map(([day, dayLogs]) => (
            <section key={day}>
              <div className="flex items-center gap-3 mb-2.5 px-1">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400 whitespace-nowrap">{day}</span>
                <span className="flex-1 h-px bg-slate-200 dark:bg-slate-800" />
              </div>
              <div className="surface divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden stagger">
                {dayLogs.map(log => {
                  const meta = TYPE_LABELS[log.type] || { label: log.type, color: 'bg-slate-100 text-slate-700', icon: 'dot' as IconName };
                  const time = new Date(log.timestamp).toLocaleTimeString(isEnglish() ? 'en-US' : 'ar-SA', { hour: '2-digit', minute: '2-digit' });
                  return (
                    <div key={log.id} className="p-4 flex items-start gap-3">
                      <span className={`flex-none flex h-10 w-10 items-center justify-center rounded-2xl ${meta.color}`}><Icon name={meta.icon} className="w-5 h-5" /></span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-slate-950 dark:text-white">{tr(meta.label)}</span>
                          <span className="flex-none text-xs font-medium text-slate-400 dark:text-slate-500">{time}</span>
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5">{trLogDescription(log.description)}</p>
                        {(log.isWorkerAction || (!decodedBuildingName && log.buildingName)) && (
                          <div className="flex items-center gap-2 flex-wrap mt-2">
                            {log.isWorkerAction && (
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full tile-lemon inline-flex items-center gap-1">
                                <Icon name="user" className="w-3.5 h-3.5" /> {log.performedByName ? `${tr('بواسطة')} ${log.performedByName}` : tr('عامل')}
                              </span>
                            )}
                            {!decodedBuildingName && log.buildingName && (
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 inline-flex items-center gap-1">
                                <Icon name="building" className="w-3.5 h-3.5" /> {log.buildingName}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </Layout>
  );
};

export default EventsPage;
