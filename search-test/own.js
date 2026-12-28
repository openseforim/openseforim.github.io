/* The search in our own split index (build_own.py). Steps: the words as typed, then without prefixes and endings, then
   without ו and י. A phrase (two words or more) is checked with the places of the words; the passages that have the words side by side
   come first. const s = await ownSearch('/own/'); const r = await s.search('מים חיים', 10); */
export async function ownSearch(base, get = u => fetch(u).then(r => r.json())) {
  const FIN = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' }, cache = {};
  const load = u => (cache[u] = cache[u] || get(base + u));
  const meta = await load('meta.json'), common = new Set(meta.common);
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
    if (!v) return key[0] === '~' ? posting(key.slice(1)) : [];
    let n = 0;
    return v.map(x => (n += x));
  }
  const unit = async n => { const i = at(meta.t, n); return (await load('t/' + String(i).padStart(4, '0') + '.json'))[n - meta.t[i]]; };
  const both = lists => lists.reduce((a, b) => { const s = new Set(b); return a.filter(x => s.has(x)); });
  // the passages of `list` where the words stand side by side; a common word (the, and, של) is any word in between
  async function sideBySide(list, ks) {
    const use = ks.map((k, i) => [k, i]).filter(([k]) => !common.has(k) && !common.has(k.replace(/^~/, '')));
    if (!use.length) return list;
    const maps = await Promise.all(use.map(async ([k, i]) => {
      let key = k, ns = await posting(k);
      const f = at(meta.w, key), pl = (await load('p/' + String(f).padStart(4, '0') + '.json'))[key];
      if (!pl) { key = k.slice(1); ns = await posting(key); }
      const pp = pl || (await load('p/' + String(at(meta.w, key)).padStart(4, '0') + '.json'))[key] || [];
      const m = new Map(); ns.forEach((n, x) => m.set(n, pp[x])); return [m, i];
    }));
    return list.filter(n => {
      const sets = maps.map(([m, i]) => { let a = 0; return new Set((m.get(n) || []).map(x => (a += x) - i)); });
      return [...sets[0]].some(x => sets.every(s => s.has(x)));
    });
  }
  return {
    meta,
    async search(q, show = 10) {
      const words = norm(q).match(/[\p{L}\p{N}]+/gu) || [];
      if (!words.length) return { total: 0, hits: [] };
      const w0 = words.map(w => (isHe(w) ? fin(w) : w));
      const steps = [
        ['exact', w0],
        ['form', w0.map(w => '~' + (isHe(w) ? w : stem(w)))],
        ['spelling', w0.map(w => (isHe(w) ? (sk => (sk.length > 2 ? '=' + sk : '~' + w))(w[0] + w.slice(1).replace(/[וי]/g, '')) : '~' + stem(w)))]
      ];
      const seen = new Map();
      for (const [name, ks] of steps) {
        if (name === 'spelling' && !w0.some(isHe)) continue;
        const l = both(await Promise.all(ks.map(posting)));
        for (const n of l) if (!seen.has(n)) seen.set(n, name);
      }
      let list = [...seen];
      if (words.length > 1) {   // a phrase: side by side first; the others follow as "all words"
        const ok = new Set(await sideBySide(list.map(x => x[0]), steps[1][1]));
        list = list.filter(x => ok.has(x[0])).map(x => [x[0], 'phrase']).concat(list.filter(x => !ok.has(x[0])).map(x => [x[0], 'all words']));
      }
      const id = async n => { const u = await unit(n); let w = 0; while (w + 1 < meta.works.length && meta.works[w + 1][1] <= n) w++; return meta.works[w][0] + '/' + meta.pages[u[0]][0] + '#' + u[1]; };
      const hits = await Promise.all(list.slice(0, show).map(async x => { const u = await unit(x[0]); return { id: await id(x[0]), step: x[1], en: u[2], src: u[3] }; }));
      return { total: list.length, phrase: list.filter(x => x[1] === 'phrase').length, hits, all: list, id };
    }
  };
}
