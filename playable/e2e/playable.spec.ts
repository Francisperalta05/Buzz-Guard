import { test, expect, type Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { mkdirSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url));
const URL = 'file://' + join(here, '../dist/test/index.html');
const SHOTS = join(here, '../../docs/capturas');
mkdirSync(SHOTS, { recursive: true });
type P = [number, number];
const SOL1: P[] = [[200, 840], [360, 690], [520, 840]];
const SOL2: P[] = [[210, 840], [360, 700], [510, 840]];

async function open(page: Page) {
  await page.addInitScript(() => {
    (window as any).__opens = [];
    window.open = ((u: string) => { (window as any).__opens.push(String(u)); return null; }) as any;
  });
  await page.goto(URL);
  await page.waitForFunction(() => !!(window as any).__flow);
}
const toClient = async (page: Page, x: number, y: number) => {
  const r = await page.evaluate(() => { const b = document.getElementById('c')!.getBoundingClientRect(); return { l: b.left, t: b.top, w: b.width, h: b.height }; });
  const s = Math.min(r.w / 720, r.h / 1280);
  return { x: r.l + (r.w - 720 * s) / 2 + x * s, y: r.t + (r.h - 1280 * s) / 2 + y * s };
};
async function drawPath(page: Page, pts: P[]) {
  const c = await Promise.all(pts.map(([x, y]) => toClient(page, x, y)));
  await page.mouse.move(c[0]!.x, c[0]!.y); await page.mouse.down();
  for (let i = 1; i < c.length; i++) await page.mouse.move(c[i]!.x, c[i]!.y, { steps: 25 });
  await page.mouse.up();
}
const flowState = (page: Page) => page.evaluate(() => { const f = (window as any).__flow; return { stage: f.stage, state: f.game?.state.current, losses: f.losses, help: f.offerHelp, paused: f.paused, hint: f.hintOn, hand: f.handOn, ctas: f.ctaClicks }; });
const waitState = (page: Page, s: string) => expect.poll(async () => (await flowState(page)).state, { timeout: 30_000 }).toBe(s);
const opens = (page: Page) => page.evaluate(() => (window as any).__opens as string[]);
const shot = (page: Page, name: string) => page.screenshot({ path: join(SHOTS, name + '.png') });
async function tapButton(page: Page, id: string) {
  const b = await page.evaluate((i) => (window as any).__flow.buttons.find((x: any) => x.id === i), id);
  expect(b, `botón ${id}`).toBeTruthy();
  const p = await toClient(page, b.x + b.w / 2, b.y + b.h / 2);
  await page.mouse.click(p.x, p.y);
}

test('se completa de principio a fin con toques y el CTA solo abre la tienda al tocarlo', async ({ page }) => {
  await open(page);
  await page.waitForTimeout(600);
  expect((await flowState(page)).hand).toBe(true);      // mano tutorial desde el inicio
  await shot(page, '01-inicio-mano');
  await drawPath(page, SOL1);
  await page.waitForTimeout(3500);
  await shot(page, '02-nivel1-mosquitos');
  await waitState(page, 'ganado');
  await page.waitForTimeout(1300);
  await shot(page, '03-nivel1-ganado');
  await expect.poll(async () => (await flowState(page)).stage, { timeout: 10_000 }).toBe(2);
  await page.waitForTimeout(600);
  await shot(page, '04-nivel2-dos-criaderos');
  await drawPath(page, SOL2);
  await waitState(page, 'ganado');
  await expect.poll(async () => (await flowState(page)).stage, { timeout: 10_000 }).toBe('fin');
  await page.waitForTimeout(800);
  expect(await opens(page)).toEqual([]);                // nada se abrió solo
  await shot(page, '05-pantalla-final');
  await tapButton(page, 'cta');
  const o = await opens(page);
  expect(o).toHaveLength(1);
  expect(o[0]).toMatch(/play\.google\.com/);
});

