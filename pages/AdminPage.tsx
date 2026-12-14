import React, { useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import Layout from '../components/Layout';
import Header from '../components/Header';
import { EmptyState } from '../components/ui';
import { notify } from '../components/Toaster';
import { Bell, ChevronDown, MessageCircle, Send, User, Users } from '../components/icons';
import Modal from '../components/Modal';
import { useAuth } from '../contexts/AuthContext';
import {
  AccountSummary, Announcement, ContactMessage, USER_MESSAGE_MAX, WorkerSummary, checkIsAdmin, getAnnouncement,
  listAccountSummaries, listContactMessages, listWorkersOf, markMessageRead, saveAnnouncement, sendUserMessage,
} from '../services/adminService';
import { isEnglish, tr } from '../utils/tr';

type Tab = 'messages' | 'accounts' | 'announcement';

const fmtDate = (d: Date | null, withTime = false) => {
  if (!d) return '—';
  const pad = (n: number) => String(n).padStart(2, '0');
  const date = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  return withTime ? `${date} ${pad(d.getHours())}:${pad(d.getMinutes())}` : date;
};

const daysAgo = (d: Date | null) => {
  if (!d) return '—';
  const days = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (days <= 0) return tr('اليوم');
  if (days === 1) return tr('أمس');
  return isEnglish() ? `${days} days ago` : `قبل ${days} يوم`;
};

const AdminPage: React.FC = () => {
  const { user } = useAuth();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>('messages');
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [accounts, setAccounts] = useState<AccountSummary[]>([]);
  const [announcement, setAnnouncement] = useState<Announcement>({ text: '', active: false, updatedAt: 0 });
  const [openId, setOpenId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [workers, setWorkers] = useState<Record<string, WorkerSummary[] | 'loading'>>({});
  const [openOwner, setOpenOwner] = useState<string | null>(null);
  const [compose, setCompose] = useState<{ uid: string; label: string } | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    checkIsAdmin(user?.uid).then(setAllowed);
  }, [user?.uid]);

  useEffect(() => {
    if (!allowed) return;
    setLoading(true);
    Promise.allSettled([listContactMessages(), listAccountSummaries(), getAnnouncement()]).then(([m, a, ann]) => {
      if (m.status === 'fulfilled') setMessages(m.value);
      // The admin's own account is not listed.
      if (a.status === 'fulfilled') setAccounts(a.value.filter(x => x.ownerId !== user?.ownerId));
      if (ann.status === 'fulfilled' && ann.value) setAnnouncement(ann.value);
      if (m.status === 'rejected' || a.status === 'rejected') notify(tr('تعذر تحميل بعض البيانات، تأكد من رفع قواعد الحماية'));
      setLoading(false);
    });
  }, [allowed]);

  const stats = useMemo(() => {
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const weekAgo = Date.now() - 7 * 86400000;
    return {
      accounts: accounts.length,
      newThisMonth: accounts.filter(a => a.joinedAt && a.joinedAt >= monthStart).length,
      activeWeek: accounts.filter(a => a.lastSeen && a.lastSeen.getTime() >= weekAgo).length,
      unread: messages.filter(m => !m.read).length,
    };
  }, [accounts, messages]);

  if (allowed === null) {
    return <Layout><div className="py-24 text-center text-slate-500">{tr('جاري التحميل...')}</div></Layout>;
  }
  if (!allowed) return <Navigate to="/" replace />;

  const openMessage = (m: ContactMessage) => {
    setOpenId(openId === m.id ? null : m.id);
    if (!m.read) {
      setMessages(prev => prev.map(x => (x.id === m.id ? { ...x, read: true } : x)));
      markMessageRead(m.id).catch(() => {});
    }
  };

  const toggleWorkers = (ownerId: string) => {
    const next = openOwner === ownerId ? null : ownerId;
    setOpenOwner(next);
    if (next && !workers[next]) {
      setWorkers(w => ({ ...w, [next]: 'loading' }));
      listWorkersOf(next)
        .then(list => setWorkers(w => ({ ...w, [next]: list })))
        .catch(() => { setWorkers(w => ({ ...w, [next]: [] })); notify(tr('تعذر تحميل العمال')); });
    }
  };

  const openCompose = (uid: string, label: string) => {
    if (!uid) { notify(tr('لا يمكن مراسلة هذا الحساب بعد، يظهر بعد دخوله القادم')); return; }
    setDraft('');
    setCompose({ uid, label });
  };

  const sendNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!compose || !draft.trim()) { notify(tr('اكتب الرسالة أولاً')); return; }
    setSending(true);
    try {
      await sendUserMessage(compose.uid, draft);
      notify(`${tr('تم إرسال الرسالة إلى')} ${compose.label}`, 'success');
      setCompose(null);
    } catch {
      notify(tr('تعذر إرسال الرسالة'));
    } finally {
      setSending(false);
    }
  };

  const publish = async (active: boolean) => {
    if (active && !announcement.text.trim()) {
      notify(tr('اكتب نص الإعلان أولاً'));
      return;
    }
    setSaving(true);
    try {
      await saveAnnouncement(announcement.text, active);
      setAnnouncement(a => ({ ...a, active }));
      notify(active ? tr('تم نشر الإعلان لكل المستخدمين') : tr('تم إيقاف الإعلان'), 'success');
    } catch {
      notify(tr('تعذر حفظ الإعلان'));
    } finally {
      setSaving(false);
    }
  };

  const kpis = [
    { label: tr('الحسابات'), value: stats.accounts, tone: 'text-slate-950 dark:text-white' },
    { label: tr('جدد هذا الشهر'), value: stats.newThisMonth, tone: 'text-emerald-600' },
    { label: tr('نشطين هذا الأسبوع'), value: stats.activeWeek, tone: 'text-sky-600' },
    { label: tr('رسائل جديدة'), value: stats.unread, tone: 'text-violet-600' },
  ];
  const tabs: { key: Tab; label: string; badge?: number }[] = [
    { key: 'messages', label: tr('الرسائل'), badge: stats.unread },
    { key: 'accounts', label: tr('المستخدمين') },
    { key: 'announcement', label: tr('الإعلان') },
  ];

  return (
    <Layout>
      <Header title={tr('لوحة التحكم')} showBackButton backTo="/" />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
        {kpis.map(k => (
          <div key={k.label} className="glass-card rounded-3xl p-4">
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400">{k.label}</p>
            <p className={`mt-1 font-display font-inter text-3xl font-bold ${k.tone}`}>{loading ? '…' : k.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 flex gap-1 rounded-2xl bg-slate-100 dark:bg-slate-800/70 p-1" role="tablist">
        {tabs.map(x => (
          <button
            key={x.key}
            role="tab"
            aria-selected={tab === x.key}
            onClick={() => setTab(x.key)}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-sm font-bold transition-colors ${tab === x.key ? 'bg-white text-slate-950 shadow-soft dark:bg-slate-950 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}
          >
            {x.label}
            {!!x.badge && <span className="min-w-5 rounded-full bg-violet-600 px-1.5 text-[11px] text-white font-inter">{x.badge}</span>}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {loading ? (
          <div className="py-16 text-center text-slate-500">{tr('جاري التحميل...')}</div>
        ) : tab === 'messages' ? (
          messages.length === 0 ? (
            <EmptyState icon="chat" text={tr('لا توجد رسائل بعد')} />
          ) : (
            <ul className="space-y-2.5">
              {messages.map(m => (
                <li key={m.id} className={`glass-card rounded-3xl overflow-hidden ${!m.read ? 'ring-2 ring-violet-200 dark:ring-violet-900' : ''}`}>
                  <button onClick={() => openMessage(m)} className="w-full p-4 text-start flex items-start gap-3" aria-expanded={openId === m.id}>
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${m.read ? 'bg-slate-100 text-slate-500 dark:bg-slate-800' : 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300'}`}>
                      <MessageCircle className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-950 dark:text-white truncate">{m.name || m.username}</span>
                        <span className="shrink-0 text-xs text-slate-400 font-inter">{fmtDate(m.createdAt, true)}</span>
                      </span>
                      <span className={`block text-sm text-slate-600 dark:text-slate-300 ${openId === m.id ? 'whitespace-pre-wrap' : 'truncate'}`}>{m.message}</span>
                      {!m.read && <span className="mt-1 inline-block rounded-full bg-violet-600 px-2 py-0.5 text-[10px] font-bold text-white">{tr('جديدة')}</span>}
                    </span>
                  </button>
                  {openId === m.id && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 px-4 py-3 text-xs text-slate-500">
                      <span dir="ltr" className="font-inter">{[m.username && `@${m.username}`, m.email].filter(Boolean).join(' · ')}</span>
                      <button onClick={() => openCompose(m.uid, m.username ? `@${m.username}` : m.name)} className="btn-primary px-4 py-2 text-xs">
                        <Send className="w-4 h-4 rtl:-scale-x-100" aria-hidden="true" /> {tr('رد')}
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )
        ) : tab === 'accounts' ? (
          accounts.length === 0 ? (
            <EmptyState icon="users" text={tr('لا توجد حسابات بعد. يظهر الحساب هنا بعد أول دخول له.')} />
          ) : (
            <ul className="space-y-2.5">
              {accounts.map(a => {
                const list = workers[a.ownerId];
                const open = openOwner === a.ownerId;
                return (
                  <li key={a.ownerId} className="glass-card rounded-3xl overflow-hidden">
                    <div className="p-4 flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        <User className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-slate-950 dark:text-white truncate" dir="ltr">@{a.ownerId}</p>
                        <p className="text-xs text-slate-400">{tr('آخر دخول')}: {daysAgo(a.lastSeen)}</p>
                      </div>
                      <button onClick={() => openCompose(a.uid, '@' + a.ownerId)} className="btn-primary px-3 py-2 text-xs shrink-0">
                        <Send className="w-4 h-4 rtl:-scale-x-100" aria-hidden="true" />{tr('رسالة')}
                      </button>
                    </div>
                    <button onClick={() => toggleWorkers(a.ownerId)} aria-expanded={open} className="w-full flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 px-4 py-2.5 text-xs font-bold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <span className="inline-flex items-center gap-1.5"><Users className="w-4 h-4" aria-hidden="true" />{tr('العمال')}{Array.isArray(list) ? ` (${list.length})` : ''}</span>
                      <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
                    </button>
                    {open && (
                      <div className="px-4 pb-3">
                        {list === 'loading' || !list ? (
                          <p className="py-2 text-xs text-slate-400">{tr('جاري التحميل...')}</p>
                        ) : list.length === 0 ? (
                          <p className="py-2 text-xs text-slate-400">{tr('لا يوجد عمال لهذا الحساب')}</p>
                        ) : (
                          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                            {list.map(w => (
                              <li key={w.uid} className="flex items-center gap-2 py-2">
                                <span className="min-w-0 flex-1">
                                  <span className="block text-sm font-bold text-slate-800 dark:text-slate-100 truncate">{w.name}</span>
                                  {w.username && <span className="block text-[11px] text-slate-400 truncate" dir="ltr">@{w.username}</span>}
                                </span>
                                <button onClick={() => openCompose(w.uid, w.name)} className="btn bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-3 py-1.5 text-xs">
                                  <Send className="w-3.5 h-3.5 rtl:-scale-x-100" aria-hidden="true" />{tr('رسالة')}
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )
        ) : (
          <section className="glass-card rounded-3xl p-5">
            <div className="flex items-center gap-3 mb-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                <Bell className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-bold text-slate-950 dark:text-white">{tr('إعلان لكل المستخدمين')}</p>
                <p className="text-xs text-slate-500">{tr('يظهر شريط أعلى الموقع عند الجميع حتى توقفه.')}</p>
              </div>
            </div>
            <label htmlFor="announcementText" className="field-label">{tr('نص الإعلان')}</label>
            <textarea
              id="announcementText"
              rows={3}
              maxLength={300}
              value={announcement.text}
              onChange={e => setAnnouncement(a => ({ ...a, text: e.target.value }))}
              placeholder={tr('مثال: فيه صيانة الليلة من 12 إلى 1')}
              className="field resize-none"
            />
            <p className="mt-1 text-end text-[11px] text-slate-400 font-inter">{announcement.text.length}/300</p>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${announcement.active ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' : 'bg-slate-100 text-slate-500 dark:bg-slate-800'}`}>
                {announcement.active ? tr('ظاهر الآن') : tr('متوقف')}
              </span>
              <div className="flex gap-2">
                {announcement.active && (
                  <button onClick={() => publish(false)} disabled={saving} className="btn bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-4 py-2.5 text-sm">{tr('إيقاف')}</button>
                )}
                <button onClick={() => publish(true)} disabled={saving} className="btn-primary px-4 py-2.5 text-sm">
                  <Send className="w-4 h-4 rtl:-scale-x-100" aria-hidden="true" />{announcement.active ? tr('تحديث الإعلان') : tr('نشر')}
                </button>
              </div>
            </div>
          </section>
        )}
      </div>

      <Modal isOpen={!!compose} onClose={() => setCompose(null)} title={`${tr('رسالة إلى')} ${compose?.label || ''}`}>
        <form onSubmit={sendNote} className="space-y-3">
          <p className="text-xs text-slate-500">{tr('تظهر له وحده عند فتح الموقع حتى يقرأها.')}</p>
          <label htmlFor="noteText" className="field-label">{tr('الرسالة')}</label>
          <textarea id="noteText" required rows={4} maxLength={USER_MESSAGE_MAX} value={draft} onChange={e => setDraft(e.target.value)} className="field resize-none" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCompose(null)} className="btn bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-4 py-2.5 text-sm">{tr('إلغاء')}</button>
            <button type="submit" disabled={sending} className="btn-primary px-4 py-2.5 text-sm disabled:opacity-60">
              <Send className="w-4 h-4 rtl:-scale-x-100" aria-hidden="true" />{sending ? tr('جاري الإرسال...') : tr('إرسال')}
            </button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
};

export default AdminPage;
