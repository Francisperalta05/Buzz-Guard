import type { Flow, Button } from './flow';
import { handPose } from './flow';
import type { Session } from './session';
import type { Cell, Dir, Food, Level } from './engine/types';
import { RULES } from './engine/load';
import { CELL, OX, OY, WORLD_H as H, WORLD_W as W, cellCenter } from './layout';
import texts from '../../shared/texts.json';

type Lang = keyof typeof texts;
export const LANG: Lang = (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('es')) ? 'es' : 'en';
export const T = (k: string): string => (texts[LANG] as Record<string, string>)[k] ?? k;

export interface View { scale: number; ox: number; oy: number; safeTop: number; /** unidades de mundo por px CSS */ u: number }

export function fit(canvas: HTMLCanvasElement, safeTopPx = 0): View {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = canvas.clientWidth, ch = canvas.clientHeight;
  if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) { canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr); }
  const scale = Math.min(canvas.width / W, canvas.height / H);
  return { scale, ox: (canvas.width - W * scale) / 2, oy: (canvas.height - H * scale) / 2, safeTop: (safeTopPx * dpr) / scale, u: dpr / scale };
}

const NEON = { bg0: '#05041a', bg1: '#140a3a', wall: '#00e5ff', wallFill: '#0a1f4a', pink: '#ff3df0', gold: '#ffd93b', poison: '#9b5de5', power: '#4dd8ff', red: '#ff3b5c' };
const DV: Record<Dir, [number, number]> = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };

let backdropCache: HTMLCanvasElement | null = null;
/** Fondo y rejilla sin muros (pantalla final). */
function backdrop(): HTMLCanvasElement {
  if (backdropCache) return backdropCache;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, NEON.bg0); bg.addColorStop(1, NEON.bg1);
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(80,120,255,0.08)'; g.lineWidth = 1;
  for (let x = 0; x <= RULES.cols; x++) { g.beginPath(); g.moveTo(OX + x * CELL, 0); g.lineTo(OX + x * CELL, H); g.stroke(); }
  for (let y = 0; y <= H / CELL; y++) { g.beginPath(); g.moveTo(0, y * CELL); g.lineTo(W, y * CELL); g.stroke(); }
  return (backdropCache = c);
}

// ---- capa estática (fondo + rejilla + muros) por nivel ----
const layers = new Map<number, HTMLCanvasElement>();
function staticLayer(level: Level): HTMLCanvasElement {
  const hit = layers.get(level.id);
  if (hit) return hit;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, NEON.bg0); bg.addColorStop(1, NEON.bg1);
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // rejilla
  g.strokeStyle = 'rgba(80,120,255,0.10)'; g.lineWidth = 1;
  for (let x = 0; x <= RULES.cols; x++) { g.beginPath(); g.moveTo(OX + x * CELL, OY); g.lineTo(OX + x * CELL, OY + RULES.rows * CELL); g.stroke(); }
  for (let y = 0; y <= RULES.rows; y++) { g.beginPath(); g.moveTo(OX, OY + y * CELL); g.lineTo(OX + RULES.cols * CELL, OY + y * CELL); g.stroke(); }
  // marco del tablero (con wrap: línea discontinua)
  g.save(); g.shadowColor = level.opciones.wrap ? '#b388ff' : NEON.wall; g.shadowBlur = 18; g.strokeStyle = level.opciones.wrap ? '#b388ff' : NEON.wall; g.lineWidth = 3;
  if (level.opciones.wrap) g.setLineDash([14, 10]);
  g.strokeRect(OX - 2, OY - 2, RULES.cols * CELL + 4, RULES.rows * CELL + 4); g.restore();
  // muros
  g.save(); g.shadowColor = NEON.wall; g.shadowBlur = 14; g.lineWidth = 2.5; g.strokeStyle = NEON.wall; g.fillStyle = NEON.wallFill;
  level.mapa.forEach((row, y) => { for (let x = 0; x < RULES.cols; x++) if (row[x] === '#') { g.beginPath(); g.roundRect(OX + x * CELL + 3, OY + y * CELL + 3, CELL - 6, CELL - 6, 7); g.fill(); g.stroke(); } });
  g.restore();
  layers.set(level.id, c);
  return c;
}

