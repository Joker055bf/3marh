#!/usr/bin/env node
// New "Contact us" messages → push notification to the site admin's devices.
// Run by GitHub Actions every ~10 minutes (.github/workflows/contact-notifications.yml), or by hand:
//   node notify/send-contact.mjs --key path/to/service-account.json --dry-run
//
// Admins are the documents in admins/{uid}. Their devices are the push tokens they registered from
// the settings page (users/{ownerId}/pushTokens where uid == admin uid). config/contactNotify keeps
// the time of the newest message already announced, so each message is announced once. On the very
// first run nothing is sent; it only records "now".

import { readFileSync } from 'node:fs';
import admin from 'firebase-admin';

const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const keyIndex = args.indexOf('--key');
const SITE_URL = (process.env.SITE_URL || 'https://3marh.vercel.app/').replace(/\/?$/, '/');

const EMULATOR = !!process.env.FIRESTORE_EMULATOR_HOST; // local testing only
const serviceAccount = EMULATOR ? null : keyIndex >= 0
  ? JSON.parse(readFileSync(args[keyIndex + 1], 'utf8'))
  : process.env.FIREBASE_SERVICE_ACCOUNT ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT) : null;
if (!serviceAccount && !EMULATOR) {
  console.error('No credentials: pass --key <service-account.json> or set FIREBASE_SERVICE_ACCOUNT.');
  process.exit(1);
}
admin.initializeApp(EMULATOR ? { projectId: process.env.GCLOUD_PROJECT || 'demo' } : { credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();
const messaging = admin.messaging();

const short = (text, max) => {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
};

const adminDevices = async () => {
  const admins = await db.collection('admins').get();
  const tokens = [];
  for (const a of admins.docs) {
    const account = await db.collection('accounts').doc(a.id).get();
    const ownerId = account.exists ? account.data().ownerId : null;
    if (!ownerId) continue;
    const snap = await db.collection('users').doc(ownerId).collection('pushTokens').where('uid', '==', a.id).get();
    tokens.push(...snap.docs);
  }
  return tokens;
};

const main = async () => {
  const stateRef = db.collection('config').doc('contactNotify');
  const state = await stateRef.get();
  if (!state.exists) {
    console.log('First run: starting from now, nothing sent.');
    if (!DRY_RUN) await stateRef.set({ lastCreatedAt: admin.firestore.Timestamp.now() });
    return;
  }
  const since = state.data().lastCreatedAt;
  const snap = await db.collection('contactMessages').where('createdAt', '>', since).orderBy('createdAt', 'asc').limit(50).get();
  if (snap.empty) { console.log('No new messages.'); return; }

  const messages = snap.docs.map(d => d.data());
  const newest = messages[messages.length - 1].createdAt;
  const one = messages.length === 1 ? messages[0] : null;
  const from = (m) => m.username ? `@${m.username}` : (m.name || 'مستخدم');
  const title = one ? `رسالة جديدة من ${short(from(one), 40)}` : `${messages.length} رسائل جديدة`;
  const body = one ? short(one.message, 140) : short(messages.map(from).join('، '), 140);
  console.log(`${messages.length} new message(s).`);

  const devices = await adminDevices();
  console.log(`${devices.length} admin device(s).`);
  for (const t of devices) {
    if (DRY_RUN) { console.log(`  would send: ${title} — ${body}`); continue; }
    try {
      await messaging.send({
        token: t.id,
        data: { title, body, url: `${SITE_URL}admin`, tag: 'contact-messages' },
        webpush: { headers: { Urgency: 'high', TTL: String(24 * 3600) } },
      });
    } catch (err) {
      const code = err?.code || err?.errorInfo?.code || '';
      if (code.includes('registration-token-not-registered') || code.includes('invalid-registration-token')) {
        await t.ref.delete();
        continue;
      }
      console.error(`  send failed: ${code || err.message}`);
    }
  }
  if (!DRY_RUN) await stateRef.set({ lastCreatedAt: newest });
};

main().then(() => process.exit(0)).catch(err => { console.error(err); process.exit(1); });
