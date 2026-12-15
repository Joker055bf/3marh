import { initializeApp } from "firebase/app";
import { initializeFirestore, doc, setDoc, getDoc, getDocs, collection, connectFirestoreEmulator } from "firebase/firestore";
import { getAuth, connectAuthEmulator } from "firebase/auth";


export const firebaseConfig = {
  apiKey: "AIzaSyA_9K9tL0-DkDcrnZOYIr8ICNxjQbuEsb8",
  authDomain: "marh-6ccfc.firebaseapp.com",
  projectId: "marh-6ccfc",
  storageBucket: "marh-6ccfc.firebasestorage.app",
  messagingSenderId: "596738743777",
  appId: "1:596738743777:web:b3970ac03be74ed64fc6a0",
  measurementId: "G-Z84HL1GCLS"
};

export let app: any = null;
export let db: any = null;
export let auth: any = null;


// Dev-only: `npm run dev:offline` runs with Firebase disabled so the UI can be
// tested with local demo data without reading or writing the real database.
const isOfflineMode = (import.meta as any).env?.VITE_OFFLINE === '1';
// Dev-only: `npm run dev:emulator` talks to the local Firebase emulators instead of the real project.
export const isEmulatorMode = (import.meta as any).env?.VITE_USE_EMULATOR === '1';

try {
  if (isOfflineMode) throw new Error('Offline mode: Firebase disabled');
  app = initializeApp(firebaseConfig);
  db = initializeFirestore(app, { ignoreUndefinedProperties: true });
  auth = getAuth(app);
  if (isEmulatorMode) {
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  }

} catch (error) {
  console.error("Firebase initialization failed:", error);
}

/**
 * Cloud layout, one document per kind of data under the owner:
 *   users/{ownerId}/data/buildings   { items: [...] }   (also tenants, payments, expenses,
 *   users/{ownerId}/data/activity    { items: [...] }    deposits, notes)
 *   users/{ownerId}/data/profile     { landlord_name, secret_word, ... }
 * Each document has its own 1 MB limit. Locally the app still uses the
 * "rentals_<ownerId>_<key>" localStorage keys; these helpers translate between the two.
 * Accounts that haven't been moved yet still have everything as fields of users/{ownerId};
 * reading merges that old document under the new ones, so a half-moved account loads whole.
 */
const LIST_DOCS: Record<string, string> = {
  buildings: 'buildings',
  tenants: 'tenants',
  payments: 'payments',
  expenses: 'expenses',
  deposits: 'deposits',
  notes: 'notes',
  activity_log: 'activity',
};
const PROFILE_DOC = 'profile';
// Never stored in the cloud.
const LOCAL_ONLY_KEYS = new Set(['delete_password']);

const baseKeyOf = (ownerId: string, fullKey: string) => {
  const prefix = `rentals_${ownerId}_`;
  return fullKey.startsWith(prefix) ? fullKey.slice(prefix.length) : fullKey;
};

/**
 * Syncs one local key to its cloud document.
 */
  export const syncToFirebase = async (ownerId: string, key: string, data: any) => {
    if (!ownerId || !db) return;
    const base = baseKeyOf(ownerId, key);
    if (LOCAL_ONLY_KEYS.has(base)) return;
    try {
      const listDoc = LIST_DOCS[base];
      const write = listDoc
        ? setDoc(doc(db, "users", ownerId, "data", listDoc), { items: Array.isArray(data) ? data : [] })
        : setDoc(doc(db, "users", ownerId, "data", PROFILE_DOC), { [base]: data ?? '' }, { merge: true });
      await new Promise<void>((resolve, reject) => {
        const timeoutId = setTimeout(() => reject(new Error('Firebase Sync Timeout')), 10000);
        write
          .then(() => {
            clearTimeout(timeoutId);
            resolve();
          })
          .catch((err) => {
            clearTimeout(timeoutId);
            reject(err);
          });
      });
    } catch (error) {
      console.warn("Firebase Sync suppressed (offline or error):", error);
    }
  };

  /** The owner's data as { "rentals_<ownerId>_<key>": value }, from whichever layout the account has. */
  export const fetchFromFirebase = async (ownerId: string): Promise<any> => {
    if (!ownerId || !db) return null;
    try {
      const [snap, oldSnap] = await Promise.all([
        getDocs(collection(db, "users", ownerId, "data")),
        getDoc(doc(db, "users", ownerId)),
      ]);
      if (snap.empty && !oldSnap.exists()) return null;
      // Old single-document layout first; anything already in the new layout wins over it.
      const out: Record<string, any> = oldSnap.exists() ? { ...oldSnap.data() } : {};
      const listKeyOf = Object.fromEntries(Object.entries(LIST_DOCS).map(([k, d]) => [d, k]));
      snap.forEach(d => {
        const data = d.data();
        if (d.id === PROFILE_DOC) {
          Object.entries(data).forEach(([k, v]) => { if (!LOCAL_ONLY_KEYS.has(k)) out[`rentals_${ownerId}_${k}`] = v; });
        } else if (listKeyOf[d.id]) {
          out[`rentals_${ownerId}_${listKeyOf[d.id]}`] = Array.isArray(data.items) ? data.items : [];
        }
      });
      return out;
    } catch (error) {
      console.warn("Firebase Fetch suppressed (offline or error):", error);
    }
    return null;
  };

/**
 * ID photos are stored one per document (users/{ownerId}/idPhotos/{photoId}) instead of
 * inside the tenants list, because a single Firestore document is capped at 1 MB.
 */
export const savePhotoToFirebase = async (ownerId: string, photoId: string, dataUrl: string): Promise<boolean> => {
  if (!ownerId || !db) return false;
  try {
    const ref = doc(db, "users", ownerId, "idPhotos", photoId);
    await Promise.race([
      setDoc(ref, { dataUrl, createdAt: Date.now() }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Photo upload timeout')), 15000)),
    ]);
    return true;
  } catch (error) {
    console.warn("Photo upload failed:", error);
    return false;
  }
};

export const fetchPhotoFromFirebase = async (ownerId: string, photoId: string): Promise<string | null> => {
  if (!ownerId || !db) return null;
  try {
    const snap = await getDoc(doc(db, "users", ownerId, "idPhotos", photoId));
    return snap.exists() ? (snap.data().dataUrl as string) || null : null;
  } catch (error) {
    console.warn("Photo fetch failed:", error);
    return null;
  }
};