test('2 derrotas ofrecen pista y CTA sin obligar; la pista muestra el trazo', async ({ page }) => {
  await open(page);
  await page.waitForTimeout(500);
  for (let i = 0; i < 2; i++) {
    await drawPath(page, [[300, 1150], [330, 1150], [360, 1150], [400, 1150]]);
    await waitState(page, 'perdido');
    await page.waitForTimeout(700);
    if (i === 0) { await shot(page, '06-derrota'); await page.mouse.click(30, 30); await waitState(page, 'esperando'); }
  }
  const st = await flowState(page);
  expect(st.losses).toBe(2); expect(st.help).toBe(true);
  expect(await opens(page)).toEqual([]);                // sin CTA automático
  await shot(page, '07-derrota-pista-cta');
  await tapButton(page, 'hint');
  await page.waitForTimeout(1200);
  const h = await flowState(page);
  expect(h.state).toBe('esperando'); expect(h.hint).toBe(true);
  await shot(page, '08-pista');
});

test('la mano vuelve tras 5 s sin interactuar', async ({ page }) => {
  await open(page);
  await page.waitForTimeout(400);
  await drawPath(page, [[300, 1150], [315, 1150]]);   // trazo corto: no gasta intento
  await page.waitForTimeout(300);
  expect((await flowState(page)).hand).toBe(false);
  await page.waitForTimeout(5400);
  expect((await flowState(page)).hand).toBe(true);
});

test('vertical y horizontal sin perder el estado; capturas', async ({ page }) => {
  await open(page);
  await page.waitForTimeout(500);
  await drawPath(page, SOL1);
  await page.waitForTimeout(1500);
  const before = await page.evaluate(() => { const g = (window as any).__flow.game; return { t: g.sim.time, mosq: g.sim.mosquitoCount }; });
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(500);
  await shot(page, '09-horizontal');
  const after = await page.evaluate(() => { const f = (window as any).__flow; return { stage: f.stage, state: f.game.state.current, t: f.game.sim.time, mosq: f.game.sim.mosquitoCount }; });
  expect(after.stage).toBe(1); expect(after.state).toBe('simulando');
  expect(after.t).toBeGreaterThanOrEqual(before.t); expect(after.mosq).toBeGreaterThanOrEqual(before.mosq);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  expect((await flowState(page)).stage).toBe(1);
});

test('al ocultarse el anuncio la física se pausa y se reanuda', async ({ page }) => {
  await open(page);
  await page.waitForTimeout(500);
  await drawPath(page, SOL1);
  await page.waitForTimeout(800);
  const hide = (hidden: boolean) => page.evaluate((h) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
  await hide(true);
  const t1 = await page.evaluate(() => (window as any).__flow.game.sim.time);
  await page.waitForTimeout(1200);
  const t2 = await page.evaluate(() => (window as any).__flow.game.sim.time);
  expect(t2).toBeCloseTo(t1, 1);
  expect((await flowState(page)).paused).toBe(true);
  await hide(false);
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => (window as any).__flow.game.sim.time)).toBeGreaterThan(t2 + 0.3);
});

test('multitáctil: un segundo puntero no interfiere con el trazo', async ({ page }) => {
  await open(page);
  await page.waitForTimeout(500);
  const a = await toClient(page, 250, 800), b = await toClient(page, 450, 800);
  await page.mouse.move(a.x, a.y); await page.mouse.down();
  await page.evaluate(([x, y]) => {
    const c = document.getElementById('c')!;
    c.dispatchEvent(new PointerEvent('pointerdown', { clientX: x!, clientY: y!, pointerId: 9, isPrimary: false, bubbles: true }));
    c.dispatchEvent(new PointerEvent('pointermove', { clientX: x! + 40, clientY: y!, pointerId: 9, isPrimary: false, bubbles: true }));
  }, [b.x, b.y]);
  await page.mouse.move(b.x, b.y, { steps: 10 });
  const pts = await page.evaluate(() => (window as any).__flow.game.stroke.points.length);
  expect(pts).toBeGreaterThan(5);
  await page.mouse.up();
  expect((await flowState(page)).state).toBe('simulando');
});
