// Runs on GitHub: builds two Pagefind indexes, then asks every question of each method in Chrome. Results: results.json, results.md
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import * as pagefind from 'pagefind';
import { chromium } from 'playwright-core';

const WORKS = ['tahkemoni', 'weiss', 'maagal-tov', 'arukh', 'krauss-lehnwoerter'];
const qs = JSON.parse(fs.readFileSync('queries.json', 'utf8')).queries, truth = JSON.parse(fs.readFileSync('truth.json', 'utf8'));
const norm = t => t.normalize('NFD').replace(/[\u05be-]/g, ' ').replace(/\p{Mn}/gu, '').replace(/["'’‘ʼʾʿ`׳״“”]/g, '').replace(/ς/g, 'σ');

// ---- Pagefind: "pf-raw" gets the text as it is; "pf-prep" gets it without points, dots and apostrophes (and so does the question)
async function build(name, prep) {
  const t = Date.now(), { index } = await pagefind.createIndex({ forceLanguage: 'en' });
  let n = 0;
  for (const w of WORKS) {
    const d = JSON.parse(fs.readFileSync(`data/${w}.json`, 'utf8'));
    for (const u of d.u) {
      const c = (u[2] + ' \n ' + u[3]).trim();
      if (!c) continue;
      const r = await index.addCustomRecord({ url: `/${w}/${d.ch[u[0]][0]}#${u[1]}`, content: prep ? norm(c) : c, language: 'en', meta: { title: d.ch[u[0]][1] }, filters: { work: [w] } });
      if (r.errors && r.errors.length) throw new Error(r.errors.join());
      n++;
    }
  }
  await index.writeFiles({ outputPath: name });
  let bytes = 0, files = 0;
  for (const f of fs.readdirSync(name, { recursive: true })) { const s = fs.statSync(path.join(name, f)); if (s.isFile()) { bytes += s.size; files++; } }
  console.log(name, n, 'records', files, 'files', (bytes / 1e6).toFixed(1), 'MB', ((Date.now() - t) / 1000).toFixed(0), 's');
  return { records: n, files, mb: +(bytes / 1e6).toFixed(1), seconds: Math.round((Date.now() - t) / 1000) };
}
const size = { 'pf-raw': await build('pf-raw', false), 'pf-prep': await build('pf-prep', true) };
await pagefind.close();
let b = 0, f = 0;
for (const x of fs.readdirSync('own', { recursive: true })) { const p = path.join('own', x); if (fs.statSync(p).isFile()) { b += zlib.gzipSync(fs.readFileSync(p)).length; f++; } }
size.own = { files: f, mb: +(b / 1e6).toFixed(1) };

// ---- a server that packs JSON and JS as GitHub Pages does, and counts what it sends
let sent = 0, asked = 0;
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.html': 'text/html', '.wasm': 'application/wasm' };
const server = http.createServer((q, r) => {
  const p = '.' + decodeURIComponent(q.url.split('?')[0]);
  if (!fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  let body = fs.readFileSync(p);
  const h = { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' };
  if (/\.(js|mjs|json|html)$/.test(p)) { body = zlib.gzipSync(body); h['content-encoding'] = 'gzip'; }
  if (!p.endsWith('blank.html')) { sent += body.length; asked++; }
  r.writeHead(200, h); r.end(body);
}).listen(8080);
fs.writeFileSync('blank.html', '<!doctype html><meta charset="utf-8"><title>x</title>');

const browser = await chromium.launch({ channel: 'chrome' });
const results = [];
for (const m of ['own', 'pf-raw', 'pf-prep']) for (const q of qs) {
  const ctx = await browser.newContext(), page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
  await page.goto('http://localhost:8080/blank.html');
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 100, downloadThroughput: 5e6 / 8, uploadThroughput: 1e6 / 8 });
  sent = asked = 0;
  const text = m === 'pf-prep' ? norm(q.q) : q.q;
  const r = await page.evaluate(async ([m, text]) => {
    const t = performance.now();
    if (m === 'own') {
      const { ownSearch } = await import('/own.js');
      const s = await ownSearch('/own/'), x = await s.search(text, 10);
      window.__all = async () => Promise.all(x.all.slice(0, 1000).map(y => s.id(y[0])));
      return { ms: performance.now() - t, total: x.total, top: x.hits.map(h => h.id) };
    }
    const pf = await import(`/${m}/pagefind.js`);
    await pf.options({ basePath: `/${m}/`, baseUrl: '/' });
    await pf.init();
    const x = await pf.search(text), d = await Promise.all(x.results.slice(0, 10).map(y => y.data()));
    window.__all = async () => (await Promise.all(x.results.slice(0, 1000).map(y => y.data()))).map(y => y.raw_url || y.url);
    return { ms: performance.now() - t, total: x.results.length, top: d.map(y => y.raw_url || y.url) };
  }, [m, text]);
  const kb = Math.round(sent / 1024), req = asked;
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  const all = (await page.evaluate(() => window.__all())).map(x => x.replace(/^\//, '')), T = new Set(truth[q.id]), top = r.top.map(x => x.replace(/^\//, ''));
  results.push({ m, id: q.id, q: q.q, kind: q.kind, right: T.size, total: r.total, ms: Math.round(r.ms), kb, req,
    top10: top.filter(x => T.has(x)).length, shown: top.length, found: all.filter(x => T.has(x)).length, looked: all.length,
    wrong: all.filter(x => !T.has(x)).slice(0, 5), missed: [...T].filter(x => !all.includes(x)).slice(0, 5) });
  await ctx.close();
}
await browser.close(); server.close();
fs.writeFileSync('results.json', JSON.stringify({ size, results }, null, 1));
const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1], out = ['| | own | pf-raw | pf-prep |', '|---|---|---|---|'];
for (const [k, fn] of [['median KB', x => med(x.map(y => y.kb))], ['largest KB', x => Math.max(...x.map(y => y.kb))], ['median requests', x => med(x.map(y => y.req))], ['median ms', x => med(x.map(y => y.ms))], ['slowest ms', x => Math.max(...x.map(y => y.ms))]])
  out.push(`| ${k} | ` + ['own', 'pf-raw', 'pf-prep'].map(m => fn(results.filter(y => y.m === m))).join(' | ') + ' |');
out.push('', '| question | kind | right | own: top 10, found/total | pf-raw | pf-prep |', '|---|---|---|---|---|---|');
for (const q of qs) out.push(`| ${q.q} | ${q.kind} | ${truth[q.id].length} | ` + ['own', 'pf-raw', 'pf-prep'].map(m => { const y = results.find(z => z.m === m && z.id === q.id); return `${y.top10}/${y.shown}, ${y.found}/${y.total}`; }).join(' | ') + ' |');
fs.writeFileSync('results.md', JSON.stringify(size) + '\n\n' + out.join('\n') + '\n');
console.log(fs.readFileSync('results.md', 'utf8'));
process.exit(0);
