# Requisitos por red publicitaria

Verificado el **2026-11-27** mediante búsqueda web (resúmenes de resultados; no se abrieron todas las páginas completas). Estado: ✅ confirmado en fuente oficial · ⚠️ conflicto o fuente no oficial · ❓ no confirmado. **Antes de subir cualquier anuncio, revalidar con el validador oficial de cada red.**

| Red | Formato | Peso | CTA / API | Otros requisitos | Estado | Fuentes |
|-----|---------|------|-----------|------------------|--------|---------|
| AppLovin | 1 HTML autocontenido, sin ZIP | ≤ 5 MB | `mraid.open(url)`; esperar `ready` / `getState()` | MRAID 2.0; vertical y horizontal; sin botón de cierre propio; sin peticiones externas | ✅ peso, MRAID, orientación, cierre · ⚠️ nota de AppLovin: `mraid.open` solo para click trackers y MRAID en rewarded requiere contactar al representante | [Best practices](https://support.applovin.com/en/growth/promoting-your-apps/creatives/best-practices-and-guidelines), [ORTB creative types](https://support.applovin.com/en/max/demand-partners/demand-side-platforms/applovin-ortb-specification/creative-types) |
| Unity Ads | `index.html` único minificado, assets inline | < 5 MB | `mraid.open`, solo tras interacción | MRAID 3.0 (lo inyecta el webview); esperar `viewableChange`; Android 5+/iOS 13+; sin red; sin expand/resize/cierre propio | ✅ (docs actuales; las antiguas dicen MRAID 2.0) | [Playable specifications](https://docs.unity.com/en-us/grow/acquire/creatives/playable/specifications) |
| Meta | HTML único o ZIP | HTML ≤ 2 MB; ZIP ≤ 5 MB, ≤ 100 archivos | `FbPlayableAd.onCTAClick()` (proteger con `if (window.FbPlayableAd)`) | No debe concatenarse el script para la herramienta de vista previa (foro) | ✅ peso y CTA · ⚠️ nota de foro sin confirmar | [Meta playable ads](https://developers.facebook.com/docs/app-ads/formats/playable-ad) |
| Google Ads (App) | ZIP | ⚠️ 5 MB / 512 archivos (página playable) vs 1 MB / 40 archivos (página HTML5 antigua) | `ExitApi.exit()`; cargar `exitapi.js` en `<head>` | Sin el script Google añade su propio botón; validador HTML5 oficial | ⚠️ conflicto. Se apunta a **1 MB** como objetivo conservador hasta confirmar | [HTML5/Playable para App campaigns](https://support.google.com/google-ads/answer/9981650?hl=en-AUI), [About HTML5 for App campaigns](https://support.google.com/google-ads/answer/7584219?hl=en) |
| TikTok / Pangle | ZIP con `index.html` en raíz y `config.json` (orientación) | < 5 MB comprimido (guía Pangle); ⚠️ tercero dice 3 MB | `window.openAppStore()`; SDK de playable antes del JS propio | Sin redirecciones JS ni peticiones HTTP | ✅ API y estructura · ⚠️ peso (oficial 5 MB; apuntar a < 3 MB) | [Playable ads](https://ads.tiktok.com/resources/help/article/playable-ads), [Pangle guide](https://ads.tiktok.com/help/article/how-to-create-tiktok-pangle-playable-ads), [Luna (3.º)](https://docs.lunalabs.io/docs/playable/ad-networks/tiktok) |
| Mintegral | HTML único o ZIP (ZIP, carpeta y HTML con el mismo nombre) | ≤ 5 MB (fuente de terceros) | ❓ `window.install()` no confirmado; `gameReady`/`gameEnd` según guía de Mintegral | Debe invocar `gameEnd`; sin MRAID | ⚠️ solo fuentes de terceros; la guía oficial no se pudo leer | [Mintegral playable guide](https://helpcenter.mintegral.com/en/docs/playable-ad-guide), [Luna (3.º)](https://docs.lunalabs.io/docs/playable/ad-networks/mintegral) |
| Web de pruebas | HTML | – | `window.open` | Solo desarrollo | n/a | – |

## Decisión de peso
Objetivo común: **< 1 MB por build** (cumple el mínimo más estricto, Google 1 MB, y el pedido de < 2 MB de Meta). Si al terminar el arte se supera, se relajará por red y se anotará.

## Pendiente de confirmar antes de publicar
- Google: límite real de peso (1 MB vs 5 MB).
- Mintegral: API exacta de CTA (`window.install`) y flujo `gameReady`/`gameEnd` en la guía oficial.
- AppLovin: si `mraid.open` para CTA de tienda está habilitado en la cuenta.
- Orientación, audio y reglas de autoplay por red: no verificados individualmente.

## Implementación (fase 5)
- Adaptadores en `playable/src/net/adapter.ts`; la red se fija en build (`NETWORK=<red>`).
- ⚠️ Google: el `<script>` de `exitapi.js` (`https://tpc.googlesyndication.com/pagead/gadgets/html5/api/exitapi.js`) se escribió de memoria; la documentación consultada solo dice «cargarlo en `<head>`». Confirmar la URL antes de subir.
- ⚠️ TikTok: la URL del SDK de playable y los valores de `config.json` no están confirmados; el adaptador usa `window.openAppStore` si existe y, si no, `window.open`.
- ⚠️ Mintegral: `window.install` y `gameReady`/`gameEnd` no verificados en la guía oficial.
- Unity: se espera `viewableChange` antes de empezar; la tienda solo se abre desde un toque en el CTA o en el botón de descarga.
- Verificador: `npm run verify:builds` (peso < 1 MB, sin URLs ni recursos externos, sin `fetch`/XHR/`localStorage`, CTA correcta por red, contenido de los ZIP).
