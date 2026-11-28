import { PHYSICS } from './core/headless';
import type { Flow, Button } from './flow';
import { handPose } from './flow';
import type { Sprites } from './art/loader';
import texts from '../../shared/texts.json';

const { ancho: W, alto: H } = PHYSICS.mundo;
const OUT = '#20123a';
type Lang = keyof typeof texts;
export const LANG: Lang = (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('es')) ? 'es' : 'en';
const T = (k: string): string => (texts[LANG] as Record<string, string>)[k] ?? k;

export interface View { scale: number; ox: number; oy: number; safeTop: number; /** unidades de mundo por px CSS */ u: number }

export function fit(canvas: HTMLCanvasElement, safeTopPx = 0): View {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = canvas.clientWidth, ch = canvas.clientHeight;
  if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
  }
  const scale = Math.min(canvas.width / W, canvas.height / H);
  return { scale, ox: (canvas.width - W * scale) / 2, oy: (canvas.height - H * scale) / 2, safeTop: (safeTopPx * dpr) / scale, u: dpr / scale };
}

const rot = (ctx: CanvasRenderingContext2D, x: number, y: number, a: number, f: () => void) => {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); f(); ctx.restore();
};

function plank(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = '#c98a4b'; ctx.strokeStyle = OUT; ctx.lineWidth = 6; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, Math.min(10, h / 2)); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e3a964'; ctx.fillRect(-w / 2 + 8, -h / 2 + 4, w - 16, Math.max(3, h * 0.25));
}

