import { Game } from './game';
import { draw, fit } from './render';

const canvas = document.getElementById('c') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const game = new Game();
let view = fit(canvas);
declare global { interface Window { __game: Game } }
window.__game = game; // gancho para pruebas e2e

let activePointer: number | null = null;
const toWorld = (e: PointerEvent) => {
  const r = canvas.getBoundingClientRect(), k = canvas.width / r.width;
  return { x: ((e.clientX - r.left) * k - view.ox) / view.scale, y: ((e.clientY - r.top) * k - view.oy) / view.scale };
};

canvas.addEventListener('pointerdown', (e) => {
  if (activePointer !== null) return; // un solo puntero; ignora multitáctil
  if (!e.isPrimary) return;
  activePointer = e.pointerId;
  canvas.setPointerCapture(e.pointerId);
  game.pointerDown(toWorld(e));
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== activePointer) return;
  const evs = e.getCoalescedEvents?.() ?? [];
  for (const c of evs.length ? evs : [e]) game.pointerMove(toWorld(c));
});
const end = (e: PointerEvent, cancel: boolean) => {
  if (e.pointerId !== activePointer) return;
  activePointer = null;
  if (cancel) game.discard(); else game.pointerUp();
};
canvas.addEventListener('pointerup', (e) => end(e, false));
canvas.addEventListener('pointercancel', (e) => end(e, true));
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

document.addEventListener('visibilitychange', () => { game.paused = document.hidden; last = performance.now(); });
window.addEventListener('resize', () => { view = fit(canvas); });

let last = performance.now();
function frame(now: number) {
  const dt = (now - last) / 1000; last = now;
  view = fit(canvas);
  game.update(dt);
  draw(ctx, canvas, view, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