function glowCircle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, blur = 18): void {
  ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = blur; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore();
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, stroke = '#1a0b3b'): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.stroke(); ctx.fill();
}

function food(ctx: CanvasRenderingContext2D, f: Food, t: number): void {
  const { x, y } = cellCenter(f);
  const pulse = 1 + Math.sin(t * 6 + f.x) * 0.08;
  if (f.kind === 'normal') { glowCircle(ctx, x, y, 11 * pulse, NEON.pink); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - 3, y - 3, 3, 0, 7); ctx.fill(); }
  else if (f.kind === 'dorada') {
    ctx.save(); ctx.shadowColor = NEON.gold; ctx.shadowBlur = 20; star(ctx, x, y, 15 * pulse, NEON.gold, 'rgba(255,255,255,0.0)'); ctx.restore();
    ctx.strokeStyle = 'rgba(255,217,59,0.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 19, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * f.ttl) / RULES.ttlDorada); ctx.stroke();
  } else if (f.kind === 'veneno') {
    glowCircle(ctx, x, y, 12 * pulse, NEON.poison); ctx.strokeStyle = '#1a0b3b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 5, y - 5); ctx.lineTo(x + 5, y + 5); ctx.moveTo(x + 5, y - 5); ctx.lineTo(x - 5, y + 5); ctx.stroke();
  } else {
    ctx.save(); ctx.shadowColor = NEON.power; ctx.shadowBlur = 18; ctx.strokeStyle = NEON.power; ctx.lineWidth = 3; ctx.fillStyle = 'rgba(10,31,74,0.9)';
    ctx.beginPath(); ctx.arc(x, y, 15 * pulse, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
    if (f.kind === 'escudo') { ctx.moveTo(x, y - 8); ctx.lineTo(x + 7, y - 4); ctx.lineTo(x + 5, y + 5); ctx.lineTo(x, y + 9); ctx.lineTo(x - 5, y + 5); ctx.lineTo(x - 7, y - 4); ctx.closePath(); }
    else if (f.kind === 'iman') { ctx.moveTo(x - 6, y - 7); ctx.lineTo(x - 6, y + 2); ctx.arc(x, y + 2, 6, Math.PI, 0, true); ctx.lineTo(x + 6, y - 7); }
    else { ctx.arc(x, y, 7, 0, 7); ctx.moveTo(x, y); ctx.lineTo(x, y - 5); ctx.moveTo(x, y); ctx.lineTo(x + 4, y + 2); }
    ctx.stroke();
  }
}

function snakeColor(i: number, n: number, slow: boolean): string {
  const k = n <= 1 ? 0 : i / (n - 1);
  return `hsl(${slow ? 190 - k * 60 : 150 + k * 140} 100% ${62 - k * 12}%)`;
}

function drawSnake(ctx: CanvasRenderingContext2D, s: Session, time: number): void {
  const e = s.engine, a = s.alpha;
  const n = e.snake.length;
  const pts: { x: number; y: number; snap: boolean }[] = [];
  for (let i = 0; i < n; i++) {
    const cur = e.snake[i]!, pv = s.prev[Math.min(i, s.prev.length - 1)] ?? cur;
    const jump = Math.abs(cur.x - pv.x) > 1 || Math.abs(cur.y - pv.y) > 1;
    const p = cellCenter(jump || !s.started ? cur : { x: pv.x + (cur.x - pv.x) * a, y: pv.y + (cur.y - pv.y) * a });
    pts.push({ ...p, snap: jump });
  }
  const dead = e.status === 'muerto';
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (dead) ctx.globalAlpha = Math.max(0.35, 1 - s.deadT * 0.8);
  for (let pass = 0; pass < 2; pass++) {
    for (let i = n - 2; i >= 0; i--) {
      const p = pts[i]!, q = pts[i + 1]!;
      if (Math.hypot(p.x - q.x, p.y - q.y) > CELL * 1.6) continue;
      const col = snakeColor(i, n, e.slow > 0);
      ctx.strokeStyle = pass === 0 ? col : '#ffffff';
      ctx.shadowColor = col; ctx.shadowBlur = pass === 0 ? 20 : 0;
      ctx.lineWidth = pass === 0 ? CELL * 0.74 : CELL * 0.16;
      if (pass === 1) ctx.globalAlpha = (dead ? 0.3 : 0.45);
      ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    }
    ctx.globalAlpha = dead ? Math.max(0.35, 1 - s.deadT * 0.8) : 1;
  }
  // cabeza
  const h = pts[0]!, [dx, dy] = DV[e.dir];
  glowCircle(ctx, h.x, h.y, CELL * 0.45, snakeColor(0, n, e.slow > 0), 24);
  const px = -dy, py = dx;
  for (const sg of [-1, 1]) {
    const ex = h.x + dx * 7 + px * 8 * sg, ey = h.y + dy * 7 + py * 8 * sg;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey, 5.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#10062b'; ctx.beginPath(); ctx.arc(ex + dx * 2, ey + dy * 2, 2.8, 0, 7); ctx.fill();
  }
  if (e.shield > 0) { ctx.strokeStyle = NEON.power; ctx.shadowColor = NEON.power; ctx.shadowBlur = 18; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(h.x, h.y, CELL * 0.7 + Math.sin(time * 8) * 2, 0, 7); ctx.stroke(); }
  ctx.restore();
}

