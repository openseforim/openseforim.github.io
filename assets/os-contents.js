/* /contents/ (contents_page.py): the find box. It hides the chapters that do not match and opens the works that do.
   A match in the title of a work or of a volume shows all its chapters. */
(function () {
  var box = document.getElementById('os-ct-find'), q = document.getElementById('os-ct-q'), n = document.getElementById('os-ct-n');
  var list = document.getElementById('os-ct-list');
  if (!box || !q || !list) return;
  function all(sel, el) { return Array.prototype.slice.call((el || list).querySelectorAll(sel)); }
  function plain(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f\u0591-\u05bd\u05bf-\u05c7]/g, '').replace(/[’‘ʼ]/g, "'").toLowerCase();
  }
  var works = all('.grp').map(function (g) {
    return { el: g, text: plain((g.querySelector('summary') || g).textContent), li: all('li', g).map(function (li) {
      return { el: li, text: plain(li.textContent) };
    }), was: false };
  });
  var on = false;
  function draw() {
    var f = plain(q.value.trim()), nw = 0, nc = 0;
    works.forEach(function (w) {
      if (f && !on) w.was = w.el.open;
      var whole = !f || w.text.indexOf(f) >= 0, hits = 0;
      w.li.forEach(function (x) {
        var hit = !!f && x.text.indexOf(f) >= 0;
        if (hit) hits++;
        x.el.hidden = !(whole || hit);
      });
      // a heading with no chapter left under it goes too
      all('ol.ch', w.el).forEach(function (ol) { ol.hidden = !ol.querySelector('li:not([hidden])'); });
      all('h3,h4', w.el).forEach(function (h) {
        var x = h.nextElementSibling, left = false;
        for (; x && x.tagName !== 'H3' && !(h.tagName === 'H4' && x.tagName === 'H4'); x = x.nextElementSibling) {
          if (x.tagName === 'OL' && !x.hidden) left = true;
        }
        h.hidden = !left;
      });
      w.el.hidden = !(whole || hits);
      if (w.li.length) w.el.open = f ? hits > 0 : w.was;
      if (f && !w.el.hidden) { nw++; nc += hits; }
    });
    all('.os-ct-sec').forEach(function (s) { s.hidden = !s.querySelector('.grp:not([hidden])'); });
    on = !!f;
    n.textContent = f ? (nw ? nc + (nc === 1 ? ' chapter' : ' chapters') + ' in ' + nw + (nw === 1 ? ' work' : ' works') : 'No title has these words') : '';
  }
  box.hidden = false;
  q.addEventListener('input', draw);
  if (q.value) draw();
  // an address such as /contents/#weiss opens that work
  function go() {
    var t = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (t && t.tagName === 'DETAILS') { t.open = true; t.scrollIntoView(); }
  }
  window.addEventListener('hashchange', go);
  go();
})();
