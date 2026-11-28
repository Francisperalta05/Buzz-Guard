import { test, expect, type Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { mkdirSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url));
const URL = 'file://' + join(here, '../dist/test/index.html');
const SHOTS = join(here, '../../docs/capturas');
mkdirSync(SHOTS, { recursive: true });
type Dir = 'N' | 'E' | 'S' | 'W';

async function open(page: Page) {
  await page.addInitScript(() => {
    (window as any).__opens = [];
    window.open = ((u: string) => { (window as any).__opens.push(String(u)); return null; }) as any;
  });
  await page.goto(URL);
  await page.waitForFunction(() => !!(window as any).__flow);
}
const canvasRect = (page: Page) => page.evaluate(() => { const b = document.getElementById('c')!.getBoundingClientRect(); return { l: b.left, t: b.top, w: b.width, h: b.height }; });
const toClient = async (page: Page, x: number, y: number) => {
  const r = await canvasRect(page); const s = Math.min(r.w / 720, r.h / 1280);
  return { x: r.l + (r.w - 720 * s) / 2 + x * s, y: r.t + (r.h - 1280 * s) / 2 + y * s };
};
/** Deslizamiento real con el ratón/puntero. */
async function swipe(page: Page, d: Dir) {
  const c = await toClient(page, 360, 700);
  const v = { N: [0, -60], S: [0, 60], E: [60, 0], W: [-60, 0] }[d];
  await page.mouse.move(c.x, c.y); await page.mouse.down();
  await page.mouse.move(c.x + v[0], c.y + v[1], { steps: 4 });
  await page.mouse.up();
}
const st = (page: Page) => page.evaluate(() => { const f = (window as any).__flow; const g = f.game; return { stage: f.stage, status: g.status, started: g.started, dir: g.engine.dir, queue: g.engine.queue.length, eaten: g.engine.eaten, score: g.engine.score, losses: f.losses, help: f.offerHelp, hand: f.handOn, paused: f.paused, hint: f.handT }; });
const opens = (page: Page) => page.evaluate(() => (window as any).__opens as string[]);
const shot = (page: Page, name: string) => page.screenshot({ path: join(SHOTS, name + '.png') });
async function tapButton(page: Page, id: string) {
  const b = await page.evaluate((i) => (window as any).__flow.buttons.find((x: any) => x.id === i), id);
  expect(b, `botón ${id}`).toBeTruthy();
  const p = await toClient(page, b.x + b.w / 2, b.y + b.h / 2);
  await page.mouse.click(p.x, p.y);
}

/** Juega con deslizamientos reales siguiendo al bot hasta que se cumpla `until`. */
async function playUntil(page: Page, until: (s: Awaited<ReturnType<typeof st>>) => boolean, ms = 80_000, onTick?: (s: Awaited<ReturnType<typeof st>>) => Promise<void>) {
  const t0 = Date.now();
  for (;;) {
    const s = await st(page);
    if (until(s)) return s;
    if (Date.now() - t0 > ms) throw new Error('tiempo agotado: ' + JSON.stringify(s));
    if (s.stage !== 'fin' && s.status === 'jugando') {
      const d: Dir = await page.evaluate(() => (window as any).__botDir());
      if (!s.started || d !== s.dir) await swipe(page, d);
    }
    if (onTick) await onTick(s);
    await page.waitForTimeout(30);
  }
}

test('se completa de principio a fin con deslizamientos y el CTA solo abre la tienda al tocarlo', async ({ page }) => {
  await open(page);
  await page.waitForTimeout(500);
  expect((await st(page)).hand).toBe(true);        // mano tutorial desde el inicio
  expect((await st(page)).started).toBe(false);     // la partida espera al primer deslizamiento
  await shot(page, '01-inicio-mano');
  let shots = 0;
  await playUntil(page, (s) => s.stage === 2, 60_000, async (s) => {
    if (shots === 0 && s.eaten >= 2) { await shot(page, '02-nivel1-jugando'); shots++; }
  });
  await page.waitForTimeout(400);
  await shot(page, '03-nivel2-portales');
  await playUntil(page, (s) => s.stage === 'fin', 80_000);
  await page.waitForTimeout(900);
  expect(await opens(page)).toEqual([]);            // nada se abrió solo
  await shot(page, '04-pantalla-final');
  await tapButton(page, 'cta');
  const o = await opens(page);
  expect(o).toHaveLength(1);
  expect(o[0]).toMatch(/play\.google\.com/);
});

