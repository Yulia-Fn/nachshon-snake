# 🐍 נחשון – משחק סנייק עם לוח מובילים

משחק הנחש הקלאסי בדפדפן: אוספים תפוחים, הנחש מתארך ומאיץ, ומתחרים על מקום בלוח מובילים משותף.
נבנה כמטלת כיתה בעזרת Claude Code, עם GitHub לניהול גרסאות ו-Firebase (Authentication, Cloud Firestore, Hosting).

🔗 **קישור למשחק:** https://nachshon-snake.web.app

## מה יש במשחק
- מסך פתיחה עם הוראות
- כניסה עם כינוי בלבד (התחברות אנונימית ב-Firebase – בלי מייל, בלי סיסמה, בלי מידע אישי)
- משחק עם ניקוד, שיא אישי והאצה הדרגתית
- שמירת תוצאות ב-Cloud Firestore ולוח 10 המובילים
- מתאים למחשב (מקלדת) ולנייד (החלקה וכפתורים)

## חוקים
- כל תפוח = 10 נקודות, והנחש מתארך.
- כל 5 תפוחים המהירות עולה.
- פגיעה בקיר או בגוף הנחש = סוף המשחק.

## מבנה הפרויקט
| קובץ | תפקיד |
|---|---|
| `public/index.html` | ארבעת המסכים |
| `public/style.css` | עיצוב ורספונסיביות |
| `public/game.js` | לוגיקת המשחק (canvas) |
| `public/firebase.js` | הגדרות Firebase, התחברות אנונימית, שמירה וקריאה של תוצאות |
| `public/app.js` | ניווט בין המסכים ושליטה |
| `firestore.rules` | כללי אבטחה |
| `firebase.json`, `.firebaserc` | הגדרות Hosting ו-Firestore |
| `PRD.md` | מסמך התכנון |
| `CLAUDE.md` | הנחיות קבועות ל-Claude Code |

## הקמה ופרסום
1. ב-[Firebase Console](https://console.firebase.google.com) יוצרים פרויקט.
2. **Authentication ← Sign-in method** ← מפעילים **Anonymous**.
3. **Firestore Database** ← Create database (production mode, אזור קרוב, למשל `eur3`).
4. **Project settings ← Your apps** ← מוסיפים Web app ומעתיקים את ה-`firebaseConfig` אל `public/firebase.js`.
5. מחליפים את `PASTE_YOUR_PROJECT_ID` ב-`.firebaserc` במזהה הפרויקט.
6. פרסום (Firebase CLI):
   ```bash
   npm install -g firebase-tools
   firebase login          # או: firebase login:ci / --token בסביבת ענן
   firebase deploy --only hosting,firestore
   ```
   המשחק יעלה בכתובת `https://<project-id>.web.app`.

> ערכי `firebaseConfig` אינם סודיים – הם מזהים את הפרויקט. ההגנה על הנתונים נעשית בכללי האבטחה.

## אבטחה ופרטיות
- כל אחד יכול **לקרוא** את לוח המובילים.
- **כתיבה** רק למשתמש מחובר, רק עם ה-uid שלו, ורק השדות `uid`, `nickname` (2–15 תווים), `score` (מספר שלם, כפולה של 10, עד 4000) ו-`createdAt` (זמן השרת).
- אין אפשרות לערוך או למחוק תוצאות. כל שאר האוספים חסומים.
- לא נאסף מידע אישי מעבר לכינוי. הכינוי מוצג עם `textContent` כדי למנוע הזרקת קוד.

## הרצה מקומית
אפשר להריץ כל שרת סטטי מתוך התיקייה `public`, למשל:
```bash
npx serve public
# או
firebase serve --only hosting
```
בלי `firebaseConfig` המשחק עובד, אבל לוח המובילים מציג הודעה במקום תוצאות.
