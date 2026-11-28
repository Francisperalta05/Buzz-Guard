import type { Cell, Dir, Food, FoodKind, GameEvent, Level, MoverDef, PowerKind, Rules, Status } from './types';

const VEC: Record<Dir, Cell> = { N: { x: 0, y: -1 }, S: { x: 0, y: 1 }, E: { x: 1, y: 0 }, W: { x: -1, y: 0 } };
export const OPPOSITE: Record<Dir, Dir> = { N: 'S', S: 'N', E: 'W', W: 'E' };
export const DIRS: Dir[] = ['N', 'E', 'S', 'W'];

/** Expande una ruta por waypoints a la lista de celdas que recorre el móvil. */
export function expandPath(m: MoverDef): Cell[] {
  const pts = m.ruta;
  const cells: Cell[] = [{ x: pts[0]![0], y: pts[0]![1] }];
  const walk = (a: [number, number], b: [number, number]) => {
    const dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1]);
    let x = a[0], y = a[1];
    while (x !== b[0] || y !== b[1]) { x += dx; y += dy; cells.push({ x, y }); }
  };
  for (let i = 1; i < pts.length; i++) walk(pts[i - 1]!, pts[i]!);
  if (m.modo === 'bucle') {
    walk(pts[pts.length - 1]!, pts[0]!);
    cells.pop(); // la última coincide con la primera
    return cells;
  }
  for (let i = cells.length - 2; i >= 1; i--) cells.push({ ...cells[i]! });
  return cells;
}

export interface EngineState {
  tick: number; status: Status; dir: Dir; queue: Dir[];
  snake: Cell[]; grow: number; foods: Food[];
  score: number; combo: number; lastEat: number; eaten: number;
  shield: number; magnet: number; slow: number; rng: number;
}

/** Motor determinista del gusano. Sin DOM ni reloj: solo `tick()`. */
export class Engine {
  readonly cols: number; readonly rows: number;
  readonly walls: Uint8Array;
  readonly portals: Map<number, Cell> = new Map();
  readonly paths: Cell[][];
  readonly periods: number[];
  readonly wrap: boolean;
  readonly opts: Required<Pick<Level['opciones'], 'intervaloBaseMs' | 'intervaloMinMs' | 'aceleraCada' | 'aceleraMs' | 'comidas' | 'dorada' | 'poder' | 'veneno' | 'ventanaCombo' | 'limiteTicks'>> & { poderes: PowerKind[] };
  tick_ = 0; status: Status = 'jugando'; dir: Dir; queue: Dir[] = [];
  snake: Cell[] = []; grow = 0; foods: Food[] = [];
  score = 0; combo = 1; lastEat = -1e9; eaten = 0;
  shield = 0; magnet = 0; slow = 0;
  /** Estado mulberry32 (entero de 32 bits) para poder clonar el motor en O(1). */
  rngA = 0;

  constructor(readonly rules: Rules, readonly level: Level) {
    this.cols = rules.cols; this.rows = rules.rows;
    this.walls = new Uint8Array(this.cols * this.rows);
    const o = level.opciones;
    this.wrap = !!o.wrap;
    this.opts = {
      intervaloBaseMs: o.intervaloBaseMs ?? rules.intervaloBaseMs, intervaloMinMs: o.intervaloMinMs ?? rules.intervaloMinMs,
      aceleraCada: o.aceleraCada ?? rules.aceleraCada, aceleraMs: o.aceleraMs ?? rules.aceleraMs,
      comidas: o.comidas ?? 1, dorada: o.dorada ?? rules.dorada, poder: o.poder ?? rules.poder,
      veneno: o.veneno ?? 0, ventanaCombo: o.ventanaCombo ?? rules.ventanaCombo, limiteTicks: o.limiteTicks ?? 0,
      poderes: o.poderes ?? [],
    };
    const letters = new Map<string, Cell[]>();
    level.mapa.forEach((row, y) => {
      for (let x = 0; x < this.cols; x++) {
        const c = row[x]!;
        if (c === '#') this.walls[y * this.cols + x] = 1;
        else if (c >= 'a' && c <= 'z') { const l = letters.get(c) ?? []; l.push({ x, y }); letters.set(c, l); }
      }
    });
    for (const cells of letters.values()) {
      if (cells.length !== 2) throw new Error('portal sin pareja');
      this.portals.set(this.idx(cells[0]!), cells[1]!);
      this.portals.set(this.idx(cells[1]!), cells[0]!);
    }
    this.paths = level.moviles.map(expandPath);
    this.periods = level.moviles.map((m) => m.periodo);
    const st = level.inicio ?? rules.inicio;
    this.dir = st.dir;
    const back = VEC[OPPOSITE[st.dir]];
    for (let i = 0; i < rules.largoInicial; i++) this.snake.push({ x: st.x + back.x * i, y: st.y + back.y * i });
    this.rngA = level.semilla >>> 0;
    this.fill();
  }

