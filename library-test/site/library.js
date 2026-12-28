/* The library search of Open Seforim: finds a passage in all the works, in the browser, without a server.
   The index is made by scripts/build_index.py, which has the same rules for the words (its first lines describe the files).

   const lib = await openLibrary('/search/index/');
   const r = await lib.search('מים חיים', { work: 'weiss' });     r = { total, side, works: {slug: count}, list }
   const rows = await lib.read(r.list.slice(0, 20));              the texts of the passages that are shown

   The order of the hits: the words side by side as typed; side by side in another form; all the words as typed; in another
   form (a prefix, a plural); in another spelling (full or short); a word that only begins with the last word typed; a name in
   another English spelling (Shrira, Sherira). When few passages have all the words, r.some lists others that have the rarer of them. */
export async function openLibrary(base, get = u => fetch(u).then(r => { if (!r.ok) throw new Error(r.status + ' ' + u); return r.json(); })) {
  const cache = new Map();
  const load = u => { if (!cache.has(u)) { const p = get(base + u); cache.set(u, p); p.catch(() => cache.delete(u)); } return cache.get(u); };
  const file = (k, i) => load(k + '/' + String(i).padStart(4, '0') + '.json');
  const meta = await load('meta.json'), common = new Set(meta.common);
  const isHe = w => w >= 'א' && w < '\u05eb';
  const at = (list, k) => { let a = 0, b = list.length; while (a < b) { const m = (a + b) >> 1; if (list[m] <= k) a = m + 1; else b = m; } return a - 1; };

  const sum = v => { let n = 0; return v.map(x => (n += x)); };
  async function posting(key) {
    const i = at(meta.w, key), v = i < 0 ? null : (await file('w', i))[key];
    return v ? sum(v) : key[0] === '~' ? posting(key.slice(1)) : [];
  }
  // {passage: places of the word in it}
  async function places(key) {
    for (const k of key[0] === '~' ? [key, key.slice(1)] : [key]) {
      const i = at(meta.w, k);
      if (i < 0) continue;
      const w = (await file('w', i))[k];
      if (!w) continue;
      const p = (await file('p', i))[k] || [];
      return new Map(sum(w).map((n, x) => [n, sum(p[x] || [])]));
    }
    return new Map();
  }
  // the words that begin with w (the last word, perhaps not finished): the lists of at most two word files
  async function beginning(w) {
    const out = new Set(), i = Math.max(0, at(meta.w, w));
    for (const f of [i, i + 1]) {
      if (f >= meta.w.length || (f > i && !meta.w[f].startsWith(w))) break;
      const d = await file('w', f);
      for (const k in d) if (k.startsWith(w)) sum(d[k]).forEach(n => out.add(n));
    }
    return [...out].sort((a, b) => a - b);
  }
  const both = lists => { const r = lists.map(l => l.length); const s = lists.map(l => l).sort((a, b) => a.length - b.length); return r.includes(0) ? [] : s.slice(1).reduce((a, b) => { const t = new Set(b); return a.filter(x => t.has(x)); }, s[0]); };
  async function sideBySide(list, ks) {
    const use = ks.map((k, i) => [k, i]).filter(([k]) => !common.has(k) && !common.has(k.replace(/^~/, '')));
    if (!use.length) return new Set();
    const maps = await Promise.all(use.map(async ([k, i]) => [await places(k), i]));
    return new Set(list.filter(n => {
      const s = maps.map(([m, i]) => new Set((m.get(n) || []).map(x => x - i)));
      return [...s[0]].some(x => s.every(t => t.has(x)));
    }));
  }
  // names in another form: the words in order, with at most two others in between (Yehuda Halevi: Judah ha-Levi)
  async function inOrder(list, sets) {
    const maps = await Promise.all(sets.map(async ks => {
      const all = await Promise.all(ks.map(places));
      return n => all.flatMap(m => m.get(n) || []);
    }));
    return list.filter(n => maps.slice(1).reduce((xs, f) => { const ys = f(n); return ys.filter(y => xs.some(x => y > x && y - x <= 3)); }, maps[0](n)).length);
  }
  // a name in other English spellings: the names with the same consonants that are not too far from what was typed
  const SMALL = 5;
  async function spellings(w) {
    if (!/^[a-z]{4,}$/.test(w)) return [];                    // in Hebrew letters: the step "another spelling" does it
    const k = sound(w), i = at(meta.s, k);
    if (k.length < 2 || i < 0) return [];
    return ((await file('s', i))[k] || []).filter(x => x !== w && distance(x, w) <= Math.min(3, w.length >> 1));
  }
  const words = q => norm(q).match(/[\p{L}\p{N}]+/gu) || [];

  async function search(q, { work = '' } = {}) {
    const w = words(q).map(fin);
    if (!w.length) return { total: 0, side: 0, works: {}, list: [], some: [], words: [], also: [] };
    const form = w.map(x => '~' + (isHe(x) ? x : stem(x)));
    const spell = w.map((x, i) => { const s = skeleton(x); return isHe(x) && s.length > 2 ? '=' + s : form[i]; });
    const rank = new Map(), add = (l, r) => l.forEach(n => { if (!rank.has(n)) rank.set(n, r); });
    add(both(await Promise.all(w.map(posting))), 2);
    const forms = await Promise.all(form.map(posting));
    add(both(forms), 3);
    const last = w[w.length - 1], begun = last.length > 2 ? await beginning(last) : [];
    // a word with few passages: also the names that sound the same
    const also = await Promise.all(w.map((x, i) => {
      const pair = PAIRS.filter(p => p.includes(x)).flat().filter(y => y !== x);
      return pair.length ? pair : forms[i].length <= SMALL && (i < w.length - 1 || begun.length <= SMALL) ? spellings(x) : [];
    }));
    const wide = await Promise.all(forms.map(async (l, i) => {
      if (!also[i].length) return l;
      const s = new Set(l);
      (await Promise.all(also[i].map(y => posting('~' + stem(y))))).forEach(m => m.forEach(n => s.add(n)));
      return [...s].sort((a, b) => a - b);
    }));
    if (w.some(isHe)) add(both(await Promise.all(spell.map(posting))), 4);
    add(w.length > 1 ? both([begun, ...forms.slice(0, -1)]) : begun, 5);
    if (also.some(a => a.length)) add(both(wide), 6);
    let all = [...rank.keys()];
    if (w.length > 1) {
      const side = await sideBySide(all, form);
      side.forEach(n => rank.set(n, rank.get(n) === 2 ? 0 : 1));
      if (also.some(a => a.length)) {
        const rest = all.filter(n => rank.get(n) === 6);
        if (rest.length) (await inOrder(rest, w.map((x, i) => [form[i], ...also[i].map(y => '~' + stem(y))]))).forEach(n => rank.set(n, 1));
      }
      if (w.some(isHe) && spell.join() !== form.join()) {   // a phrase in the other spelling (גזירה שוה, גזרה שוה)
        (await spelled(all.filter(n => rank.get(n) > 1), w)).forEach(n => rank.set(n, 1));
      }
    }
    const counts = {};
    all.forEach(n => { const s = workOf(n).slug; counts[s] = (counts[s] || 0) + 1; });
    if (work) all = all.filter(n => workOf(n).slug === work);
    all.sort((a, b) => rank.get(a) - rank.get(b) || a - b);
    // some of the words: only when few passages have them all; a rare word counts more, and at least half of the weight must be there
    let some = [];
    if (w.length > 1 && rank.size < 10) {
      const weight = wide.map((l, i) => (l.length > meta.n * 0.03 ? 0 : Math.log(meta.n / (l.length + 0.5)))), whole = weight.reduce((a, b) => a + b, 0), score = new Map();
      wide.forEach((l, i) => { if (weight[i]) l.forEach(n => score.set(n, (score.get(n) || 0) + weight[i])); });
      some = [...score].filter(([n, s]) => !rank.has(n) && s >= whole / 2 && (!work || workOf(n).slug === work)).sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 300).map(x => x[0]);
    }
    return { some, also, total: all.length, side: all.filter(n => rank.get(n) < 2).length, works: counts, list: all, rank, words: w.concat(...also) };
  }
  // side by side in the other spelling: the texts of the first passages say it (few files; most phrases need none)
  async function spelled(list, w) {
    const near = list.filter(n => true).slice(0, 24), ok = [];
    if (list.length > 24) return ok;
    await Promise.all(near.map(async n => {
      const u = await unit(n);
      for (const part of [u[2], u[3]]) {
        const t = words(part).map(fin);
        if (t.some((_, i) => w.every((x, k) => t[i + k] && (isHe(x) ? (k ? [t[i + k]] : bare(t[i + k])).some(y => skeleton(y) === skeleton(x)) : stem(t[i + k]) === stem(x))))) { ok.push(n); break; }
      }
    }));
    return ok;
  }
  const unit = async n => { const i = at(meta.t, n); return (await file('t', i))[n - meta.t[i]]; };
  const firsts = meta.works.map(w => w.first);
  const workOf = n => meta.works[at(firsts, n)];
  const read = list => Promise.all(list.map(async n => {
    const u = await unit(n), w = workOf(n), p = meta.pages[u[0]];
    return { n, work: w, page: p[0], chapter: p[1], id: u[1], href: '/' + w.slug + '/' + p[0] + (u[1] ? '#' + u[1] : ''), en: u[2], src: u[3] };
  }));
  return { meta, search, read };
}

