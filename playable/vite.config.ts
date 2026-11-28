import { defineConfig, type Plugin } from 'vite';

const network = process.env['NETWORK'] ?? 'test';

/** Deja un único HTML autocontenido: JS en línea, sin archivos aparte. */
function inlineAll(): Plugin {
  return {
    name: 'inline-all',
    enforce: 'post',
    generateBundle(_o, bundle) {
      const html = bundle['index.html'];
      if (!html || html.type !== 'asset') return;
      let src = String(html.source);
      for (const [file, chunk] of Object.entries(bundle)) {
        if (chunk.type !== 'chunk') continue;
        const code = chunk.code.replace(/<\/script/gi, '<\\/script');
        src = src.replace(new RegExp(`<script[^>]*src="[^"]*${file.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}"[^>]*></script>`), () => `<script type="module">${code}</script>`);
        delete bundle[file];
      }
      html.source = src;
    },
  };
}

/** Google exige cargar su exitapi.js (único script externo permitido). */
function googleExit(): Plugin {
  return {
    name: 'google-exitapi',
    transformIndexHtml: () => network === 'google'
      ? [{ tag: 'script', attrs: { src: 'https://tpc.googlesyndication.com/pagead/gadgets/html5/api/exitapi.js' }, injectTo: 'head-prepend' }]
      : [],
  };
}

export default defineConfig({
  base: './',
  define: { __NETWORK__: JSON.stringify(network) },
  plugins: [googleExit(), inlineAll()],
  server: { fs: { allow: ['..'] } },
  build: { target: 'es2022', outDir: `dist/${network}`, emptyOutDir: true, assetsInlineLimit: 100_000_000, cssCodeSplit: false, modulePreload: false },
});
