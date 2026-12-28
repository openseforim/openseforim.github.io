/* /contents/ (contents_page.py): the find box. It hides the chapters that do not match and opens the works that do.
   A match in the title of a work (also the Hebrew one) or in a heading inside it shows all the chapters under that title. */
(function () {
  var box = document.getElementById('os-ct-find'), q = document.getElementById('os-ct-q'), n = document.getElementById('os-ct-n');
  var list = document.getElementById('os-ct-list');
  if (!box || !q || !list) return;
  function all(sel, el) { return Array.prototype.slice.call((el || list).querySelectorAll(sel)); }
  function plain(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f\u0591-\u05bd\u05bf-\u05c7]/g, '').replace(/[’‘ʼ]/g, "'").toLowerCase();
  }
  var works = all('.grp').map(function (g) {
    var h3 = '', h4 = '', li = [];
    all('h3,h4,li', g).forEach(function (x) {
      var t = plain(x.textContent);
      if (x.tagName === 'H3') { h3 = t; h4 = ''; } else if (x.tagName === 'H4') h4 = t;
      else li.push({ el: x, text: [t, h3, h4].join('\n') });
    });
    return { el: g, text: plain((g.querySelector('summary') || g).textContent + '\n' + (g.getAttribute('data-he') || '')), li: li, was: false };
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
    n.textContent = f ? (nw ? (nc ? nc + (nc === 1 ? ' chapter' : ' chapters') + ' in ' : '') + nw + (nw === 1 ? ' work' : ' works') : 'No title has these words') : '';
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
