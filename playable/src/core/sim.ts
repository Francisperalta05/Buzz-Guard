import { World, Vec2, Box, Circle, type Body } from 'planck';
import type { LevelData, PhysicsConfig, Vec } from './types';
import { FlowField } from './flow';
import { makeRng } from './rng';
import { nearestOnSegment, pointInRect, type Rect } from './geometry';

export type Result = 'ganado' | 'perdido';
export type Cause = 'mosquito' | 'golpe' | 'peligro' | 'caida' | null;

interface Tag { kind: 'char' | 'mosq' | 'line' | 'obst' }
interface Tracked { body: Body; px: number; py: number; pa: number; hit?: number }
export interface HitEvent { x: number; y: number }
interface Spawn { t: number; x: number; y: number }

const rad = (d: number) => (d * Math.PI) / 180;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Simulación determinista (paso fijo) del nivel con planck.js. Sin DOM. */
export class Simulation {
  time = 0;
  launched = false;
  result: Result | null = null;
  cause: Cause = null;
  minMosquitoDist = Infinity;
  /** Distancia (px) del mosquito más cercano al personaje en este instante. */
  nearest = Infinity;
  /** Golpes mosquito↔línea del último paso (para partículas); se vacía en cada step. */
  hits: HitEvent[] = [];

  private S: number;
  private world: World;
  private char!: Tracked;
  private obst: { t: Tracked; w: number; h: number; base: Vec; movil?: LevelData['obstaculos'][number]['movil'] }[] = [];
  private lineT: Tracked | null = null;
  private lineLocal: Vec[] = [];
  private mosq: Tracked[] = [];
  private spawns: Spawn[] = [];
  private flow: FlowField;
  private flowTimer = 0;
  private rng: () => number;

  constructor(readonly level: LevelData, readonly cfg: PhysicsConfig) {
    this.S = cfg.mundo.pxPorMetro;
    this.world = new World({ gravity: new Vec2(0, cfg.gravedad) });
    this.rng = makeRng(cfg.mosquito.semilla);
    this.flow = new FlowField(cfg.mundo.ancho, cfg.mundo.alto, cfg.flujo.celda);
    this.buildStatic();
    this.world.on('begin-contact', (c) => {
      const a = (c.getFixtureA().getUserData() as Tag | null)?.kind, b = (c.getFixtureB().getUserData() as Tag | null)?.kind;
      if ((a === 'char' && b === 'mosq') || (a === 'mosq' && b === 'char')) this.lose('mosquito');
      if ((a === 'line' && b === 'mosq') || (a === 'mosq' && b === 'line')) {
        const mf = a === 'mosq' ? c.getFixtureA() : c.getFixtureB();
        const p = mf.getBody().getPosition();
        this.hits.push({ x: p.x * this.S, y: p.y * this.S });
        const t = this.mosq.find((q) => q.body === mf.getBody());
        if (t) t.hit = this.time;
      }
    });
    this.world.on('post-solve', (c, imp) => {
      const a = (c.getFixtureA().getUserData() as Tag | null)?.kind, b = (c.getFixtureB().getUserData() as Tag | null)?.kind;
      if (!((a === 'char' && b === 'line') || (a === 'line' && b === 'char'))) return;
      const n = Math.max(...imp.normalImpulses);
      if (n / this.char.body.getMass() > cfg.personaje.golpeFuerte) this.lose('golpe');
    });
  }

  private m(px: number): number { return px / this.S; }
  private track(body: Body): Tracked {
    const p = body.getPosition();
    return { body, px: p.x, py: p.y, pa: body.getAngle() };
  }

  private buildStatic(): void {
    const L = this.level, cfg = this.cfg;
    for (const o of L.obstaculos) {
      const body = this.world.createBody({ type: o.movil ? 'kinematic' : 'static', position: new Vec2(this.m(o.x), this.m(o.y)), angle: rad(o.angulo ?? 0) });
      body.createFixture({ shape: new Box(this.m(o.ancho / 2), this.m(o.alto / 2)), friction: 0.6, userData: { kind: 'obst' } as Tag });
      this.obst.push({ t: this.track(body), w: o.ancho, h: o.alto, base: { x: o.x, y: o.y }, movil: o.movil });
    }
    const p = L.personaje, w = p.ancho ?? 120, h = p.alto ?? 70;
    const cb = this.world.createBody({ type: 'dynamic', position: new Vec2(this.m(p.x), this.m(p.y)), fixedRotation: true });
    cb.createFixture({ shape: new Box(this.m(w / 2), this.m(h / 2)), density: 1, friction: 0.8, restitution: 0, userData: { kind: 'char' } as Tag });
    this.char = this.track(cb);
    for (const c of L.criaderos) {
      for (let k = 0; k < c.cantidad; k++) {
        this.spawns.push({ t: cfg.mosquito.retrasoInicial + (c.retraso ?? 0) + k * c.intervalo, x: c.x, y: c.y });
      }
    }
    this.spawns.sort((a, b) => a.t - b.t);
  }