function drawWorld(ctx: CanvasRenderingContext2D, s: Session, time: number): void {
  const e = s.engine;
  ctx.drawImage(staticLayer(s.level), 0, 0);
  // portales
  const seen = new Set<string>();
  for (const [k, c] of e.portals) {
    const x = k % e.cols, y = Math.floor(k / e.cols), ch = s.level.mapa[y]![x]!, hue = (ch.charCodeAt(0) * 53) % 360;
    seen.add(ch);
    const p = cellCenter({ x, y });
    ctx.save(); ctx.shadowColor = `hsl(${hue} 100% 60%)`; ctx.shadowBlur = 16; ctx.strokeStyle = `hsl(${hue} 100% 65%)`; ctx.lineWidth = 3;
    for (let r = 0; r < 2; r++) { ctx.beginPath(); ctx.arc(p.x, p.y, 8 + r * 7, time * (r ? -3 : 3), time * (r ? -3 : 3) + Math.PI * 1.5); ctx.stroke(); }
    ctx.restore(); void c;
  }
  for (const f of e.foods) food(ctx, f, time);
  // móviles
  for (let m = 0; m < e.paths.length; m++) {
    const cur = e.moverAt(m, e.tick_), nxt = e.moverAt(m, e.tick_ + 1);
    const prog = s.started && e.status === 'jugando' ? s.alpha : 0, per = e.periods[m]!;
    const stepNow = (e.tick_ + 1) % per === 0 || per === 1;
    const p = cellCenter(stepNow ? { x: cur.x + (nxt.x - cur.x) * prog, y: cur.y + (nxt.y - cur.y) * prog } : cur);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(time * 2 + m); ctx.shadowColor = NEON.red; ctx.shadowBlur = 20; ctx.fillStyle = NEON.red;
    ctx.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 9 : 17, an = (i * Math.PI) / 4; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(an) * r, Math.sin(an) * r); } ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); ctx.fill(); ctx.restore();
  }
  drawSnake(ctx, s, time);
  for (const p of s.particles) { ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.fillStyle = p.color; ctx.shadowColor = p.color; ctx.shadowBlur = 10; ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size); }
  ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center';
  for (const p of s.popups) { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.color; ctx.strokeStyle = '#10062b'; ctx.lineWidth = 5; ctx.strokeText(p.text, p.x, p.y); ctx.fillText(p.text, p.x, p.y); }
  ctx.globalAlpha = 1;
  if (e.slow > 0) { ctx.fillStyle = 'rgba(60,140,255,0.10)'; ctx.fillRect(0, 0, W, H); }
  if (s.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${s.flash * 0.35})`; ctx.fillRect(0, 0, W, H); }
}

const OUT = '#10062b';
function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, fill: string, align: CanvasTextAlign = 'center'): void {
  ctx.font = `800 ${size}px system-ui, sans-serif`; ctx.textAlign = align; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(5, size / 6); ctx.strokeStyle = OUT; ctx.fillStyle = fill;
  ctx.strokeText(text, x, y); ctx.fillText(text, x, y);
}

function hud(ctx: CanvasRenderingContext2D, s: Session, top: number): void {
  const e = s.engine, m = s.level.meta;
  label(ctx, String(e.score), 60, top + 54, 64, '#ffffff', 'left');
  if (e.combo > 1) {
    ctx.save(); ctx.shadowColor = NEON.pink; ctx.shadowBlur = 16; ctx.fillStyle = NEON.pink; ctx.beginPath(); ctx.roundRect(60, top + 66, 96, 38, 19); ctx.fill(); ctx.restore();
    label(ctx, `x${e.combo}`, 108, top + 95, 30, '#ffffff');
  }
  // progreso de la meta
  const cur = m.tipo === 'comer' ? e.eaten : m.tipo === 'longitud' ? e.length : m.tipo === 'puntos' ? e.score : e.tick_;
  const k = Math.min(1, cur / m.n);
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.roundRect(260, top + 28, 400, 26, 13); ctx.fill();
  const g = ctx.createLinearGradient(260, 0, 660, 0); g.addColorStop(0, '#00e5ff'); g.addColorStop(1, NEON.pink);
  ctx.save(); ctx.shadowColor = '#00e5ff'; ctx.shadowBlur = 12; ctx.fillStyle = g; if (k > 0.01) { ctx.beginPath(); ctx.roundRect(260, top + 28, 400 * k, 26, 13); ctx.fill(); } ctx.restore();
  label(ctx, m.tipo === 'sobrevivir' ? `${Math.max(0, m.n - e.tick_)}` : `${Math.min(cur, m.n)}/${m.n}`, 460, top + 90, 30, '#ffffff');
  // tiempo límite
  const lim = e.opts.limiteTicks;
  if (lim > 0) { const left = Math.max(0, lim - e.tick_); label(ctx, `${Math.ceil((left * e.intervalMs()) / 1000)}s`, 660, top + 90, 26, left < 40 ? '#ff6b6b' : '#ffd93b', 'right'); }
  // poderes activos
  let px = 60;
  const chips: [string, number, number][] = [['🛡', e.shield, 1], ['🧲', e.magnet, RULES.ticksIman], ['⏳', e.slow, RULES.ticksLento]];
  for (const [ic, v, mx] of chips) { if (v <= 0) continue; ctx.font = '28px sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.fillText(ic, px, top + 128); ctx.fillStyle = NEON.power; ctx.fillRect(px, top + 134, 34 * Math.min(1, v / mx), 4); px += 56; }
}

export function draw(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, v: View, flow: Flow, bg: CanvasImageSource | null): void {
  const s = flow.game, time = performance.now() / 1000;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#05041a'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (bg && (canvas.width > W * v.scale + 2 || canvas.height > H * v.scale + 2)) {
    const cover = Math.max(canvas.width / W, canvas.height / H);
    ctx.drawImage(bg, (canvas.width - W * cover) / 2, (canvas.height - H * cover) / 2, W * cover, H * cover);
    ctx.fillStyle = 'rgba(5,4,26,0.65)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.setTransform(v.scale, 0, 0, v.scale, v.ox, v.oy);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  if (flow.stage === 'fin') { ctx.drawImage(backdrop(), 0, 0); ctx.restore(); drawUi(ctx, v, flow, time); return; }
  if (s.shake > 0) ctx.translate(Math.sin(time * 60) * 9 * s.shake, Math.cos(time * 47) * 9 * s.shake);
  drawWorld(ctx, s, time);
  ctx.restore();
  hud(ctx, s, v.safeTop + 12);
  drawUi(ctx, v, flow, time);
}

function pill(ctx: CanvasRenderingContext2D, b: Button, fill: string, text: string, size: number, pulse = 0): void {
  const k = 1 + pulse * Math.sin(performance.now() / 220) * 0.04;
  ctx.save(); ctx.translate(b.x + b.w / 2, b.y + b.h / 2); ctx.scale(k, k);
  ctx.shadowColor = fill; ctx.shadowBlur = 24; ctx.fillStyle = fill; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(-b.w / 2, -b.h / 2, b.w, b.h, b.h / 2); ctx.fill(); ctx.shadowBlur = 0; ctx.stroke();
  label(ctx, text, 0, size * 0.35, size, '#ffffff'); ctx.restore();
}

function hand(ctx: CanvasRenderingContext2D, x: number, y: number, down: boolean, alpha: number): void {
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.scale(down ? 1.3 : 1.45, down ? 1.3 : 1.45); ctx.rotate(-0.3);
  ctx.fillStyle = '#ffe0c2'; ctx.strokeStyle = OUT; ctx.lineWidth = 5; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.roundRect(-11, 0, 22, 60, 11); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(-30, 36, 60, 50, 20); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(-34, 56, 10, 20, 0.5, 0, 7); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawUi(ctx: CanvasRenderingContext2D, v: View, flow: Flow, time: number): void {
  const s = flow.game, st = s.status, u = v.u, btns: Button[] = [];
  const minPx = 56 * u;
  // mano de «desliza»
  if (flow.stage !== 'fin' && flow.handOn && !s.started && st === 'jugando') {
    const d = flow.handDir, hp = handPose(flow.handT);
    const c = cellCenter(s.engine.head), [dx, dy] = DV[d];
    const sx = 360 - dx * 70, sy = 620 - dy * 70, len = 140;
    ctx.save(); ctx.strokeStyle = '#ffffff'; ctx.shadowColor = NEON.pink; ctx.shadowBlur = 20; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.globalAlpha = hp.alpha * 0.9; ctx.setLineDash([2, 22]);
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + dx * len * hp.progress, sy + dy * len * hp.progress); ctx.stroke(); ctx.restore();
    hand(ctx, sx + dx * len * hp.progress, sy + dy * len * hp.progress, hp.down, hp.alpha);
    label(ctx, T('desliza'), 360, 780, 38, '#ffffff');
    void c;
  }
  // resultado
  if (flow.stage !== 'fin' && st === 'muerto' && s.deadT > 0.35) {
    ctx.fillStyle = 'rgba(30,0,20,0.55)'; ctx.fillRect(0, 0, W, H);
    label(ctx, T('perdiste'), W / 2, 380, 84, '#ff5d73');
    label(ctx, `${T('puntos')}: ${s.engine.score}`, W / 2, 450, 44, '#ffffff');
    ctx.save(); ctx.translate(W / 2, 900); ctx.fillStyle = '#2ec4b6'; ctx.shadowColor = '#2ec4b6'; ctx.shadowBlur = 26; ctx.beginPath(); ctx.arc(0, 0, 90, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, 38, -0.4, 4.6); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(26, -44); ctx.lineTo(56, -18); ctx.lineTo(14, -16); ctx.closePath(); ctx.fill(); ctx.restore();
    label(ctx, T('reintentar'), W / 2, 1040, 44, '#ffffff');
  }
  if (flow.stage !== 'fin' && st === 'ganado' && s.winT > 0.2) {
    ctx.fillStyle = 'rgba(10,5,50,0.45)'; ctx.fillRect(0, 0, W, H);
    label(ctx, T('ganaste'), W / 2, 420, 80, NEON.gold);
    const stars = s.engine.stars();
    for (let i = 0; i < 3; i++) { const shown = s.winT > 0.5 + i * 0.35 && i < stars; star(ctx, 180 + i * 180, 560 - (i === 1 ? 30 : 0), 62, shown ? NEON.gold : '#3a2f6b'); }
  }
  // ayuda tras 2 derrotas
  if (flow.offerHelp && s.deadT > 0.5) {
    const bh = Math.max(84, minPx);
    const hint: Button = { id: 'hint', x: W / 2 - 190, y: 500, w: 380, h: bh }, cta: Button = { id: 'cta', x: W / 2 - 190, y: 500 + bh + 24, w: 380, h: bh };
    pill(ctx, hint, '#ff8a3d', T('pista'), 40); pill(ctx, cta, '#2ec4b6', T('jugarGratis'), 40, 1);
    btns.push(hint, cta);
  }
  // botón de descarga: pequeño y persistente, abajo-izquierda (lejos del cierre de la red, arriba-derecha)
  if (flow.stage !== 'fin') {
    const sz = Math.max(minPx, 64), m = 14 * u;
    // si no cabe bajo la rejilla (horizontal), se coloca fuera del tablero, en el lateral izquierdo
    const fitsBelow = sz + 2 * m <= H - (OY + RULES.rows * CELL);
    const dl: Button = { id: 'download', x: fitsBelow ? m : -(sz + m), y: H - m - sz, w: sz, h: sz };
    ctx.save(); ctx.translate(dl.x + sz / 2, dl.y + sz / 2);
    ctx.shadowColor = '#2ec4b6'; ctx.shadowBlur = 18; ctx.fillStyle = '#2ec4b6'; ctx.beginPath(); ctx.arc(0, 0, sz / 2, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = sz * 0.1; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(0, -sz * 0.22); ctx.lineTo(0, sz * 0.12); ctx.moveTo(-sz * 0.17, -sz * 0.03); ctx.lineTo(0, sz * 0.14); ctx.lineTo(sz * 0.17, -sz * 0.03); ctx.moveTo(-sz * 0.2, sz * 0.24); ctx.lineTo(sz * 0.2, sz * 0.24); ctx.stroke(); ctx.restore();
    btns.push(dl);
  }
  // pantalla final
  if (flow.stage === 'fin') {
    const a = Math.min(1, flow.endT / 0.4);
    ctx.fillStyle = `rgba(8,4,40,${0.72 * a})`; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = a;
    const ix = W / 2 - 120, iy = 180, isz = 240;
    const gr = ctx.createLinearGradient(ix, iy, ix + isz, iy + isz); gr.addColorStop(0, '#12073a'); gr.addColorStop(1, '#3a0f6b');
    ctx.fillStyle = gr; ctx.strokeStyle = NEON.wall; ctx.shadowColor = NEON.wall; ctx.shadowBlur = 28; ctx.lineWidth = 8; ctx.beginPath(); ctx.roundRect(ix, iy, isz, isz, 56); ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0;
    // icono: gusano en S
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const pts: [number, number][] = [[ix + 56, iy + 176], [ix + 56, iy + 120], [ix + 120, iy + 120], [ix + 184, iy + 120], [ix + 184, iy + 64], [ix + 130, iy + 64]];
    for (let i = pts.length - 2; i >= 0; i--) { ctx.strokeStyle = snakeColor(i, pts.length, false); ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 18; ctx.lineWidth = 36; ctx.beginPath(); ctx.moveTo(pts[i + 1]![0], pts[i + 1]![1]); ctx.lineTo(pts[i]![0], pts[i]![1]); ctx.stroke(); }
    ctx.shadowBlur = 0; glowCircle(ctx, ix + 130, iy + 64, 22, snakeColor(0, 6, false), 22);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ix + 122, iy + 56, 6, 0, 7); ctx.arc(ix + 138, iy + 56, 6, 0, 7); ctx.fill(); ctx.fillStyle = '#10062b'; ctx.beginPath(); ctx.arc(ix + 120, iy + 55, 3, 0, 7); ctx.arc(ix + 136, iy + 55, 3, 0, 7); ctx.fill();
    ctx.shadowColor = NEON.pink; ctx.shadowBlur = 20; label(ctx, T('titulo'), W / 2, 540, 92, NEON.gold); ctx.shadowBlur = 0;
    label(ctx, `${T('puntos')}: ${flow.totalScore}`, W / 2, 620, 46, '#ffffff');
    for (let i = 0; i < 3; i++) star(ctx, 180 + i * 180, 740 - (i === 1 ? 30 : 0), 62 * (1 + 0.08 * Math.sin(time * 4 + i)), i < flow.totalStars ? NEON.gold : '#3a2f6b');
    const cta: Button = { id: 'cta', x: W / 2 - 250, y: 900, w: 500, h: Math.max(150, minPx) };
    pill(ctx, cta, '#2ec4b6', T('jugarGratis'), 60, 1); btns.push(cta);
    ctx.restore();
  }
  flow.buttons = btns;
}
