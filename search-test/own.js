/* The search in our own split index (build_own.py). Steps: the words as typed, then without prefixes and endings, then
   without ו and י. A phrase (two words or more) is checked in the text; the passages that have the words side by side
   come first. const s = await ownSearch('/own/'); const r = await s.search('מים חיים', 10); */
export async function ownSearch(base, get = u => fetch(u).then(r => r.json())) {
  const FIN = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' }, cache = {};
  const load = u => (cache[u] = cache[u] || get(base + u));
  const meta = await load('meta.json');
  const norm = t => t.normalize('NFD').replace(/[\u05be-]/g, ' ').replace(/\p{Mn}/gu, '').replace(/["'’‘ʼʾʿ`׳״“”]/g, '').toLowerCase().replace(/ς/g, 'σ').replace(/\s+/g, ' ').trim();
  const fin = w => w.replace(/[ךםןףץ]/g, c => FIN[c]);
  const isHe = w => /^[א-ת]/.test(w);
  const stem = w => {
    for (const [a, b] of [['ies', 'y'], ['sses', 'ss'], ['ing', ''], ['ed', ''], ['es', 'e'], ['s', '']])
      if (w.endsWith(a) && w.length - a.length >= 4 && !w.endsWith('ss')) return w.slice(0, -a.length) + b;
    return w;
  };
  const at = (list, k) => { let a = 0, b = list.length; while (a < b) { const m = (a + b) >> 1; if (list[m] <= k) a = m + 1; else b = m; } return a - 1; };
  const cmpKey = k => k;
  async function posting(key) {
    const i = at(meta.w, cmpKey(key));
    if (i < 0) return [];
    const v = (await load('w/' + String(i).padStart(4, '0') + '.json'))[key];
    if (!v) return [];
    let n = 0;
    return v.map(x => (n += x));
  }
  const unit = async n => { const i = at(meta.t, n); return (await load('t/' + String(i).padStart(4, '0') + '.json'))[n - meta.t[i]]; };
  const both = lists => lists.reduce((a, b) => { const s = new Set(b); return a.filter(x => s.has(x)); });
  // does the text have the words side by side? each word may have prefixes (Hebrew) or an ending (English)
  function near(text, words) {
    const t = norm(text).match(/[\p{L}\p{N}]+/gu) || [];
    const same = (a, b, k) => {
      if (!isHe(b)) return a === b || stem(a) === stem(b);
      a = fin(a); b = fin(b);
      const sk = x => x[0] + x.slice(1).replace(/[וי]/g, '');
      if (a === b || sk(a) === sk(b)) return true;
      const r = a.replace(/^[ושהכלבמ]{1,3}/, m => (a.length - b.length > 0 ? a.slice(0, a.length - b.length).replace(/[ושהכלבמ]/g, '') : m));
      return k === 0 && (r === b || (a.endsWith(b) && /^[ושהכלבמ]{1,3}$/.test(a.slice(0, a.length - b.length))) || [1, 2, 3].some(n => /^[ושהכלבמ]+$/.test(a.slice(0, n)) && sk(a.slice(n) || ' ') === sk(b)));
    };
    for (let i = 0; i + words.length <= t.length; i++) if (words.every((w, k) => same(t[i + k], w, k))) return true;
    return false;
  }
  return {
    meta,
    async search(q, show = 10, phraseMax = 400) {
      const words = norm(q).match(/[\p{L}\p{N}]+/gu) || [];
      if (!words.length) return { total: 0, hits: [] };
      const w0 = words.map(w => (isHe(w) ? fin(w) : w));
      const steps = [
        ['exact', w0],
        ['form', w0.map(w => '~' + (isHe(w) ? w : stem(w)))],
        ['spelling', w0.map(w => (isHe(w) ? '=' + w[0] + w.slice(1).replace(/[וי]/g, '') : '~' + stem(w)))]
      ];
      const seen = new Map();
      for (const [name, ks] of steps) {
        if (name === 'spelling' && !w0.some(isHe)) continue;
        const l = both(await Promise.all(ks.map(posting)));
        for (const n of l) if (!seen.has(n)) seen.set(n, name);
      }
      let list = [...seen];
      if (words.length > 1) {   // a phrase: side by side first; the others follow as "all words"
        const head = list.slice(0, phraseMax), ok = [], rest = [];
        await Promise.all(head.map(async x => { const u = await unit(x[0]); (near(u[2], words) || near(u[3], words) ? ok : rest).push(x); }));
        const o = new Map(list.map((x, i) => [x[0], i]));
        const by = (a, b) => o.get(a[0]) - o.get(b[0]);
        list = ok.sort(by).map(x => [x[0], 'phrase']).concat(rest.sort(by).map(x => [x[0], 'all words']), list.slice(phraseMax).map(x => [x[0], 'all words']));
      }
      const id = async n => { const u = await unit(n); let w = 0; while (w + 1 < meta.works.length && meta.works[w + 1][1] <= n) w++; return meta.works[w][0] + '/' + meta.pages[u[0]][0] + '#' + u[1]; };
      const hits = await Promise.all(list.slice(0, show).map(async x => { const u = await unit(x[0]); return { id: await id(x[0]), step: x[1], en: u[2], src: u[3] }; }));
      return { total: list.length, phrase: list.filter(x => x[1] === 'phrase').length, hits, all: list, id };
    }
  };
}
