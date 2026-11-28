import stores from '../../../shared/stores.json';

/** Red publicitaria seleccionada en build (`__NETWORK__`). */
export type NetworkName = 'applovin' | 'unity' | 'meta' | 'google' | 'tiktok' | 'mintegral' | 'test';

export interface AdNetwork {
  readonly name: NetworkName;
  /** Avisa de que el anuncio puede empezar; `start` se llama cuando es visible/seguro. */
  ready(start: () => void): void;
  /** `cb(false)` al ocultarse el anuncio, `cb(true)` al volver. */
  onVisibility(cb: (visible: boolean) => void): void;
  /** Abre la tienda. SOLO debe llamarse desde un toque del usuario en el CTA. */
  openStore(): void;
  /** Notifica el fin del anuncio (pantalla final visible). */
  gameEnd(): void;
}

export function storeUrl(): string {
  const ios = typeof navigator !== 'undefined' && /iPad|iPhone|iPod/.test(navigator.userAgent);
  return ios ? stores.ios : stores.android;
}

type Win = Window & Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const w = (): Win => window as unknown as Win;

function docVisibility(cb: (v: boolean) => void): void {
  document.addEventListener('visibilitychange', () => cb(!document.hidden));
}

/** AppLovin y Unity: MRAID. Unity exige esperar `viewableChange` antes de empezar. */
function mraidAdapter(name: 'applovin' | 'unity'): AdNetwork {
  const mraid = () => w()['mraid'];
  return {
    name,
    ready(start) {
      const m = mraid();
      if (!m) { start(); return; } // sin SDK (vista previa)
      const go = () => {
        if (name === 'unity' && typeof m.isViewable === 'function' && !m.isViewable()) {
          const h = (v: boolean) => { if (v) { m.removeEventListener('viewableChange', h); start(); } };
          m.addEventListener('viewableChange', h);
        } else start();
      };
      if (m.getState?.() === 'loading') {
        const h = () => { m.removeEventListener('ready', h); go(); };
        m.addEventListener('ready', h);
      } else go();
    },
    onVisibility(cb) {
      docVisibility(cb);
      mraid()?.addEventListener?.('viewableChange', (v: boolean) => cb(!!v));
    },
    openStore() { const m = mraid(); if (m) m.open(storeUrl()); else window.open(storeUrl(), '_blank'); },
    gameEnd() { /* MRAID no define evento de fin */ },
  };
}

const metaAdapter: AdNetwork = {
  name: 'meta',
  ready(start) { start(); },
  onVisibility: docVisibility,
  openStore() { const f = w()['FbPlayableAd']; if (f) f.onCTAClick(); else window.open(storeUrl(), '_blank'); },
  gameEnd() { /* sin API de fin */ },
};

const googleAdapter: AdNetwork = {
  name: 'google',
  ready(start) { start(); },
  onVisibility: docVisibility,
  openStore() { const e = w()['ExitApi']; if (e) e.exit(); else window.open(storeUrl(), '_blank'); },
  gameEnd() { /* sin API de fin */ },
};

const tiktokAdapter: AdNetwork = {
  name: 'tiktok',
  ready(start) { start(); },
  onVisibility: docVisibility,
  openStore() { const f = w()['openAppStore']; if (typeof f === 'function') f(); else window.open(storeUrl(), '_blank'); },
  gameEnd() { /* sin API de fin */ },
};

const mintegralAdapter: AdNetwork = {
  name: 'mintegral',
  ready(start) { w()['gameReady']?.(); start(); },
  onVisibility: docVisibility,
  openStore() { const f = w()['install']; if (typeof f === 'function') f(); else window.open(storeUrl(), '_blank'); },
  gameEnd() { w()['gameEnd']?.(); },
};

const testAdapter: AdNetwork = {
  name: 'test',
  ready(start) { start(); },
  onVisibility: docVisibility,
  openStore() { window.open(storeUrl(), '_blank'); },
  gameEnd() { /* sin red */ },
};

export function createNetwork(name: NetworkName): AdNetwork {
  switch (name) {
    case 'applovin': case 'unity': return mraidAdapter(name);
    case 'meta': return metaAdapter;
    case 'google': return googleAdapter;
    case 'tiktok': return tiktokAdapter;
    case 'mintegral': return mintegralAdapter;
    default: return testAdapter;
  }
}
