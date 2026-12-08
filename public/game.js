// לוגיקת משחק הסנייק – ללא תלות ב-Firebase או ב-DOM מעבר ל-canvas.

export const GRID = 20;
const DIRS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};
const START_SPEED = 150; // מילישניות לצעד
const MIN_SPEED = 60;
const SPEED_STEP = 12;
const APPLES_PER_LEVEL = 5;
const POINTS_PER_APPLE = 10;

export class SnakeGame {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{onScore?: (score:number)=>void, onGameOver?: (score:number)=>void}} callbacks
   */
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cb = callbacks;
    this.running = false;
    this.paused = false;
    this._frame = this._frame.bind(this);
    window.addEventListener('resize', () => {
      if (!this.snake) return;
      this.resize();
      this.draw();
    });
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    const size = this.canvas.clientWidth || 300;
    this.canvas.width = Math.round(size * dpr);
    this.canvas.height = Math.round(size * dpr);
    this.cell = this.canvas.width / GRID;
  }

  reset() {
    const mid = Math.floor(GRID / 2);
    this.snake = [
      { x: mid, y: mid },
      { x: mid - 1, y: mid },
      { x: mid - 2, y: mid },
    ];
    this.dir = 'right';
    this.queue = [];
    this.score = 0;
    this.apples = 0;
    this.speed = START_SPEED;
    this.placeFood();
  }

  start() {
    this.reset();
    this.resize();
    this.running = true;
    this.paused = false;
    this.acc = 0;
    this.last = performance.now();
    this.cb.onScore?.(0);
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(this._frame);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  togglePause() {
    if (!this.running) return false;
    this.paused = !this.paused;
    this.last = performance.now();
    this.draw();
    return this.paused;
  }

  setDirection(name) {
    if (!this.running || this.paused || !DIRS[name]) return;
    const lastDir = this.queue.length ? this.queue[this.queue.length - 1] : this.dir;
    const a = DIRS[lastDir];
    const b = DIRS[name];
    if (name === lastDir || (a.x + b.x === 0 && a.y + b.y === 0)) return; // אין פניית פרסה
    if (this.queue.length < 3) this.queue.push(name);
  }

  placeFood() {
    const free = [];
    for (let y = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++) {
        if (!this.snake.some((s) => s.x === x && s.y === y)) free.push({ x, y });
      }
    }
    this.food = free.length ? free[Math.floor(Math.random() * free.length)] : null;
  }

  _frame(now) {
    if (!this.running) return;
    if (!this.paused) {
      this.acc = Math.min(this.acc + (now - this.last), this.speed * 3);
      while (this.acc >= this.speed && this.running) {
        this.acc -= this.speed;
        this.step();
      }
    }
    this.last = now;
    this.draw();
    if (this.running) this.raf = requestAnimationFrame(this._frame);
  }

  step() {
    if (this.queue.length) this.dir = this.queue.shift();
    const d = DIRS[this.dir];
    const head = { x: this.snake[0].x + d.x, y: this.snake[0].y + d.y };
    const eating = this.food && head.x === this.food.x && head.y === this.food.y;
    // הזנב זז קדימה באותו צעד, לכן מותר להיכנס למשבצת שלו (אלא אם אוכלים)
    const body = eating ? this.snake : this.snake.slice(0, -1);
    const hitWall = head.x < 0 || head.y < 0 || head.x >= GRID || head.y >= GRID;
    const hitSelf = body.some((s) => s.x === head.x && s.y === head.y);
    if (hitWall || hitSelf) {
      this._end();
      return;
    }

    this.snake.unshift(head);
    if (eating) {
      this.score += POINTS_PER_APPLE;
      this.apples++;
      if (this.apples % APPLES_PER_LEVEL === 0) {
        this.speed = Math.max(MIN_SPEED, this.speed - SPEED_STEP);
      }
      this.cb.onScore?.(this.score);
      this.placeFood();
      if (!this.food) this._end(); // הלוח מלא – ניצחון מוחלט
    } else {
      this.snake.pop();
    }
  }

  _end() {
    this.running = false;
    this.draw();
    this.cb.onGameOver?.(this.score);
  }

  draw() {
    const { ctx, cell } = this;
    const w = this.canvas.width;
    if (!this.snake || !cell) return;

    // רקע משובץ
    ctx.fillStyle = '#12301f';
    ctx.fillRect(0, 0, w, w);
    ctx.fillStyle = '#163a26';
    for (let y = 0; y < GRID; y++) {
      for (let x = (y % 2); x < GRID; x += 2) {
        ctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }

    // תפוח
    if (this.food) {
      const cx = (this.food.x + 0.5) * cell;
      const cy = (this.food.y + 0.5) * cell;
      ctx.fillStyle = '#ff5a5f';
      ctx.beginPath();
      ctx.arc(cx, cy, cell * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7bd389';
      ctx.fillRect(cx - cell * 0.05, cy - cell * 0.5, cell * 0.1, cell * 0.2);
    }

    // נחש
    const pad = cell * 0.08;
    this.snake.forEach((s, i) => {
      ctx.fillStyle = i === 0 ? '#ffd23f' : i % 2 ? '#8ce06b' : '#7ad35a';
      roundRect(ctx, s.x * cell + pad, s.y * cell + pad, cell - pad * 2, cell - pad * 2, cell * 0.25);
    });

    // עיניים
    const h = this.snake[0];
    const d = DIRS[this.dir];
    ctx.fillStyle = '#1b1b1b';
    const ex = (h.x + 0.5 + d.x * 0.18) * cell;
    const ey = (h.y + 0.5 + d.y * 0.18) * cell;
    const ox = d.y !== 0 ? cell * 0.18 : 0;
    const oy = d.x !== 0 ? cell * 0.18 : 0;
    [[1], [-1]].forEach(([s]) => {
      ctx.beginPath();
      ctx.arc(ex + ox * s, ey + oy * s, cell * 0.08, 0, Math.PI * 2);
      ctx.fill();
    });

    if (this.paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(0, 0, w, w);
      ctx.fillStyle = '#fff';
      ctx.font = `bold ${Math.round(w / 12)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('מושהה', w / 2, w / 2);
    }
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}
