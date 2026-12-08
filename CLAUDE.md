# CLAUDE.md – הנחיות קבועות לסוכן

## הפרויקט
"נחשון" – משחק סנייק בדפדפן עם לוח מובילים משותף. מטלת כיתה. התכנון המלא ב-`PRD.md`.

## טכנולוגיה
- HTML/CSS/JavaScript רגילים (ES modules), **בלי build ובלי npm dependencies** בקוד המשחק.
- Firebase SDK מודולרי גרסה 10.12.2, נטען מ-`https://www.gstatic.com/firebasejs/...`.
- Firebase Authentication (אנונימי בלבד), Cloud Firestore (אוסף `scores`), Firebase Hosting (התיקייה `public/`).

## מבנה
- `public/game.js` – לוגיקת המשחק בלבד (מחלקת `SnakeGame`). לא לגעת ב-DOM מלבד ה-canvas, ולא לייבא Firebase.
- `public/firebase.js` – כל הגישה ל-Firebase עוברת דרכו.
- `public/app.js` – מסכים, שליטה, חיבור בין המשחק ל-Firebase.
- `firestore.rules` – כללי האבטחה. כל שינוי במבנה המסמך ב-`scores` מחייב עדכון מקביל של הכללים.

## כללים
- הממשק בעברית ו-RTL. טקסטים למשתמש – בעברית, בפנייה ברבים ("נסו שוב").
- **פרטיות:** לא לאסוף שום מידע אישי מעבר לכינוי. בלי מייל, שם מלא, מיקום או אנליטיקס.
- להציג תוכן שמגיע מהמשתמשים (כינויים) רק עם `textContent`, לעולם לא `innerHTML`.
- המשחק חייב לעבוד במחשב (מקלדת) ובנייד (מגע) – לבדוק ברוחב 375px.
- המשחק צריך לעבוד גם כש-Firebase לא מוגדר (הודעה ידידותית במקום לוח המובילים).
- לא לשמור מפתחות או סודות במאגר (`firebaseConfig` אינו סוד).
- לבצע commit קטן וברור אחרי כל שלב שעובד.

## פרסום
```bash
firebase deploy --only hosting,firestore
```
