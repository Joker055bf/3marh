// Site-owner (admin) features: contact messages, a per-account summary, and one announcement
// shown to every user. Who is an admin is decided only in the database: a document
// admins/{uid} that is added by hand in the Firebase console (the app can never write it).
import {
  addDoc, collection, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, updateDoc, where,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import type { User } from '../types';

export const MESSAGE_MAX = 2000;

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  message: string;
  username: string;
  uid: string;
  createdAt: Date | null;
  read: boolean;
}

export interface AccountSummary {
  ownerId: string;
  uid: string;
  joinedAt: Date | null;
  lastSeen: Date | null;
}

export interface WorkerSummary {
  uid: string;
  name: string;
  username: string;
}

/** A private note from the site admin to one user. */
export interface UserMessage {
  id: string;
  text: string;
  createdAt: Date | null;
}

export const USER_MESSAGE_MAX = 1000;

export interface Announcement {
  text: string;
  active: boolean;
  updatedAt: number; // ms, used to remember who closed which announcement
}

const toDate = (v: any): Date | null => (v && typeof v.toDate === 'function' ? v.toDate() : v ? new Date(v) : null);

/** True only when the database says this login is an admin. */
export const checkIsAdmin = async (uid?: string): Promise<boolean> => {
  if (!db || !uid) return false;
  try {
    return (await getDoc(doc(db, 'admins', uid))).exists();
  } catch {
    return false;
  }
};

/** Keeps a copy of a "contact us" message so it shows in the admin page. Never throws. */
export const saveContactMessage = async (user: User | null, msg: { name: string; email: string; message: string }): Promise<boolean> => {
  const uid = auth?.currentUser?.uid;
  if (!db || !uid || !user) return false;
  try {
    await addDoc(collection(db, 'contactMessages'), {
      uid,
      username: user.username || '',
      name: msg.name.trim().slice(0, 100),
      email: msg.email.trim().slice(0, 200),
      message: msg.message.trim().slice(0, MESSAGE_MAX),
      createdAt: serverTimestamp(),
      read: false,
    });
    return true;
  } catch (err) {
    console.warn('Saving contact message failed', err);
    return false;
  }
};

export const listContactMessages = async (): Promise<ContactMessage[]> => {
  const snap = await getDocs(query(collection(db, 'contactMessages'), orderBy('createdAt', 'desc'), limit(300)));
  return snap.docs.map(d => {
    const x = d.data();
    return { id: d.id, name: x.name || '', email: x.email || '', message: x.message || '', username: x.username || '', uid: x.uid || '', createdAt: toDate(x.createdAt), read: !!x.read };
  });
};

export const markMessageRead = (id: string) => updateDoc(doc(db, 'contactMessages', id), { read: true });

/**
 * An owner's device records only when the account joined and was last opened, so the admin page
 * can list accounts. No buildings, tenants or contact details. Runs once per app start.
 */
export const reportAccountSummary = async (user: User | null): Promise<void> => {
  const fbUser = auth?.currentUser;
  if (!db || !fbUser || !user || user.role !== 'owner') return;
  try {
    await setDoc(doc(db, 'accountStats', user.ownerId), {
      uid: fbUser.uid,
      joinedAt: fbUser.metadata?.creationTime ? new Date(fbUser.metadata.creationTime) : null,
      lastSeen: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Account summary not saved', err);
  }
};

export const listAccountSummaries = async (): Promise<AccountSummary[]> => {
  const snap = await getDocs(query(collection(db, 'accountStats'), orderBy('lastSeen', 'desc'), limit(1000)));
  return snap.docs.map(d => {
    const x = d.data();
    return { ownerId: d.id, uid: x.uid || '', joinedAt: toDate(x.joinedAt), lastSeen: toDate(x.lastSeen) };
  });
};

/** An owner's workers (names only), for sending one of them a message. */
export const listWorkersOf = async (ownerId: string): Promise<WorkerSummary[]> => {
  const snap = await getDocs(query(collection(db, 'accounts'), where('ownerId', '==', ownerId), where('role', '==', 'worker')));
  return snap.docs
    .map(d => {
      const x = d.data();
      return { uid: d.id, name: x.workerName || x.username || '', username: x.username || '' };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
};

export const sendUserMessage = (toUid: string, text: string) =>
  addDoc(collection(db, 'userMessages'), {
    toUid,
    text: text.trim().slice(0, USER_MESSAGE_MAX),
    createdAt: serverTimestamp(),
    read: false,
  });

/** Unread admin messages for the signed-in login. */
export const listMyUnreadMessages = async (): Promise<UserMessage[]> => {
  const uid = auth?.currentUser?.uid;
  if (!db || !uid) return [];
  try {
    const snap = await getDocs(query(collection(db, 'userMessages'), where('toUid', '==', uid), where('read', '==', false)));
    return snap.docs
      .map(d => ({ id: d.id, text: d.data().text || '', createdAt: toDate(d.data().createdAt) }))
      .sort((a, b) => (a.createdAt?.getTime() || 0) - (b.createdAt?.getTime() || 0));
  } catch {
    return [];
  }
};

export const markUserMessageRead = (id: string) => updateDoc(doc(db, 'userMessages', id), { read: true });

export const getAnnouncement = async (): Promise<Announcement | null> => {
  if (!db || !auth?.currentUser) return null;
  try {
    const snap = await getDoc(doc(db, 'config', 'announcement'));
    if (!snap.exists()) return null;
    const x = snap.data();
    return { text: x.text || '', active: !!x.active, updatedAt: toDate(x.updatedAt)?.getTime() || 0 };
  } catch {
    return null;
  }
};

export const saveAnnouncement = (text: string, active: boolean) =>
  setDoc(doc(db, 'config', 'announcement'), { text: text.trim().slice(0, 300), active, updatedAt: serverTimestamp() });