// ---- the rules for the words: the same as in build_index.py
const FIN = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' };
export const norm = t => t.normalize('NFD').replace(/[\u05be-]/g, ' ').replace(/\p{Mn}/gu, '').replace(/["'’‘ʼʾʿ`׳״“”]/g, '').toLowerCase().replace(/ς/g, 'σ').replace(/\s+/g, ' ');
export const fin = w => w.replace(/[ךםןףץ]/g, c => FIN[c]);
export const skeleton = w => (w.length > 2 ? w[0] + w.slice(1, -1).replace(/[וי]/g, '') + w[w.length - 1] : w);
export const stem = w => {
  for (const [a, b] of [['ies', 'y'], ['sses', 'ss'], ['ing', ''], ['ed', ''], ['es', 'e'], ['s', '']])
    if (w.endsWith(a) && w.length - a.length >= 4 && !w.endsWith('ss')) return w.slice(0, -a.length) + b;
  return w;
};
/* Two names for one person or place, which no rule for the letters can join. Each word of a line also finds the others. The
   texts have the names of English scholarship (Maimonides); many readers type the others. Add a line when a search fails. */
const PAIRS = `rambam maimonides|ramban nahmanides|ralbag gersonides|rif alfasi|chida hida azulai|rashba adret|yehuda yehudah judah|moshe moses|yosef yoseph joseph|yitzchak yitzhak yitshak isaac
yaakov yaacov yakov jacob|avraham avrohom abraham|shlomo shelomo solomon|shmuel samuel|eliyahu eliahu elijah|yishmael ishmael|yeshaya yeshayahu isaiah|yirmiyahu jeremiah|yechezkel yehezkel ezekiel
natan nathan|binyamin benjamin|elazar eleazar|reuven reuben|shimon simeon simon|menashe manasseh|efraim ephraim|pinchas pinhas phinehas|yonatan jonathan|chaim haim hayyim|dovid david|aharon aaron|miriam mary
halevi levi|hakohen kohen|hacohen kohen cohen|hanasi nasi|hagadol gadol|tzfat tsfat zfat safed|yerushalayim jerusalem|teverya tveria tiberias|chevron hevron hebron|yafo jaffa|bavel babylonia babylon
shas talmud|gemara gemarah talmud|chumash pentateuch|chazal sages|beis beit bet|shabbos shabbat sabbath|sukkos sukkot|shavuos shavuot`.split(/[|\n]/).map(x => x.trim().split(' '));
const SOUND = [[/(.)\1+/g, '$1'], [/sch|sh/g, 'S'], [/tch/g, 'C'], [/tz|ts|cz/g, 'z'], [/ph/g, 'f'], [/ch|kh/g, 'h'], [/ck|q|c/g, 'k'], [/w/g, 'v'], [/th/g, 't'], [/j/g, 'y'], [/[aeiouy]+/g, ''], [/(?<=.)h$/, '']];
export const sound = w => SOUND.reduce((x, [a, b]) => x.replace(a, b), w);
export function distance(a, b) {   // how many letters differ
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const r = [i]; for (let j = 1; j <= b.length; j++) r[j] = Math.min(p[j] + 1, r[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = r; }
  return p[b.length];
}
export const bare = w => {
  const out = [w];
  let s = w;
  for (let i = 0; i < 3 && s.length > 3 && 'ושהכלבמ'.includes(s[0]); i++) out.push(s = s.slice(1));
  for (const x of out.slice()) for (const a of ['אד', 'ד', 'א']) if (x.startsWith(a) && x.length - a.length >= 4) out.push(x.slice(a.length));
  return out;
};
/* The places [from, to, which word] in a text of the words that were found, for the marks on the page. */
export function found(text, w) {
  const he = x => x >= 'א' && x < '\u05eb', out = [];
  const same = (x, q, last) => he(q) !== he(x) ? false : he(q)
    ? bare(x).some(y => y === q || (skeleton(q).length > 2 && skeleton(y) === skeleton(q))) || (last && x.startsWith(q))
    : stem(x) === stem(q) || (last && q.length > 2 && x.startsWith(q));
  for (const m of text.matchAll(/[\p{L}\p{N}\p{Mn}"'’‘ʼʾʿ׳״]+/gu)) {
    const x = fin(norm(m[0]).trim());
    const i = x ? w.findIndex((q, i) => same(x, q, i === w.length - 1)) : -1;
    if (i >= 0) out.push([m.index, m.index + m[0].length, i]);
  }
  return out;
}
