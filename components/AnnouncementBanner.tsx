import React, { useEffect, useState } from 'react';
import { Bell, MessageCircle, X } from './icons';
import {
  getAnnouncement, listMyUnreadMessages, markUserMessageRead, type Announcement, type UserMessage,
} from '../services/adminService';
import { tr } from '../utils/tr';

const CLOSED_KEY = 'rentals_announcement_closed';

/**
 * Top-of-page notices from the site owner: the announcement for everyone, and any private
 * message sent to this login (shown until it is closed, which marks it read).
 */
const AnnouncementBanner: React.FC<{ uid?: string }> = ({ uid }) => {
  const [item, setItem] = useState<Announcement | null>(null);
  const [notes, setNotes] = useState<UserMessage[]>([]);

  useEffect(() => {
    let alive = true;
    setItem(null);
    setNotes([]);
    if (!uid) return;
    getAnnouncement().then(a => {
      if (!alive || !a || !a.active || !a.text.trim()) return;
      if (localStorage.getItem(CLOSED_KEY) === String(a.updatedAt)) return;
      setItem(a);
    });
    listMyUnreadMessages().then(list => { if (alive) setNotes(list); });
    return () => { alive = false; };
  }, [uid]);

  const closeAnnouncement = () => {
    if (item) localStorage.setItem(CLOSED_KEY, String(item.updatedAt));
    setItem(null);
  };
  const closeNote = (id: string) => {
    setNotes(prev => prev.filter(n => n.id !== id));
    markUserMessageRead(id).catch(() => {});
  };

  if (!item && notes.length === 0) return null;

  return (
    <div className="sticky top-0 z-[60]">
      {item && (
        <div role="status" className="bg-amber-50 dark:bg-amber-950/80 border-b border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-100">
          <div className="container mx-auto max-w-4xl px-4 py-2.5 flex items-start gap-2.5 text-sm font-bold">
            <Bell className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="flex-1 leading-6 whitespace-pre-wrap">{item.text}</p>
            <button onClick={closeAnnouncement} className="icon-btn w-8 h-8 shrink-0 text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900" aria-label={tr('إغلاق')}>
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
      {notes.map(n => (
        <div key={n.id} role="status" className="bg-violet-50 dark:bg-violet-950/80 border-b border-violet-200 dark:border-violet-900 text-violet-950 dark:text-violet-100">
          <div className="container mx-auto max-w-4xl px-4 py-2.5 flex items-start gap-2.5 text-sm">
            <MessageCircle className="w-5 h-5 shrink-0 mt-0.5 text-violet-700 dark:text-violet-300" aria-hidden="true" />
            <div className="flex-1">
              <p className="text-xs font-bold text-violet-700 dark:text-violet-300">{tr('رسالة من إدارة الموقع')}</p>
              <p className="font-bold leading-6 whitespace-pre-wrap">{n.text}</p>
            </div>
            <button onClick={() => closeNote(n.id)} className="btn bg-violet-600 text-white px-3 py-1.5 text-xs shrink-0">{tr('تم')}</button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default AnnouncementBanner;