function hazard(ctx: CanvasRenderingContext2D, t: string, x: number, y: number, w: number, h: number, time: number): void {
  ctx.lineWidth = 5; ctx.strokeStyle = OUT; ctx.lineJoin = 'round';
  if (t === 'agua') {
    ctx.fillStyle = '#2f9bff'; ctx.beginPath(); ctx.moveTo(x - w / 2, y + h / 2); ctx.lineTo(x - w / 2, y - h / 2 + 8);
    for (let i = 0; i <= 12; i++) ctx.lineTo(x - w / 2 + (w * i) / 12, y - h / 2 + 8 + Math.sin(time * 3 + i) * 5);
    ctx.lineTo(x + w / 2, y + h / 2); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (t === 'fogata') {
    for (const [dx, c, s] of [[-0.25, '#ff6b35', 0.8], [0.25, '#ff6b35', 0.7], [0, '#ffb83d', 1]] as const) {
      const fx = x + dx * w, flick = 1 + Math.sin(time * 9 + dx * 9) * 0.08;
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(fx - w * 0.2 * s, y + h / 2); ctx.quadraticCurveTo(fx - w * 0.22 * s, y, fx, y - (h / 2) * s * flick);
      ctx.quadraticCurveTo(fx + w * 0.22 * s, y, fx + w * 0.2 * s, y + h / 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#3fbf6a'; ctx.beginPath(); ctx.roundRect(x - w * 0.18, y - h / 2, w * 0.36, h, 14); ctx.fill(); ctx.stroke();
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.roundRect(s < 0 ? x - w * 0.46 : x + w * 0.14, y - h * 0.1, w * 0.32, h * 0.18, 9); ctx.fill(); ctx.stroke(); }
  }
}

export function draw(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, v: View, flow: Flow, spr: Sprites, bg: CanvasImageSource): void {
  const g = flow.game;
  const time = performance.now() / 1000;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b1030'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  // relleno de los laterales en horizontal: fondo "cover" oscurecido
  const cover = Math.max(canvas.width / W, canvas.height / H);
  if (canvas.width > W * v.scale + 2 || canvas.height > H * v.scale + 2) {
    ctx.drawImage(bg, (canvas.width - W * cover) / 2, (canvas.height - H * cover) / 2, W * cover, H * cover);
    ctx.fillStyle = 'rgba(8,4,30,0.6)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.setTransform(v.scale, 0, 0, v.scale, v.ox, v.oy);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();

  const snap = g.sim.snapshot(g.state.current === 'simulando' ? g.alpha : 0);
  const s = g.state.current;
  // cámara: sacudida y zoom al personaje al perder
  if (g.shake > 0) ctx.translate(Math.sin(time * 50) * 8 * g.shake, Math.cos(time * 43) * 8 * g.shake);
  if (s === 'perdido') {
    const k = 1 + 0.45 * Math.min(1, g.resultT / 0.5);
    ctx.translate(snap.char.x, snap.char.y); ctx.scale(k, k); ctx.translate(-snap.char.x, -snap.char.y);
  }
  ctx.drawImage(bg, 0, 0, W, H);
  if (flow.stage === 'fin') { ctx.restore(); drawUi(ctx, v, flow, spr, time); return; } // pantalla final: solo fondo y tarjeta

  for (const o of snap.obstacles) rot(ctx, o.x, o.y, o.a, () => plank(ctx, o.w, o.h));
  for (const h of g.level.peligros) hazard(ctx, h.tipo, h.x, h.y, h.ancho, h.alto, time);
  for (const c of g.level.criaderos) ctx.drawImage(spr.criadero!, c.x - 38, c.y - 38, 76, 76);

  // personaje (respira dormido, tiembla asustado)
  const mood = g.mood, c = snap.char;
  const breath = mood === 'dormido' ? Math.sin(time * 2) * 0.03 : 0;
  const trem = mood === 'asustado' ? Math.sin(time * 60) * 2 : 0;
  ctx.save(); ctx.translate(c.x + trem, c.y + 14); ctx.scale(1 + breath * 0.4, 1 + breath);
  ctx.drawImage(spr[`personaje_${mood}`]!, -105, -88, 210, 126); ctx.restore();
  if (mood === 'dormido') {
    ctx.fillStyle = '#fff'; ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      const ph = (time * 0.7 + i / 3) % 1;
      ctx.globalAlpha = 1 - ph; ctx.font = `bold ${22 + i * 8}px sans-serif`;
      ctx.strokeText('Z', c.x - 40 + ph * 40, c.y - 70 - ph * 70); ctx.fillText('Z', c.x - 40 + ph * 40, c.y - 70 - ph * 70);
    }
    ctx.globalAlpha = 1;
  }

  // línea (brillo)
  const stroke = s === 'dibujando' ? g.stroke.points : snap.line;
  if (stroke.length > 1) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(stroke[0]!.x, stroke[0]!.y); for (const p of stroke) ctx.lineTo(p.x, p.y);
    ctx.strokeStyle = OUT; ctx.lineWidth = PHYSICS.linea.ancho + 8; ctx.stroke();
    ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 22; ctx.strokeStyle = '#ffd93b'; ctx.lineWidth = PHYSICS.linea.ancho; ctx.stroke();
    ctx.shadowBlur = 0; ctx.strokeStyle = '#fff6b0'; ctx.lineWidth = 4; ctx.stroke();
  }

  // mosquitos: alas animadas, miran al personaje
  const SC = 1.3;
  ctx.globalAlpha = s === 'ganado' ? Math.max(0, 1 - g.resultT * 2) : 1; // al ganar, los mosquitos se esfuman
  for (const m of snap.mosquitoes) {
    const face = Math.sign(c.x - m.x) || 1;
    ctx.save(); ctx.translate(m.x, m.y); ctx.scale(face * (1 + 0.3 * m.squash), 1 - 0.3 * m.squash);
    const flap = Math.sin(time * 50 + m.x) * 0.55;
    for (const k of [-1, 1]) {
      ctx.save(); ctx.translate(-2, -10); ctx.rotate(-0.9 + k * flap * 0.5 - (k > 0 ? 0.3 : 0)); ctx.drawImage(spr.mosquito_ala!, -4, -12, 40 * SC, 24 * SC); ctx.restore();
    }
    ctx.drawImage(spr.mosquito!, -34 * SC, -34 * SC, 72 * SC, 64 * SC);
    ctx.restore();
  }
  ctx.globalAlpha = 1;

  // partículas y confeti
  ctx.fillStyle = '#ffe066';
  for (const p of g.particles) { ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.fillRect(p.x - 3, p.y - 3, 6, 6); }
  ctx.globalAlpha = 1;
  for (const f of g.confetti) { ctx.fillStyle = f.color; rot(ctx, f.x, f.y, f.rot, () => ctx.fillRect(-f.size / 2, -f.size / 4, f.size, f.size / 2)); }
  ctx.restore();

  // ---- HUD ----
  const top = 40 + v.safeTop;
  const ink = g.inkLeft;
  ctx.lineWidth = 5; ctx.strokeStyle = OUT; ctx.fillStyle = '#20123a99';
  ctx.beginPath(); ctx.roundRect(40, top, 640, 34, 17); ctx.fill(); ctx.stroke();
  ctx.fillStyle = ink > 0.5 ? '#ffd93b' : ink > 0.2 ? '#ff9a3b' : '#ff4b3b';
  if (ink > 0.01) { ctx.beginPath(); ctx.roundRect(46, top + 6, 628 * ink, 22, 11); ctx.fill(); }
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  if (s === 'esperando' || s === 'dibujando') {
    ctx.font = 'bold 30px sans-serif'; ctx.strokeStyle = OUT; ctx.lineWidth = 6;
    ctx.strokeText(T('dibujaAqui'), W / 2, top + 90); ctx.fillText(T('dibujaAqui'), W / 2, top + 90);
  }
  // cuenta regresiva grande (últimos 3 s) con número, no solo color
  if (s === 'simulando' && g.timeLeft <= 3 && g.timeLeft > 0) {
    const n = Math.ceil(g.timeLeft), pulse = 1 + 0.25 * (n - g.timeLeft);
    ctx.save(); ctx.translate(W / 2, 380); ctx.scale(pulse, pulse);
    ctx.font = 'bold 220px sans-serif'; ctx.lineWidth = 14; ctx.strokeStyle = OUT; ctx.globalAlpha = 0.85;
    ctx.fillStyle = '#ffd93b'; ctx.strokeText(String(n), 0, 70); ctx.fillText(String(n), 0, 70); ctx.restore();
  } else if (s === 'simulando') {
    ctx.font = 'bold 40px sans-serif'; ctx.strokeStyle = OUT; ctx.lineWidth = 7;
    ctx.strokeText(g.timeLeft.toFixed(1), W / 2, top + 90); ctx.fillText(g.timeLeft.toFixed(1), W / 2, top + 90);
  }

  if (s === 'ganado' || s === 'perdido') {
    ctx.fillStyle = s === 'ganado' ? 'rgba(20,10,60,0.35)' : 'rgba(60,0,20,0.35)'; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 10; ctx.strokeStyle = OUT;
    ctx.font = 'bold 76px sans-serif'; ctx.fillStyle = s === 'ganado' ? '#ffd93b' : '#ff7a8a';
    const label = T(s === 'ganado' ? 'ganaste' : 'perdiste');
    ctx.strokeText(label, W / 2, 360); ctx.fillText(label, W / 2, 360);
    if (s === 'ganado') {
      for (let i = 0; i < 3; i++) {
        const shown = i < g.starsShown, age = Math.min(1, (g.resultT - 0.5 - i * 0.45) / 0.25), sc = shown ? 1 + 0.5 * (1 - age) : 1;
        star(ctx, 180 + i * 180, 520 - (i === 1 ? 30 : 0), 62 * sc, shown ? '#ffd93b' : '#4a3a7a');
      }
    }
    // botón grande de reintentar (redondo, con icono y texto)
    if (s === 'perdido' || g.showRetryOnWin) {
    const by = 1060, a = Math.min(1, g.resultT / 0.4);
    ctx.save(); ctx.translate(W / 2, by); ctx.scale(0.6 + 0.4 * a, 0.6 + 0.4 * a);
    ctx.fillStyle = '#2ec4b6'; ctx.strokeStyle = OUT; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(0, 0, 100, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, 44, -0.4, 4.6); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(30, -50); ctx.lineTo(62, -22); ctx.lineTo(18, -20); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.font = 'bold 44px sans-serif'; ctx.fillStyle = '#fff'; ctx.strokeStyle = OUT; ctx.lineWidth = 8;
    ctx.strokeText(T('reintentar'), W / 2, by + 150); ctx.fillText(T('reintentar'), W / 2, by + 150);
    }
  }
  drawUi(ctx, v, flow, spr, time);
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fillStyle = color; ctx.strokeStyle = OUT; ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.stroke(); ctx.fill();
}

const pill = (ctx: CanvasRenderingContext2D, b: Button, fill: string, label: string, size: number, pulse = 0): void => {
  const k = 1 + pulse * Math.sin(performance.now() / 220) * 0.04;
  ctx.save(); ctx.translate(b.x + b.w / 2, b.y + b.h / 2); ctx.scale(k, k);
  ctx.fillStyle = fill; ctx.strokeStyle = OUT; ctx.lineWidth = 8; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.roundRect(-b.w / 2, -b.h / 2, b.w, b.h, b.h / 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = `bold ${size}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.strokeStyle = OUT; ctx.lineWidth = 7; ctx.strokeText(label, 0, 3); ctx.fillText(label, 0, 3);
  ctx.restore(); ctx.textBaseline = 'alphabetic';
};

function hand(ctx: CanvasRenderingContext2D, x: number, y: number, down: boolean, alpha: number): void {
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y); ctx.rotate(-0.35); ctx.scale(down ? 1.3 : 1.45, down ? 1.3 : 1.45);
  ctx.fillStyle = '#ffe0c2'; ctx.strokeStyle = OUT; ctx.lineWidth = 6; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.roundRect(-13, 0, 26, 70, 13); ctx.fill(); ctx.stroke();            // dedo índice
  ctx.beginPath(); ctx.roundRect(-34, 42, 68, 56, 22); ctx.fill(); ctx.stroke();           // palma
  ctx.beginPath(); ctx.ellipse(-38, 62, 12, 22, 0.5, 0, 7); ctx.fill(); ctx.stroke();      // pulgar
  ctx.restore();
}

function drawUi(ctx: CanvasRenderingContext2D, v: View, flow: Flow, spr: Sprites, time: number): void {
  const g = flow.game, s = g.state.current, u = v.u;
  const btns: Button[] = [];
  const minPx = 56 * u; // objetivo táctil ≥ 48 px CSS
  // mano tutorial (inicio, 5 s sin interactuar, o pista)
  if (flow.stage !== 'fin' && flow.handOn && s === 'esperando') {
    const path = flow.handPath, hp = handPose(path, flow.handT);
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash([2, 22]); ctx.lineWidth = 12; ctx.strokeStyle = '#ffe066'; ctx.globalAlpha = 0.9 * hp.alpha;
    ctx.beginPath(); ctx.moveTo(path[0]![0], path[0]![1]);
    let acc = 0; const lens = path.map((q, i) => (i ? Math.hypot(q[0] - path[i - 1]![0], q[1] - path[i - 1]![1]) : 0));
    const total = lens.reduce((a, b) => a + b, 0), want = hp.progress * total;
    for (let i = 1; i < path.length; i++) {
      const l = lens[i]!; if (acc + l <= want) { ctx.lineTo(path[i]![0], path[i]![1]); acc += l; }
      else { const k = (want - acc) / l; ctx.lineTo(path[i - 1]![0] + (path[i]![0] - path[i - 1]![0]) * k, path[i - 1]![1] + (path[i]![1] - path[i - 1]![1]) * k); break; }
    }
    ctx.stroke(); ctx.restore();
    hand(ctx, hp.x, hp.y, hp.down, hp.alpha);
    if (flow.hintOn) {
      ctx.fillStyle = '#fff'; ctx.strokeStyle = OUT; ctx.lineWidth = 7; ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center';
      ctx.strokeText(T(g.level.pista), W / 2, 220 + v.safeTop); ctx.fillText(T(g.level.pista), W / 2, 220 + v.safeTop);
    }
  }
  // ayuda tras 2 derrotas: pista y CTA, sin obligar
  if (flow.offerHelp && g.resultT > 0.5) {
    const bh = Math.max(84, minPx);
    const hint: Button = { id: 'hint', x: W / 2 - 190, y: 500, w: 380, h: bh };
    const cta: Button = { id: 'cta', x: W / 2 - 190, y: 500 + bh + 24, w: 380, h: bh };
    pill(ctx, hint, '#ff8a3d', T('pista'), 40); pill(ctx, cta, '#2ec4b6', T('jugarGratis'), 40, 1);
    btns.push(hint, cta);
  }
  // descarga pequeña y persistente: abajo-izquierda, lejos del trazo y del cierre de la red (arriba-derecha)
  if (flow.stage !== 'fin' && s !== 'dibujando') {
    const sz = Math.max(minPx, 64), m = 14 * u;
    const dl: Button = { id: 'download', x: m, y: H - m - sz, w: sz, h: sz };
    ctx.save(); ctx.translate(dl.x + sz / 2, dl.y + sz / 2);
    ctx.fillStyle = '#2ec4b6'; ctx.strokeStyle = OUT; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, sz / 2, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = sz * 0.1; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(0, -sz * 0.22); ctx.lineTo(0, sz * 0.12); ctx.moveTo(-sz * 0.17, -sz * 0.03); ctx.lineTo(0, sz * 0.14); ctx.lineTo(sz * 0.17, -sz * 0.03);
    ctx.moveTo(-sz * 0.2, sz * 0.24); ctx.lineTo(sz * 0.2, sz * 0.24); ctx.stroke(); ctx.restore();
    btns.push(dl);
  }
  // pantalla final
  if (flow.stage === 'fin') {
    const a = Math.min(1, flow.endT / 0.4);
    ctx.fillStyle = `rgba(14,8,50,${0.62 * a})`; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center';
    // icono de la app
    const ix = W / 2 - 120, iy = 190, isz = 240;
    const gr = ctx.createLinearGradient(ix, iy, ix, iy + isz); gr.addColorStop(0, '#5a2a86'); gr.addColorStop(1, '#ff8a3d');
    ctx.fillStyle = gr; ctx.strokeStyle = OUT; ctx.lineWidth = 10; ctx.beginPath(); ctx.roundRect(ix, iy, isz, isz, 56); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.roundRect(ix, iy, isz, isz, 56); ctx.clip();
    ctx.drawImage(spr.personaje_feliz!, ix - 30, iy + 40, 300, 180); ctx.restore();
    ctx.fillStyle = '#ffd93b'; ctx.strokeStyle = OUT; ctx.lineWidth = 12; ctx.lineJoin = 'round'; ctx.font = 'bold 96px sans-serif';
    ctx.strokeText(T('titulo'), W / 2, 540); ctx.fillText(T('titulo'), W / 2, 540);
    for (let i = 0; i < 3; i++) star(ctx, 180 + i * 180, 680 - (i === 1 ? 30 : 0), 62 * (1 + 0.08 * Math.sin(time * 4 + i)), i < flow.totalStars ? '#ffd93b' : '#4a3a7a');
    const bh = Math.max(150, minPx);
    const cta: Button = { id: 'cta', x: W / 2 - 250, y: 860, w: 500, h: bh };
    pill(ctx, cta, '#2ec4b6', T('jugarGratis'), 60, 1);
    btns.push(cta);
    ctx.restore();
  }
  flow.buttons = btns;
}
