// חיבור ל-Firebase: התחברות אנונימית, שמירת תוצאות וקריאת לוח המובילים.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
  getAuth,
  signInAnonymously,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {
  getFirestore,
  collection,
  addDoc,
  query,
  orderBy,
  limit,
  getDocs,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

// הגדרות הפרויקט ב-Firebase (Project settings ← Your apps ← Web app).
// ערכים אלה אינם סודיים – האבטחה נעשית ב-firestore.rules.
// measurementId הושמט בכוונה: המשחק לא משתמש ב-Analytics ולא אוסף מידע מעבר לכינוי.
const firebaseConfig = {
  apiKey: 'AIzaSyCpaYLsxbPLUon6XDWTxxBSlZ-h1L9aaNE',
  authDomain: 'nachshon-snake.firebaseapp.com',
  projectId: 'nachshon-snake',
  storageBucket: 'nachshon-snake.firebasestorage.app',
  messagingSenderId: '216016028927',
  appId: '1:216016028927:web:f0eac1d8d7a9d5751f38ca',
};

export const isConfigured = !firebaseConfig.apiKey.startsWith('PASTE');

let auth = null;
let db = null;
if (isConfigured) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
}

/** התחברות אנונימית (פעם אחת; Firebase זוכר את המשתמש בדפדפן). */
export async function signIn() {
  if (!isConfigured) return null;
  await auth.authStateReady();
  if (auth.currentUser) return auth.currentUser;
  const cred = await signInAnonymously(auth);
  return cred.user;
}

export function currentUid() {
  return auth?.currentUser?.uid ?? null;
}

/** שמירת תוצאה. נשמרים רק כינוי, ניקוד, מזהה אנונימי וזמן. */
export async function saveScore(nickname, score) {
  const user = await signIn();
  if (!user) return false;
  await addDoc(collection(db, 'scores'), {
    uid: user.uid,
    nickname,
    score,
    createdAt: serverTimestamp(),
  });
  return true;
}

/** עשר התוצאות הגבוהות ביותר. */
export async function getTopScores(n = 10) {
  if (!isConfigured) return null;
  const q = query(collection(db, 'scores'), orderBy('score', 'desc'), limit(n));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data());
}
