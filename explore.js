/*
 * explorador-portal — captura de traza para generar casos de prueba
 * --------------------------------------------------------------------
 * Abre un portal en el Chrome ya instalado y captura:
 *   - network.har   -> TODAS las peticiones (URLs, headers, payloads, respuestas)
 *   - trace.zip     -> snapshots del DOM en cada paso + screenshots
 *   - paginas/*.html-> el HTML crudo de cada pagina visitada
 *
 * Uso:
 *   node explore.js <URL> manual   -> abre Chrome, navegas TU, captura en 2o plano
 *   node explore.js <URL> auto     -> recorre solo (mismo dominio, GET, profundidad 2)
 *
 * NO modifica datos: en modo auto solo navega (GET), no envia formularios.
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const url = process.argv[2];
const mode = (process.argv[3] || 'manual').toLowerCase();

if (!url) {
  console.error('\n  Uso: node explore.js <URL> [manual|auto]\n');
  process.exit(1);
}

// Carpeta de salida con fecha/hora
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const outDir = path.join(__dirname, `captura-${stamp}`);
const htmlDir = path.join(outDir, 'paginas');
fs.mkdirSync(htmlDir, { recursive: true });

const harPath = path.join(outDir, 'network.har');
const tracePath = path.join(outDir, 'trace.zip');

let pageCount = 0;

function dumpHtml(page) {
  page.on('load', async () => {
    try {
      const html = await page.content();
      const n = String(++pageCount).padStart(3, '0');
      const safe = (page.url() || 'pagina').replace(/[^a-z0-9]+/gi, '_').slice(0, 80);
      fs.writeFileSync(path.join(htmlDir, `${n}_${safe}.html`), html);
      console.log(`  [html] ${page.url()}`);
    } catch (_) {}
  });
}

async function main() {
  console.log(`\n  Carpeta de salida: ${outDir}`);
  console.log(`  Modo: ${mode}\n`);

  // channel: 'chrome' -> usa el Chrome instalado, NO descarga navegadores
  const browser = await chromium.launch({ headless: false, channel: 'chrome' });
  const context = await browser.newContext({
    recordHar: { path: harPath, content: 'embed' },
    ignoreHTTPSErrors: true,
  });
  await context.tracing.start({ snapshots: true, screenshots: true, sources: true });

  context.on('page', dumpHtml);
  const page = await context.newPage();
  dumpHtml(page);

  await page.goto(url, { waitUntil: 'domcontentloaded' }).catch(() => {});

  if (mode === 'auto') {
    await crawl(context, page, url);
  } else {
    console.log('  >>> Navega los flujos que quieras capturar.');
    console.log('  >>> Cuando termines, vuelve a esta ventana y presiona ENTER.\n');
    await waitForEnter();
  }

  console.log('\n  Guardando captura...');
  await context.tracing.stop({ path: tracePath });
  await context.close(); // <- esto escribe el HAR
  await browser.close();

  console.log(`\n  LISTO. Revisa la carpeta:\n  ${outDir}`);
  console.log(`\n  Para ver el trace:  npx playwright show-trace "${tracePath}"\n`);
}

// Crawler simple: mismo dominio, profundidad 2, solo GET
async function crawl(context, page, startUrl) {
  const origin = new URL(startUrl).origin;
  const seen = new Set([startUrl]);
  let frontier = [startUrl];

  for (let depth = 0; depth < 2; depth++) {
    const next = [];
    for (const link of frontier) {
      try {
        await page.goto(link, { waitUntil: 'domcontentloaded', timeout: 20000 });
        await page.waitForTimeout(800);
        const hrefs = await page.$$eval('a[href]', as => as.map(a => a.href));
        for (const h of hrefs) {
          if (h.startsWith(origin) && !seen.has(h) && !h.includes('#')) {
            seen.add(h);
            next.push(h);
          }
        }
      } catch (_) {}
    }
    frontier = next.slice(0, 30); // tope por nivel para no dispararse
  }
}

function waitForEnter() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(res => rl.question('', () => { rl.close(); res(); }));
}

main().catch(err => { console.error(err); process.exit(1); });
