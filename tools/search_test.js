/* Check of the search panel inside a work (assets/os.js): types a question, clicks hits, and looks at the page that opens.
   Run it in a page of the site, live or from tools/serve_all.py (there the index has only a few works):
     const s = document.createElement('script'); s.src = '/tools/search_test.js'; document.head.append(s);
     await searchTest('/weiss/part-18.html', ['Rabban Gamliel', 'רבן גמליאל'], 390, 844, 'sent')       ('para' or 'sent')
   On the live site paste the function into the page: tools/ is served there too, but may be older.
   One line for each hit: marks = words marked, words = different words of the question in the marks, off = distance of the
   found word from the middle of the window in px (wanted: small, unless the page ends), seen = the found word is on the screen. */
window.searchTest = async function (url, questions, w, h, view, hits = [0, 2]) {
  const wait = ms => new Promise(r => setTimeout(r, ms)), out = [], old = localStorage.getItem('os-rows');
  localStorage.setItem('os-rows', view);
  const f = document.createElement('iframe');
  f.style.cssText = `position:fixed;left:0;top:0;border:0;background:#fff;width:${w}px;height:${h}px;z-index:9999`;
  document.body.appendChild(f);
  const load = u => new Promise(r => { f.onload = r; f.src = u; });
  for (const q of questions) for (const k of hits) {
    await load('about:blank'); await load(url); await wait(300);
    let D = f.contentDocument;
    D.querySelector('.os-search-btn').click();
    const i = D.querySelector('.os-search-in');
    i.value = q; i.dispatchEvent(new f.contentWindow.Event('input'));
    for (let n = 0; n < 60 && !D.querySelector('.os-search-hit'); n++) await wait(150);
    const a = D.querySelectorAll('.os-search-hit')[k], o = { q, k, w, view, msg: D.querySelector('.os-search-msg').textContent };
    out.push(o);
    if (!a) { o.none = true; continue; }
    o.to = a.getAttribute('href');
    a.click();
    await wait(3000);
    D = f.contentDocument;
    const m = [...D.querySelectorAll('mark.os-found')], g = D.querySelector('.os-found-goal'), r = g && g.getBoundingClientRect();
    o.marks = m.length;
    o.words = [...new Set(m.map(x => x.textContent.toLowerCase()))].slice(0, 8).join(' ');
    o.off = r && Math.round(r.top + r.height / 2 - h / 2);
    o.seen = !!r && r.height > 0 && r.top >= 0 && r.bottom <= h;
  }
  f.remove();
  if (old === null) localStorage.removeItem('os-rows'); else localStorage.setItem('os-rows', old);
  return out;
};
