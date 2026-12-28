/* Check of the reading tools (assets/os.js) on real pages: notes open in place, the passage bar, the page does not move.
   Start tools/serve_all.py, open its home page in a browser, and run in the page:
     const s = document.createElement('script'); s.src = '/tools/reading_test.js'; document.head.append(s);
     await readingTest(['/weiss/part-18.html', '/tahkemoni/gate-01.html'], 390, 844)      (also 768 x 1024, 1440 x 900)
   It works on the live site too, when the function is pasted into the page. One line of facts for each page:
   marks = note marks in the text, ok = opened with a text (about 25 of them are tried), bad = did not open or did not
   close, moved = the page moved, off = the box is partly outside the window, bar = width, height, distance from the lower
   edge; jump = the page moved on a click on a passage number. Wanted: bad, moved, off, jump = 0, errs empty. */
window.readingTest = async function (urls, w, h) {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function one(url) {
    const f = document.createElement('iframe');
    f.style.cssText = `position:fixed;left:0;top:0;border:0;background:#fff;width:${w}px;height:${h}px;z-index:9999`;
    f.src = url;
    document.body.appendChild(f);
    await new Promise(r => { f.onload = r; });
    const W = f.contentWindow, D = f.contentDocument, o = { url, w, errs: [] };
    W.addEventListener('error', e => o.errs.push(e.message));
    for (let i = 0; i < 40 && !D.querySelector('.os-strip'); i++) await wait(50);
    await wait(500);
    const marks = [...D.querySelectorAll('main a.warn[href^="#"], main sup a[href^="#"], main a.fn[href^="#"]')].filter(a =>
      a.getAttribute('href') !== '#notes' && !a.closest('#notes, .notes, .tn-list, .fnrow, .trans-notes, .notes-blk'));
    Object.assign(o, { marks: marks.length, ok: 0, bad: [], moved: 0, off: 0 });
    for (let i = 0; i < marks.length; i += Math.max(1, Math.floor(marks.length / 25))) {
      const a = marks[i];
      if (!a.getClientRects().length) continue;
      a.scrollIntoView({ block: 'center', behavior: 'instant' });
      const y = W.scrollY, hash = W.location.hash;
      a.click();
      const p = D.querySelector('.os-npop');
      if (p && p.querySelector('.os-npop-body').textContent.trim().length > 1 && W.location.hash === hash) {
        o.ok++;
        const r = p.getBoundingClientRect();
        if (r.left < 0 || r.right > W.innerWidth + 1 || r.top < 0 || r.bottom > W.innerHeight + 1) o.off++;
      } else o.bad.push(a.outerHTML.slice(0, 90));
      if (Math.abs(W.scrollY - y) > 2) o.moved++;
      D.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      if (D.querySelector('.os-npop')) o.bad.push('not closed');
    }
    const ln = [...D.querySelectorAll('main .row > a.os-pn')], L = ln[Math.min(6, ln.length - 1)];
    o.ln = ln.length;
    if (L) {
      if (!L.getClientRects().length) {   // a page with many passages on a phone: the number shows after a tap
        const row = L.closest('.row');
        row.scrollIntoView({ block: 'center', behavior: 'instant' });
        (row.querySelector('.en') || row).click();
      }
      o.lnVisible = !!L.getClientRects().length;
      if (o.lnVisible) {
        L.scrollIntoView({ block: 'center', behavior: 'instant' });
        const y = W.scrollY;
        L.click();
        await wait(350);
        const b = D.querySelector('.os-passage'), q = b && b.getBoundingClientRect();
        o.bar = q && [q.width, q.height, W.innerHeight - q.bottom].map(Math.round);
        o.jump = Math.round(W.scrollY - y);
        D.querySelector('main p').click();
        o.closed = !D.querySelector('.os-passage');
      }
    }
    o.overflow = Math.max(0, D.documentElement.scrollWidth - W.innerWidth);
    f.remove();
    return o;
  }
  return Promise.all(urls.map(one));
};
