import { Flow } from './flow';
import { draw, fit } from './render';
import { Sfx } from './audio';
import { createNetwork, type NetworkName } from './net/adapter';
import { botDir } from './engine/bot';
import type { Dir } from './engine/types';

declare const __NETWORK__: NetworkName;
declare global { interface Window { __flow: Flow; __botDir: () => Dir } }

const canvas = document.getElementById('c') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const net = createNetwork(typeof __NETWORK__ === 'string' ? __NETWORK__ : 'test');
const flow = new Flow(net);
const sfx = new Sfx();
window.__flow = flow;
window.__botDir = () => botDir(flow.game.engine); // gancho para pruebas e2e

const probe = document.getElementById('safe')!;
const safeTop = () => parseFloat(getComputedStyle(probe).paddingTop) || 0;
let view = fit(canvas, safeTop());

flow.onEvent = (e) => {
  switch (e.t) {
    case 'eat': e.golden ? sfx.golden() : sfx.eat(e.combo); break;
    case 'poison': sfx.poison(); break;
    case 'power': sfx.power(); break;
    case 'shield': sfx.shield(); break;
    case 'portal': sfx.portal(); break;
    case 'die': sfx.die(); navigator.vibrate?.([30, 40, 30]); break;
    case 'win': sfx.win(); navigator.vibrate?.(40); break;
    case 'star': sfx.star(e.n - 1); break;
    case 'turn': sfx.turn(); break;
    default: break;
  }
};

const toWorld = (e: PointerEvent) => {
  const r = canvas.getBoundingClientRect(), k = canvas.width / r.width;
  return { x: ((e.clientX - r.left) * k - view.ox) / view.scale, y: ((e.clientY - r.top) * k - view.oy) / view.scale };
};

// entrada: un solo puntero, deslizamientos encadenables en un mismo gesto
const SWIPE_PX = 22;
let activePointer: number | null = null;
let ox = 0, oy = 0;
canvas.addEventListener('pointerdown', (e) => {
  if (activePointer !== null || !e.isPrimary) return;
  activePointer = e.pointerId;
  canvas.setPointerCapture(e.pointerId);
  sfx.unlock(); // el audio nace con el primer toque
  const p = toWorld(e);
  if (flow.pointerDown(p.x, p.y)) { activePointer = null; canvas.releasePointerCapture(e.pointerId); return; }
  ox = e.clientX; oy = e.clientY;
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== activePointer) return;
  const dx = e.clientX - ox, dy = e.clientY - oy;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_PX) return;
  flow.swipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'E' : 'W') : (dy > 0 ? 'S' : 'N'));
  ox = e.clientX; oy = e.clientY;
});
const end = (e: PointerEvent) => { if (e.pointerId === activePointer) activePointer = null; };
canvas.addEventListener('pointerup', end);
canvas.addEventListener('pointercancel', end);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
const KEYS: Record<string, Dir> = { ArrowUp: 'N', ArrowDown: 'S', ArrowLeft: 'W', ArrowRight: 'E', w: 'N', s: 'S', a: 'W', d: 'E' };
window.addEventListener('keydown', (e) => { const d = KEYS[e.key]; if (d) { sfx.unlock(); flow.swipe(d); e.preventDefault(); } });

let last = performance.now();
net.onVisibility((visible) => { flow.paused = !visible; flow.game.paused = !visible; sfx.setActive(visible); last = performance.now(); });
window.addEventListener('resize', () => { view = fit(canvas, safeTop()); });

function frame(now: number) {
  const dt = flow.paused ? 0 : (now - last) / 1000; last = now;
  view = fit(canvas, safeTop());
  flow.update(dt);
  draw(ctx, canvas, view, flow, null);
  requestAnimationFrame(frame);
}
net.ready(() => requestAnimationFrame(frame));
