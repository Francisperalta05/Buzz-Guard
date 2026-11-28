import { SPRITES } from './sprites';

export type Sprites = Record<string, CanvasImageSource>;

/** Rasteriza cada SVG a un canvas (2x) para dibujarlo rápido. */
export async function loadSprites(): Promise<Sprites> {
  const out: Sprites = {};
  await Promise.all(Object.entries(SPRITES).map(([name, svg]) => new Promise<void>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = 2, c = document.createElement('canvas');
      c.width = img.naturalWidth * k; c.height = img.naturalHeight * k;
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      out[name] = c; resolve();
    };
    img.onerror = () => reject(new Error(`sprite ${name}`));
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  })));
  return out;
}