  /** Suelta la línea: crea el cuerpo dinámico y arranca el reloj de mosquitos. */
  launch(points: Vec[]): void {
    if (this.launched) return;
    this.launched = true;
    if (points.length < 2) { this.refreshFlow(); return; } // sin línea: solo corre el reloj
    const cfg = this.cfg, lc = cfg.linea;
    const cx = points.reduce((s, p) => s + p.x, 0) / points.length;
    const cy = points.reduce((s, p) => s + p.y, 0) / points.length;
    const body = this.world.createBody({ type: 'dynamic', position: new Vec2(this.m(cx), this.m(cy)), bullet: true });
    const local = points.map((p) => ({ x: p.x - cx, y: p.y - cy }));
    const fx = { density: lc.densidad, friction: lc.friccion, restitution: lc.restitucion, userData: { kind: 'line' } as Tag };
    for (let i = 0; i + 1 < local.length; i++) {
      const a = local[i]!, b = local[i + 1]!;
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len < 0.01) continue;
      body.createFixture({ ...fx, shape: new Box(this.m(len / 2), this.m(lc.ancho / 2), new Vec2(this.m((a.x + b.x) / 2), this.m((a.y + b.y) / 2)), Math.atan2(b.y - a.y, b.x - a.x)) });
    }
    for (const p of local) body.createFixture({ ...fx, shape: new Circle(new Vec2(this.m(p.x), this.m(p.y)), this.m(lc.ancho / 2)) });
    this.lineT = this.track(body);
    this.lineLocal = local;
    this.refreshFlow();
  }

  // ---- geometría actual ----
  private worldPoint(t: Tracked, l: Vec): Vec {
    const w = t.body.getWorldPoint(new Vec2(this.m(l.x), this.m(l.y)));
    return { x: w.x * this.S, y: w.y * this.S };
  }
  linePoints(): Vec[] { return this.lineT ? this.lineLocal.map((l) => this.worldPoint(this.lineT!, l)) : []; }

  private obstacleRects(): Rect[] {
    return this.obst.map((o) => {
      const p = o.t.body.getPosition();
      return { cx: p.x * this.S, cy: p.y * this.S, w: o.w, h: o.h, angle: o.t.body.getAngle() };
    });
  }

  private refreshFlow(): void {
    const mr = this.cfg.mosquito.radio, half = this.cfg.linea.ancho / 2;
    const line = this.linePoints();
    const rects = this.obstacleRects();
    const cp = this.char.body.getPosition();
    const goalPt = { x: cp.x * this.S, y: cp.y * this.S };
    const pw = this.level.personaje.ancho ?? 120, ph = this.level.personaje.alto ?? 70;
    const charRect: Rect = { cx: goalPt.x, cy: goalPt.y, w: pw, h: ph, angle: 0 };
    const cell = this.cfg.flujo.celda;
    this.flow.compute(
      (c) => {
        for (const r of rects) if (pointInRect(c, r, mr)) return true;
        for (let i = 0; i + 1 < line.length; i++) if (nearestOnSegment(c, line[i]!, line[i + 1]!).dist < half + mr) return true;
        return false;
      },
      (c) => pointInRect(c, charRect, mr + cell / 2),
      goalPt,
    );
    this.flowTimer = 0;
  }

  // ---- bucle ----
  private lose(c: Cause): void {
    if (this.result) return;
    this.result = 'perdido'; this.cause = c;
  }

  /** Un paso fijo de cfg.paso.dt segundos. */
  step(): void {
    if (this.result) return;
    this.hits = [];
    const dt = this.cfg.paso.dt;
    for (const t of [this.char, this.lineT, ...this.mosq, ...this.obst.map((o) => o.t)]) {
      if (!t) continue;
      const p = t.body.getPosition(); t.px = p.x; t.py = p.y; t.pa = t.body.getAngle();
    }
    if (!this.launched) return;
    this.time += dt;
    // objetos móviles (cinemáticos)
    for (const o of this.obst) if (o.movil) {
      const ph = (2 * Math.PI * (this.time / o.movil.periodo)) + (o.movil.fase ?? 0);
      const off = Math.sin(ph) * o.movil.amplitud;
      const target = new Vec2(this.m(o.base.x + (o.movil.eje === 'x' ? off : 0)), this.m(o.base.y + (o.movil.eje === 'y' ? off : 0)));
      const cur = o.t.body.getPosition();
      o.t.body.setLinearVelocity(new Vec2((target.x - cur.x) / dt, (target.y - cur.y) / dt));
    }
    while (this.spawns.length && this.spawns[0]!.t <= this.time) this.spawnMosquito(this.spawns.shift()!);
    this.flowTimer += dt * 1000;
    if (this.flowTimer >= this.cfg.flujo.recalculoMs) this.refreshFlow();
    this.steer();
    const n = this.cfg.paso.subpasosMosquito;
    for (let i = 0; i < n; i++) this.world.step(dt / n, 8, 3);
    this.checkRules();
    if (!this.result && this.time >= this.level.duracion) this.result = 'ganado';
  }

  private spawnMosquito(s: Spawn): void {
    const mc = this.cfg.mosquito;
    const body = this.world.createBody({ type: 'dynamic', position: new Vec2(this.m(s.x), this.m(s.y)), gravityScale: 0, bullet: true, linearDamping: 1.5, fixedRotation: true });
    body.createFixture({ shape: new Circle(this.m(mc.radio)), density: 1, friction: 0, restitution: 0.2, filterGroupIndex: -1, userData: { kind: 'mosq' } as Tag });
    this.mosq.push(this.track(body));
  }

  private steer(): void {
    const mc = this.cfg.mosquito, S = this.S;
    const line = this.linePoints();
    const vmax = mc.velocidadMax, sepR = this.m(mc.separacion);
    const cp = this.char.body.getPosition();
    this.nearest = Infinity;
    for (const t of this.mosq) {
      const b = t.body, pos = b.getPosition();
      const p = { x: pos.x * S, y: pos.y * S };
      let d = this.flow.dir(p);
      if (!d) {
        // sin ruta: empuja el punto más cercano de la línea
        let best = Infinity, tgt: Vec | null = null;
        for (let i = 0; i + 1 < line.length; i++) {
          const r = nearestOnSegment(p, line[i]!, line[i + 1]!);
          if (r.dist < best) { best = r.dist; tgt = r.point; }
        }
        if (tgt) { const l = Math.hypot(tgt.x - p.x, tgt.y - p.y) || 1; d = { x: (tgt.x - p.x) / l, y: (tgt.y - p.y) / l }; }
        else d = { x: cp.x * S - p.x, y: cp.y * S - p.y };
      }
      const v = b.getLinearVelocity(), mass = b.getMass();
      const k = 4 * mass;
      let fx = (d.x * vmax - v.x) * k, fy = (d.y * vmax - v.y) * k;
      for (const o of this.mosq) {
        if (o === t) continue;
        const q = o.body.getPosition(), dx = pos.x - q.x, dy = pos.y - q.y, dd = Math.hypot(dx, dy);
        if (dd < sepR && dd > 1e-6) { const w = (1 - dd / sepR) * mass * 12; fx += (dx / dd) * w; fy += (dy / dd) * w; }
      }
      const ang = this.rng() * Math.PI * 2;
      fx += Math.cos(ang) * mc.ruido * mass; fy += Math.sin(ang) * mc.ruido * mass;
      const fl = Math.hypot(fx, fy), fmax = mc.fuerzaMax;
      if (fl > fmax) { fx *= fmax / fl; fy *= fmax / fl; }
      b.applyForceToCenter(new Vec2(fx, fy), true);
      const sp = Math.hypot(v.x, v.y);
      if (sp > vmax) b.setLinearVelocity(new Vec2((v.x / sp) * vmax, (v.y / sp) * vmax));
      const dc = Math.hypot(pos.x - cp.x, pos.y - cp.y) * S;
      if (dc < this.minMosquitoDist) this.minMosquitoDist = dc;
      if (dc < this.nearest) this.nearest = dc;
    }
  }

  private checkRules(): void {
    const cp = this.char.body.getPosition(), c = { x: cp.x * this.S, y: cp.y * this.S };
    const { alto: H } = this.cfg.mundo;
    if (c.y > H + 100) return this.lose('caida');
    for (const h of this.level.peligros) {
      if (pointInRect(c, { cx: h.x, cy: h.y, w: h.ancho, h: h.alto, angle: 0 })) return this.lose('peligro');
    }
  }

  // ---- lectura para render (interpolada) ----
  snapshot(alpha: number) {
    const S = this.S;
    const pose = (t: Tracked) => {
      const p = t.body.getPosition();
      return { x: lerp(t.px, p.x, alpha) * S, y: lerp(t.py, p.y, alpha) * S, a: lerp(t.pa, t.body.getAngle(), alpha) };
    };
    const rot = (o: { x: number; y: number; a: number }, l: Vec): Vec => ({
      x: o.x + l.x * Math.cos(o.a) - l.y * Math.sin(o.a), y: o.y + l.x * Math.sin(o.a) + l.y * Math.cos(o.a),
    });
    const lp = this.lineT ? pose(this.lineT) : null;
    return {
      char: { ...pose(this.char), w: this.level.personaje.ancho ?? 120, h: this.level.personaje.alto ?? 70 },
      obstacles: this.obst.map((o) => ({ ...pose(o.t), w: o.w, h: o.h })),
      line: lp ? this.lineLocal.map((l) => rot(lp, l)) : [],
      mosquitoes: this.mosq.map((m) => ({ ...pose(m), squash: m.hit === undefined ? 0 : Math.max(0, 1 - (this.time - m.hit) / 0.15), vx: m.body.getLinearVelocity().x })),
      pending: this.spawns.length,
    };
  }
  get mosquitoCount(): number { return this.mosq.length; }
  get charBody(): Body { return this.char.body; }
}
