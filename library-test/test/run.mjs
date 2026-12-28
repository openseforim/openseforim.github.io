// The test of the library search, in Chrome on GitHub: every question of test/queries*.json, on a slowed connection, against the right passages of test/truth.py.
//   node test/run.mjs            from the project folder, after build_index.py and truth.py. Writes results.json and results.md
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import { chromium } from 'playwright-core';

const truth = JSON.parse(fs.readFileSync('test/truth.json', 'utf8'));
const qs = fs.readdirSync('test').filter(f => /^queries.*\.json$/.test(f)).sort().flatMap(f => JSON.parse(fs.readFileSync('test/' + f, 'utf8')).queries.map(q => ({ ...q, set: f })));
let sent = 0, asked = 0;
const TYPES = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html' };
const server = http.createServer((q, r) => {
  const p = 'site' + decodeURIComponent(q.url.split('?')[0]);
  if (!fs.existsSync(p) || !fs.statSync(p).isFile()) { r.writeHead(404); return r.end(); }
  const body = zlib.gzipSync(fs.readFileSync(p));
  sent += body.length; asked++;
  r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'text/plain', 'content-encoding': 'gzip' }); r.end(body);
}).listen(8080);
fs.writeFileSync('site/blank.html', '<!doctype html><meta charset="utf-8"><title>x</title>');
const browser = await chromium.launch({ channel: 'chrome' }), results = [];
for (const q of qs) {
  const ctx = await browser.newContext(), page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
  await page.goto('http://localhost:8080/blank.html');
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 100, downloadThroughput: 5e6 / 8, uploadThroughput: 1e6 / 8 });
  sent = asked = 0;
  const r = await page.evaluate(async q => {
    const t = performance.now(), { openLibrary } = await import('/library.js');
    const L = await openLibrary('/index/'), x = await L.search(q), hits = x.list.concat(x.some), top = await L.read(hits.slice(0, 10));
    window.__all = async () => (await L.read(hits.slice(0, 6000))).map(y => y.href.slice(1));
    return { ms: Math.round(performance.now() - t), total: hits.length, side: x.side, top: top.map(y => y.href.slice(1)) };
  }, q.q);
  const kb = Math.round(sent / 1024), req = asked;
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  const all = await page.evaluate(() => window.__all()), T = new Set(truth[q.id]), S = new Set(all);
  results.push({ set: q.set, id: q.id, q: q.q, kind: q.kind, right: T.size, total: r.total, side: r.side, ms: r.ms, kb, req, top10: r.top.filter(x => T.has(x)).length,
    shown: r.top.length, found: all.filter(x => T.has(x)).length, looked: all.length, missed: [...T].filter(x => !S.has(x)).slice(0, 4), wrong: r.top.filter(x => !T.has(x)).slice(0, 4) });
  await ctx.close();
}
await browser.close(); server.close(); fs.unlinkSync('site/blank.html');
fs.writeFileSync('results.json', JSON.stringify(results, null, 1));
const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1], pc = (a, b) => (b ? Math.round(100 * a / b) + '%' : '-'), out = [];
for (const s of [...new Set(results.map(r => r.set))]) {
  const r = results.filter(x => x.set === s), a = r.filter(x => x.right);
  out.push(`## ${s}: ${r.length} questions`, '', `right in the first ten ${pc(a.reduce((n, x) => n + x.top10, 0), a.reduce((n, x) => n + Math.min(10, x.right), 0))}; found, mean ${pc(a.reduce((n, x) => n + x.found / x.right, 0), a.length)}; `
    + `KB median ${med(r.map(x => x.kb))}, largest ${Math.max(...r.map(x => x.kb))}; ms median ${med(r.map(x => x.ms))}, slowest ${Math.max(...r.map(x => x.ms))}; requests median ${med(r.map(x => x.req))}`, '',
    '| question | kind | right | top 10 | found/total | KB | ms |', '|---|---|---|---|---|---|---|',
    ...r.map(x => `| ${x.q} | ${x.kind} | ${x.right} | ${x.top10}/${x.shown} | ${x.found}/${x.total} | ${x.kb} | ${x.ms} |`), '');
}
fs.writeFileSync('results.md', out.join('\n') + '\n');
console.log(out.join('\n'));
process.exit(0);