test('2 derrotas ofrecen pista y CTA sin obligar; la pista reinicia con la mano', async ({ page }) => {
  await open(page);
  await page.waitForTimeout(400);
  for (let i = 0; i < 2; i++) {
    await swipe(page, 'N');                          // directo al borde: muere
    await expect.poll(async () => (await st(page)).status, { timeout: 15_000 }).toBe('muerto');
    await page.waitForTimeout(700);
    if (i === 0) { await shot(page, '05-derrota'); await page.mouse.click(30, 30); await expect.poll(async () => (await st(page)).status).toBe('jugando'); }
  }
  const s = await st(page);
  expect(s.losses).toBe(2); expect(s.help).toBe(true);
  expect(await opens(page)).toEqual([]);
  await shot(page, '06-derrota-pista-cta');
  await tapButton(page, 'hint');
  await page.waitForTimeout(900);
  const h = await st(page);
  expect(h.status).toBe('jugando'); expect(h.hand).toBe(true); expect(h.started).toBe(false);
  await shot(page, '07-pista');
});

test('la mano vuelve tras 5 s sin interactuar', async ({ page }) => {
  await open(page);
  await page.waitForTimeout(300);
  await swipe(page, 'N');
  await expect.poll(async () => (await st(page)).status, { timeout: 15_000 }).toBe('muerto');
  await page.waitForTimeout(500);
  await page.mouse.click(30, 30);                    // reintentar
  await expect.poll(async () => (await st(page)).status).toBe('jugando');
  expect((await st(page)).hand).toBe(false);
  await page.waitForTimeout(5400);
  expect((await st(page)).hand).toBe(true);
});

test('vertical y horizontal sin perder el estado; capturas', async ({ page }) => {
  await open(page);
  await page.waitForTimeout(400);
  await swipe(page, 'E');
  await page.waitForTimeout(700);
  const before = await st(page);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(400);
  await shot(page, '08-horizontal');
  const after = await st(page);
  expect(after.stage).toBe(1); expect(after.started).toBe(true);
  expect(after.score).toBeGreaterThanOrEqual(before.score);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  expect((await st(page)).stage).toBe(1);
});

test('al ocultarse el anuncio el juego se pausa y se reanuda', async ({ page }) => {
  await open(page);
  await page.waitForTimeout(300);
  await swipe(page, 'E');
  await page.waitForTimeout(400);
  const hide = (hidden: boolean) => page.evaluate((h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); }, hidden);
  const tickOf = () => page.evaluate(() => (window as any).__flow.game.engine.tick_);
  await hide(true);
  const t1 = await tickOf();
  await page.waitForTimeout(900);
  expect(await tickOf()).toBe(t1);
  expect((await st(page)).paused).toBe(true);
  await hide(false);
  await page.waitForTimeout(700);
  expect(await tickOf()).toBeGreaterThan(t1);
});

test('multitáctil: un segundo puntero y las teclas no rompen la entrada', async ({ page }) => {
  await open(page);
  await page.waitForTimeout(300);
  const a = await toClient(page, 360, 700);
  await page.mouse.move(a.x, a.y); await page.mouse.down();
  await page.evaluate(([x, y]) => {
    const c = document.getElementById('c')!;
    c.dispatchEvent(new PointerEvent('pointerdown', { clientX: x!, clientY: y!, pointerId: 9, isPrimary: false, bubbles: true }));
    c.dispatchEvent(new PointerEvent('pointermove', { clientX: x! + 90, clientY: y!, pointerId: 9, isPrimary: false, bubbles: true }));
  }, [a.x, a.y]);
  expect((await st(page)).started).toBe(false);      // el segundo puntero no arrancó nada
  await page.mouse.move(a.x + 60, a.y, { steps: 4 });
  expect((await st(page)).started).toBe(true);       // el primario sí
  await page.mouse.up();
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(250);
  expect((await st(page)).dir).toMatch(/^[NSEW]$/);
});
