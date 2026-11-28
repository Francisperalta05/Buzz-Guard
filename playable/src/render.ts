import { PHYSICS } from './core/headless';
import type { Game } from './game';

const { ancho: W, alto: H } = PHYSICS.mundo;

export interface View { scale: number; ox: number; oy: number }

export function fit(canvas: HTMLCanvasElement): View {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = canvas.clientWidth, ch = canvas.clientHeight;
  if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
  }
  const scale = Math.min(canvas.width / W, canvas.height / H);
  return { scale, ox: (canvas.width - W * scale) / 2, oy: (canvas.height - H * scale) / 2 };
}

export function draw(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, v: View, g: Game): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b1030'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(v.scale, 0, 0, v.scale, v.ox, v.oy);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  if (g.shake > 0) ctx.translate(Math.sin(performance.now() / 20) * 8 * g.shake, Math.cos(performance.now() / 17) * 8 * g.shake);
  ctx.fillStyle = '#1c2250'; ctx.fillRect(0, 0, W, H);

  const snap = g.sim.snapshot(g.state.current === 'simulando' ? g.alpha : 0);
  // criaderos
  for (const c of g.level.criaderos) {
    ctx.fillStyle = '#5a3a6a'; ctx.beginPath(); ctx.arc(c.x, c.y, PHYSICS.criadero.radio, 0, 7); ctx.fill();
  }
  // obstáculos
  ctx.fillStyle = '#777';
  for (const o of snap.obstacles) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.a); ctx.fillRect(-o.w / 2, -o.h / 2, o.w, o.h); ctx.restore();
  }
  // peligros
  ctx.fillStyle = '#a33';
  for (const h of g.level.peligros) ctx.fillRect(h.x - h.ancho / 2, h.y - h.alto / 2, h.ancho, h.alto);
  // personaje
  ctx.fillStyle = g.state.current === 'perdido' ? '#d66' : '#c9a35a';
  ctx.save(); ctx.translate(snap.char.x, snap.char.y); ctx.fillRect(-snap.char.w / 2, -snap.char.h / 2, snap.char.w, snap.char.h); ctx.restore();
  // línea
  const stroke = g.state.current === 'dibujando' ? g.stroke.points : snap.line;
  if (stroke.length > 1) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = PHYSICS.linea.ancho; ctx.strokeStyle = '#ffd93b'; ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.moveTo(stroke[0]!.x, stroke[0]!.y);
    for (const p of stroke) ctx.lineTo(p.x, p.y);
    ctx.stroke(); ctx.shadowBlur = 0;
  }
  // mosquitos
  ctx.fillStyle = '#222';
  for (const m of snap.mosquitoes) {
    const sq = m.squash; // squash al golpear la línea
    ctx.beginPath(); ctx.ellipse(m.x, m.y, PHYSICS.mosquito.radio * (1 + 0.35 * sq), PHYSICS.mosquito.radio * (1 - 0.3 * sq), 0, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#ffe066';
  for (const p of g.particles) { ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.fillRect(p.x - 3, p.y - 3, 6, 6); }
  ctx.globalAlpha = 1;
  ctx.restore();

  // HUD
  const ink = g.inkLeft;
  ctx.fillStyle = '#000a'; ctx.fillRect(40, 40, 640, 30);
  ctx.fillStyle = ink > 0.5 ? '#ffd93b' : ink > 0.2 ? '#ff9a3b' : '#ff4b3b'; ctx.fillRect(44, 44, 632 * ink, 22);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 36px sans-serif'; ctx.textAlign = 'center';
  const s = g.state.current;
  if (s === 'simulando' || s === 'ganado') ctx.fillText(g.timeLeft.toFixed(1) + ' s', W / 2, 120);
  if (s === 'ganado') { ctx.font = 'bold 64px sans-serif'; ctx.fillText('★'.repeat(g.stars) + '☆'.repeat(3 - g.stars), W / 2, 640); }
  if (s === 'perdido') { ctx.font = 'bold 64px sans-serif'; ctx.fillText('↻', W / 2, 640); }
  if (s === 'ganado' || s === 'perdido') { ctx.font = 'bold 32px sans-serif'; ctx.fillText('Toca para reintentar', W / 2, 720); }
}