  private rnd(): number {
    this.rngA = (this.rngA + 0x6d2b79f5) >>> 0;
    let t = this.rngA;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  idx(c: Cell): number { return c.y * this.cols + c.x; }

  get head(): Cell { return this.snake[0]!; }
  get length(): number { return this.snake.length; }

  /** Posición del móvil `i` en el tick `t`. */
  moverAt(i: number, t: number): Cell {
    const p = this.paths[i]!;
    return p[Math.floor(t / this.periods[i]!) % p.length]!;
  }

  isWall(c: Cell): boolean { return this.walls[this.idx(c)] === 1; }

  /** Puede entrar en el cubo `c` según la cola de giros. */
  queueDir(d: Dir): boolean {
    const last = this.queue.length ? this.queue[this.queue.length - 1]! : this.dir;
    if (d === last || d === OPPOSITE[last]) return false;
    if (this.queue.length >= this.rules.colaEntradas) return false;
    this.queue.push(d);
    return true;
  }

  intervalMs(): number {
    const base = Math.max(this.opts.intervaloMinMs, this.opts.intervaloBaseMs - Math.floor(this.eaten / this.opts.aceleraCada) * this.opts.aceleraMs);
    return Math.round(this.slow > 0 ? base * this.rules.factorLento : base);
  }

  private occupied(c: Cell, skipHead = false): boolean {
    if (this.isWall(c) || this.portals.has(this.idx(c))) return true;
    for (let i = skipHead ? 1 : 0; i < this.snake.length; i++) if (this.snake[i]!.x === c.x && this.snake[i]!.y === c.y) return true;
    for (const f of this.foods) if (f.x === c.x && f.y === c.y) return true;
    for (let m = 0; m < this.paths.length; m++) {
      for (const dt of [0, 1, 2]) { const p = this.moverAt(m, this.tick_ + dt); if (p.x === c.x && p.y === c.y) return true; }
    }
    return false;
  }

  private spawn(kind: FoodKind, ttl: number): boolean {
    const free: Cell[] = [];
    for (let y = 0; y < this.rows; y++) for (let x = 0; x < this.cols; x++) if (!this.occupied({ x, y })) free.push({ x, y });
    if (!free.length) return false;
    const c = free[Math.floor(this.rnd() * free.length)]!;
    this.foods.push({ x: c.x, y: c.y, kind, ttl });
    return true;
  }

  private count(pred: (f: Food) => boolean): number { return this.foods.filter(pred).length; }

  private fill(): void {
    while (this.count((f) => f.kind === 'normal') < this.opts.comidas) if (!this.spawn('normal', 0)) break;
  }

  private afterEatRolls(): void {
    if (this.opts.dorada > 0 && this.count((f) => f.kind === 'dorada') === 0 && this.rnd() < this.opts.dorada) this.spawn('dorada', this.rules.ttlDorada);
    if (this.opts.poderes.length && this.count((f) => f.kind === 'escudo' || f.kind === 'iman' || f.kind === 'lento') === 0 && this.rnd() < this.opts.poder) {
      const kind = this.opts.poderes[Math.floor(this.rnd() * this.opts.poderes.length)]!;
      this.spawn(kind, this.rules.ttlPoder);
    }
    if (this.opts.veneno > 0 && this.count((f) => f.kind === 'veneno') < this.rules.veneno.maxActivos && this.rnd() < this.opts.veneno) this.spawn('veneno', this.rules.ttlVeneno);
  }

  /** Avanza un paso. Devuelve los eventos ocurridos. */
  tick(): GameEvent[] {
    const ev: GameEvent[] = [];
    if (this.status !== 'jugando') return ev;
    const t = this.tick_;
    if (this.queue.length) this.dir = this.queue.shift()!;
    const v = VEC[this.dir];
    const h = this.head;
    let nx = h.x + v.x, ny = h.y + v.y;
    let collision: 'muro' | 'cuerpo' | 'movil' | null = null;
    let wrapped = false;
    if (nx < 0 || ny < 0 || nx >= this.cols || ny >= this.rows) {
      if (this.wrap) { nx = (nx + this.cols) % this.cols; ny = (ny + this.rows) % this.rows; wrapped = true; } else collision = 'muro';
    }
    let target: Cell = { x: nx, y: ny };
    let teleported = false;
    if (!collision) {
      const p = this.portals.get(this.idx(target));
      if (p) { target = { x: p.x, y: p.y }; teleported = true; }
    }
    if (!collision) {
      if (this.isWall(target)) collision = 'muro';
      else {
        for (let m = 0; m < this.paths.length; m++) {
          const nxt = this.moverAt(m, t + 1), cur = this.moverAt(m, t);
          if (nxt.x === target.x && nxt.y === target.y) { collision = 'movil'; break; }
          if (cur.x === target.x && cur.y === target.y && nxt.x === h.x && nxt.y === h.y) { collision = 'movil'; break; }
        }
        if (!collision) {
          const len = this.grow > 0 ? this.snake.length : this.snake.length - 1; // la cola se retira si no crece
          for (let i = 0; i < len; i++) if (this.snake[i]!.x === target.x && this.snake[i]!.y === target.y) { collision = 'cuerpo'; break; }
        }
      }
    }
    if (collision) {
      if (this.shield > 0) { this.shield--; ev.push({ t: 'shield', x: target.x, y: target.y }); }
      else { this.status = 'muerto'; ev.push({ t: 'die', cause: collision }); return ev; }
    }
    void wrapped;
    this.snake.unshift(target);
    if (this.grow > 0) this.grow--; else this.snake.pop();
    this.tick_ = t + 1;
    if (teleported) ev.push({ t: 'portal', x: target.x, y: target.y });

    // comer
    const fi = this.foods.findIndex((f) => f.x === target.x && f.y === target.y);
    if (fi >= 0) {
      const f = this.foods[fi]!;
      this.foods.splice(fi, 1);
      if (f.kind === 'normal' || f.kind === 'dorada') {
        const golden = f.kind === 'dorada';
        this.combo = this.tick_ - this.lastEat <= this.opts.ventanaCombo ? Math.min(this.rules.comboMax, this.combo + 1) : 1;
        this.lastEat = this.tick_;
        const pts = (golden ? this.rules.puntosDorada : this.rules.puntosComida) * this.combo;
        this.score += pts; this.grow += golden ? this.rules.crecerDorada : this.rules.crecerComida; this.eaten++;
        ev.push({ t: 'eat', x: f.x, y: f.y, points: pts, combo: this.combo, golden });
        this.afterEatRolls();
      } else if (f.kind === 'veneno') {
        const keep = Math.max(2, this.snake.length - this.rules.veneno.encoge);
        this.snake.length = keep; this.grow = 0;
        this.score = Math.max(0, this.score + this.rules.veneno.puntos); this.combo = 1;
        ev.push({ t: 'poison', x: f.x, y: f.y, points: this.rules.veneno.puntos });
      } else {
        if (f.kind === 'escudo') this.shield = 1;
        else if (f.kind === 'iman') this.magnet = this.rules.ticksIman;
        else this.slow = this.rules.ticksLento;
        ev.push({ t: 'power', x: f.x, y: f.y, kind: f.kind });
      }
    }
    if (this.tick_ - this.lastEat > this.opts.ventanaCombo) this.combo = 1;

    // imán: acerca la comida normal/dorada un paso hacia la cabeza
    if (this.magnet > 0) {
      for (const f of this.foods) {
        if (f.kind !== 'normal' && f.kind !== 'dorada') continue;
        const dx = this.head.x - f.x, dy = this.head.y - f.y;
        if (Math.abs(dx) + Math.abs(dy) > this.rules.radioIman || (dx === 0 && dy === 0)) continue;
        const step: Cell = Math.abs(dx) >= Math.abs(dy) ? { x: f.x + Math.sign(dx), y: f.y } : { x: f.x, y: f.y + Math.sign(dy) };
        if (!this.isWall(step) && !this.portals.has(this.idx(step)) && !this.foods.some((o) => o !== f && o.x === step.x && o.y === step.y)) { f.x = step.x; f.y = step.y; }
      }
      this.magnet--;
    }
    if (this.slow > 0) this.slow--;
    // caducidad
    this.foods = this.foods.filter((f) => { if (f.kind === 'normal') return true; f.ttl--; return f.ttl > 0; });
    this.fill();

    // meta y tiempo
    const m = this.level.meta;
    const won = m.tipo === 'comer' ? this.eaten >= m.n : m.tipo === 'longitud' ? this.snake.length >= m.n : m.tipo === 'puntos' ? this.score >= m.n : this.tick_ >= m.n;
    if (won) { this.status = 'ganado'; ev.push({ t: 'win' }); }
    else if (this.opts.limiteTicks > 0 && this.tick_ >= this.opts.limiteTicks) { this.status = 'muerto'; ev.push({ t: 'die', cause: 'tiempo' }); }
    return ev;
  }

  /** Estrellas según la configuración del nivel. */
  stars(): 1 | 2 | 3 {
    const s = this.level.estrellas;
    const v = s.por === 'ticks' ? this.tick_ : this.score;
    if (s.por === 'ticks') return v <= s.tres ? 3 : v <= s.dos ? 2 : 1;
    return v >= s.tres ? 3 : v >= s.dos ? 2 : 1;
  }

  /** Hash FNV-1a (32 bit) del estado: lo usan los tests de replay entre TS y Dart. */
  hash(): number {
    let h = 0x811c9dc5;
    const mix = (n: number) => { h ^= n & 0xff; h = Math.imul(h, 0x01000193) >>> 0; h ^= (n >>> 8) & 0xff; h = Math.imul(h, 0x01000193) >>> 0; h ^= (n >>> 16) & 0xff; h = Math.imul(h, 0x01000193) >>> 0; };
    mix(this.tick_); mix(this.score); mix(this.combo); mix(this.eaten); mix(this.shield); mix(this.magnet); mix(this.slow);
    mix(this.status === 'jugando' ? 0 : this.status === 'ganado' ? 1 : 2);
    mix(DIRS.indexOf(this.dir)); mix(this.grow);
    for (const c of this.snake) { mix(c.x); mix(c.y); }
    const kinds: FoodKind[] = ['normal', 'dorada', 'veneno', 'escudo', 'iman', 'lento'];
    for (const f of this.foods) { mix(kinds.indexOf(f.kind)); mix(f.x); mix(f.y); mix(f.ttl); }
    return h >>> 0;
  }

  clone(): Engine {
    const e = Object.create(Engine.prototype) as Engine;
    Object.assign(e, this);
    (e as { snake: Cell[] }).snake = this.snake.map((c) => ({ ...c }));
    e.foods = this.foods.map((f) => ({ ...f }));
    e.queue = [...this.queue];
    return e;
  }
}
