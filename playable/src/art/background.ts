import { makeRng } from '../core/rng';

/** Patio caribeño de noche, sin luz. Se dibuja una sola vez en un canvas. */
export function makeBackground(W: number, H: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const rng = makeRng(7);
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0d1240'); sky.addColorStop(0.55, '#3a1f78'); sky.addColorStop(1, '#5a2a86');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  // estrellas
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `rgba(255,255,255,${0.35 + rng() * 0.6})`;
    const r = 1 + rng() * 2.2; g.beginPath(); g.arc(rng() * W, rng() * H * 0.5, r, 0, 7); g.fill();
  }
  // luna
  const mg = g.createRadialGradient(570, 170, 10, 570, 170, 150);
  mg.addColorStop(0, 'rgba(255,244,190,0.55)'); mg.addColorStop(1, 'rgba(255,244,190,0)');
  g.fillStyle = mg; g.fillRect(400, 0, 320, 340);
  g.fillStyle = '#fff4be'; g.strokeStyle = '#20123a'; g.lineWidth = 6;
  g.beginPath(); g.arc(570, 170, 58, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#f0dc96'; g.beginPath(); g.arc(552, 158, 12, 0, 7); g.fill(); g.beginPath(); g.arc(588, 188, 8, 0, 7); g.fill();
  // casa apagada al fondo
  g.fillStyle = '#2a1856'; g.strokeStyle = '#20123a'; g.lineWidth = 6;
  g.beginPath(); g.moveTo(60, 700); g.lineTo(60, 540); g.lineTo(180, 470); g.lineTo(300, 540); g.lineTo(300, 700); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#3d2a78'; g.fillRect(110, 580, 50, 60); g.fillRect(200, 580, 50, 60);
  // palmeras
  const palm = (x: number, base: number, h: number, flip: number) => {
    g.strokeStyle = '#20123a'; g.lineWidth = 22; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, base); g.quadraticCurveTo(x + flip * 40, base - h / 2, x + flip * 20, base - h); g.stroke();
    g.strokeStyle = '#17163f'; g.lineWidth = 12;
    g.beginPath(); g.moveTo(x, base); g.quadraticCurveTo(x + flip * 40, base - h / 2, x + flip * 20, base - h); g.stroke();
    const tx = x + flip * 20, ty = base - h;
    g.fillStyle = '#1b3b52'; g.strokeStyle = '#20123a'; g.lineWidth = 5;
    for (let i = -3; i <= 3; i++) {
      g.beginPath(); g.moveTo(tx, ty);
      g.quadraticCurveTo(tx + i * 38, ty - 50 + Math.abs(i) * 14, tx + i * 62, ty + 20 + Math.abs(i) * 18);
      g.quadraticCurveTo(tx + i * 34, ty - 10 + Math.abs(i) * 8, tx, ty); g.fill(); g.stroke();
    }
  };
  palm(660, 1000, 520, -1); palm(40, 1000, 400, 1);
  // luces de cuerda apagadas
  g.strokeStyle = '#20123a'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(0, 300); g.quadraticCurveTo(360, 400, 720, 300); g.stroke();
  for (let i = 1; i < 9; i++) {
    const t = i / 9, x = t * 720, y = 300 * (1 - t) * (1 - t) + 2 * 400 * t * (1 - t) + 300 * t * t;
    g.fillStyle = '#5b4a8a'; g.strokeStyle = '#20123a'; g.lineWidth = 3;
    g.beginPath(); g.arc(x, y + 10, 8, 0, 7); g.fill(); g.stroke();
  }
  // suelo del patio
  g.fillStyle = '#7a4b2a'; g.fillRect(0, 1010, W, H - 1010);
  g.strokeStyle = '#20123a'; g.lineWidth = 5;
  for (let y = 1010; y < H; y += 54) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 1010, W, H - 1010);
  // viñeta
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(8,4,30,0.55)');
  g.fillStyle = v; g.fillRect(0, 0, W, H);
  return c;
}
