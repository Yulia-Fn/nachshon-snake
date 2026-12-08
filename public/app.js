// ניווט בין המסכים וחיבור המשחק ל-Firebase.
import { SnakeGame } from './game.js';
import { isConfigured, signIn, saveScore, getTopScores, currentUid } from './firebase.js';

const $ = (id) => document.getElementById(id);
const NICK_KEY = 'nachshon.nickname';
const BEST_KEY = 'nachshon.best';
const NICK_RE = /^[\p{L}\p{N} _.\-]{2,15}$/u;

const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, val) { try { localStorage.setItem(key, val); } catch { /* מצב פרטי */ } },
};

let nickname = store.get(NICK_KEY) || '';
let best = Number(store.get(BEST_KEY)) || 0;
let current = 'welcome';

function show(name) {
  current = name;
  document.querySelectorAll('.screen').forEach((s) => {
    s.hidden = s.id !== `screen-${name}`;
  });
  window.scrollTo(0, 0);
}

// ---------- משחק ----------
const game = new SnakeGame($('board'), {
  onScore: (score) => { $('hud-score').textContent = score; },
  onGameOver: (score) => finishGame(score),
});

function startGame() {
  $('hud-nick').textContent = nickname;
  $('hud-best').textContent = best;
  $('btn-pause').textContent = '⏸';
  show('game');
  game.start();
}

// ---------- מסך פתיחה ----------
$('btn-start').addEventListener('click', () => {
  $('nick-input').value = nickname;
  $('nick-error').textContent = '';
  show('nickname');
  $('nick-input').focus();
});

$('btn-board').addEventListener('click', () => {
  $('result-box').hidden = true;
  $('btn-again').hidden = true;
  show('results');
  loadLeaderboard();
});

document.querySelectorAll('[data-go]').forEach((b) =>
  b.addEventListener('click', () => {
    game.stop();
    show(b.dataset.go);
  }),
);

// ---------- כינוי ----------
$('nick-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const value = $('nick-input').value.trim().replace(/\s+/g, ' ');
  if (!NICK_RE.test(value)) {
    $('nick-error').textContent = 'הכינוי צריך להיות באורך 2–15 תווים: אותיות, ספרות, רווח, _ . או -';
    return;
  }
  nickname = value;
  store.set(NICK_KEY, nickname);
  // התחברות אנונימית ברקע – לא מעכבת את תחילת המשחק
  signIn().catch((err) => console.warn('Anonymous sign-in failed', err));
  startGame();
});

// ---------- שליטה ----------
const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};

document.addEventListener('keydown', (e) => {
  if (current !== 'game') return;
  if (KEYMAP[e.code]) {
    e.preventDefault();
    game.setDirection(KEYMAP[e.code]);
  } else if (e.code === 'Space' || e.code === 'KeyP') {
    e.preventDefault();
    togglePause();
  }
});

document.querySelectorAll('.dpad button').forEach((b) =>
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    game.setDirection(b.dataset.dir);
  }),
);

function togglePause() {
  const paused = game.togglePause();
  $('btn-pause').textContent = paused ? '▶' : '⏸';
}
$('btn-pause').addEventListener('click', togglePause);

// החלקה על הלוח
let touchStart = null;
const board = $('board');
board.addEventListener('touchstart', (e) => {
  const t = e.changedTouches[0];
  touchStart = { x: t.clientX, y: t.clientY };
}, { passive: true });
board.addEventListener('touchmove', (e) => {
  if (!touchStart) return;
  const t = e.changedTouches[0];
  const dx = t.clientX - touchStart.x;
  const dy = t.clientY - touchStart.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
  if (Math.abs(dx) > Math.abs(dy)) game.setDirection(dx > 0 ? 'right' : 'left');
  else game.setDirection(dy > 0 ? 'down' : 'up');
  touchStart = { x: t.clientX, y: t.clientY }; // מאפשר כמה פניות בהחלקה אחת
}, { passive: true });
board.addEventListener('touchend', () => { touchStart = null; });

// השהיה אוטומטית כשעוברים ללשונית אחרת
document.addEventListener('visibilitychange', () => {
  if (document.hidden && current === 'game' && game.running && !game.paused) togglePause();
});

// ---------- סוף משחק ולוח מובילים ----------
async function finishGame(score) {
  const isBest = score > best;
  if (isBest) {
    best = score;
    store.set(BEST_KEY, String(best));
  }
  $('final-score').textContent = score;
  $('new-best').hidden = !isBest || score === 0;
  $('result-box').hidden = false;
  $('btn-again').hidden = false;
  // השהיה קצרה כדי שהשחקן יראה איפה נפסל
  setTimeout(() => show('results'), 600);

  const status = $('save-status');
  if (!isConfigured) {
    status.textContent = 'Firebase עדיין לא הוגדר – התוצאה לא נשמרה בלוח המשותף.';
  } else if (score === 0) {
    status.textContent = 'תוצאות של 0 נקודות לא נשמרות. נסו שוב!';
  } else {
    status.textContent = 'שומר את התוצאה…';
    try {
      await saveScore(nickname, score);
      status.textContent = '✔ התוצאה נשמרה בלוח המובילים.';
    } catch (err) {
      console.error(err);
      status.textContent = 'לא הצלחנו לשמור את התוצאה (בדקו חיבור לאינטרנט).';
    }
  }
  loadLeaderboard();
}

async function loadLeaderboard() {
  const list = $('leaderboard');
  const status = $('board-status');
  list.replaceChildren();
  if (!isConfigured) {
    status.textContent = 'לוח המובילים יופיע אחרי חיבור הפרויקט ל-Firebase (ראו README).';
    return;
  }
  status.textContent = 'טוען…';
  try {
    const rows = await getTopScores(10);
    const me = currentUid();
    rows.forEach((r) => {
      const li = document.createElement('li');
      if (me && r.uid === me) li.classList.add('me');
      const name = document.createElement('span');
      name.className = 'name';
      name.textContent = r.nickname; // textContent – מונע הזרקת HTML
      const pts = document.createElement('span');
      pts.className = 'pts';
      pts.textContent = r.score;
      li.append(name, pts);
      list.append(li);
    });
    status.textContent = rows.length ? '' : 'עדיין אין תוצאות. היו הראשונים!';
  } catch (err) {
    console.error(err);
    status.textContent = 'לא הצלחנו לטעון את לוח המובילים.';
  }
}

$('btn-again').addEventListener('click', startGame);
