import { Flow } from './flow';
import { createNetwork, type NetworkName } from './net/adapter';
import { draw, fit } from './render';
import { loadSprites } from './art/loader';
import { makeBackground } from './art/background';
import { Sfx } from './audio';
import { PHYSICS } from './core/headless';

declare const __NETWORK__: NetworkName;
declare global { interface Window { __flow: Flow; __game: Flow['game'] } }

const canvas = document.getElementById('c') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const net = createNetwork(typeof __NETWORK__ === 'string' ? __NETWORK__ : 'test');
const flow = new Flow(net);
const sfx = new Sfx();
window.__flow = flow; // gancho para pruebas e2e

const probe = document.getElementById('safe')!;
const safeTop = () => parseFloat(getComputedStyle(probe).paddingTop) || 0;
let view = fit(canvas, safeTop());

flow.onEvent = (e, n) => {
  switch (e) {
    case 'stroke-start': sfx.strokeStart(); break;
    case 'stroke-end': sfx.strokeStop(); break;
    case 'drop': sfx.drop(); break;
    case 'hit': sfx.hit(); break;
    case 'tick': sfx.tick(); break;
    case 'tick-final': sfx.tick(true); break;
    case 'star': sfx.star((n ?? 1) - 1); break;
    case 'win': sfx.buzzStop(); sfx.win(); navigator.vibrate?.(40); break;
    case 'lose': sfx.buzzStop(); sfx.lose(); navigator.vibrate?.([30, 40, 30]); break;
    case 'retry': break;
  }
};

let activePointer: number | null = null;
const toWorld = (e: PointerEvent) => {
  const r = canvas.getBoundingClientRect(), k = canvas.width / r.width;
  return { x: ((e.clientX - r.left) * k - view.ox) / view.scale, y: ((e.clientY - r.top) * k - view.oy) / view.scale };
};

canvas.addEventListener('pointerdown', (e) => {
  if (activePointer !== null || !e.isPrimary) return; // un solo puntero
  activePointer = e.pointerId;
  canvas.setPointerCapture(e.pointerId);
  sfx.unlock(); // el audio nace con el primer toque
  const consumed = flow.pointerDown(toWorld(e));
  if (consumed) { activePointer = null; canvas.releasePointerCapture(e.pointerId); }
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== activePointer) return;
  const evs = e.getCoalescedEvents?.() ?? [];
  for (const c of evs.length ? evs : [e]) flow.pointerMove(toWorld(c));
  sfx.strokeUpdate(flow.game.inkLeft);
});
const end = (e: PointerEvent, cancel: boolean) => {
  if (e.pointerId !== activePointer) return;
  activePointer = null;
  if (cancel) flow.cancel(); else flow.pointerUp();
};
canvas.addEventListener('pointerup', (e) => end(e, false));
canvas.addEventListener('pointercancel', (e) => end(e, true));
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

let last = performance.now();
net.onVisibility((visible) => { flow.paused = !visible; sfx.setActive(visible); last = performance.now(); });
window.addEventListener('resize', () => { view = fit(canvas, safeTop()); });

const [sprites] = await Promise.all([loadSprites()]);
const bg = makeBackground(PHYSICS.mundo.ancho, PHYSICS.mundo.alto);

function frame(now: number) {
  const dt = flow.paused ? 0 : (now - last) / 1000; last = now;
  view = fit(canvas, safeTop());
  flow.update(dt);
  const gm = flow.game;
  window.__game = gm;
  sfx.buzzUpdate(flow.stage !== 'fin' && gm.state.current === 'simulando' ? gm.sim.nearest : Infinity);
  draw(ctx, canvas, view, flow, sprites, bg);
  requestAnimationFrame(frame);
}
net.ready(() => requestAnimationFrame(frame));
