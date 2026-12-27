/* The home page list (build.py landing): find box, order (subject, period, title), status and language filters.
   The rows are in the page already, in the order by subject; this script only moves and hides them. */
(function () {
  var box = document.getElementById('os-cat'), bar = document.getElementById('os-cat-bar');
  if (!box || !bar) return;
  function $(id) { return document.getElementById(id); }
  function plain(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  var periods = [];
  try { periods = JSON.parse(box.getAttribute('data-periods') || '[]'); } catch (x) {}
  // the rows, each with the subject it stands under
  var rows = [], subjects = [], subject = '';
  Array.prototype.forEach.call(box.children, function (n) {
    if (n.tagName === 'H2') { subject = n.firstChild.textContent; subjects.push(subject); return; }
    Array.prototype.forEach.call(n.children, function (li) {
      var tt = li.querySelector('.tt');
      rows.push({ el: li, subject: subject, st: li.getAttribute('data-st'), lang: li.getAttribute('data-lang'),
        y: +li.getAttribute('data-y'), p: +li.getAttribute('data-p'),
        key: plain(tt ? tt.textContent : '').replace(/^(the|a|die) /, ''), text: plain(li.textContent) });
    });
  });
  var q = $('os-cat-q'), order = $('os-cat-order'), status = $('os-cat-status'), lang = $('os-cat-lang'),
    sum = $('os-cat-sum'), count = $('os-cat-count');
  function byYear(a, b) { return a.y - b.y; }
  function draw() {
    var f = plain(q.value.trim());
    var ws = rows.filter(function (r) {
      return (!status.value || r.st === status.value) && (!lang.value || r.lang === lang.value) && (!f || r.text.indexOf(f) >= 0);
    });
    var sections = [];
    if (order.value === 'subject') {
      subjects.forEach(function (s) { sections.push([s, ws.filter(function (r) { return r.subject === s; }).sort(byYear)]); });
    } else if (order.value === 'period') {
      periods.forEach(function (t, i) { sections.push([t, ws.filter(function (r) { return r.p === i; }).sort(byYear)]); });
    } else {
      sections.push(['', ws.slice().sort(function (a, b) { return a.key < b.key ? -1 : a.key > b.key ? 1 : 0; })]);
    }
    var frag = document.createDocumentFragment();
    sections.forEach(function (s) {
      if (!s[1].length) return;
      if (s[0]) {
        var h = document.createElement('h2'), n = document.createElement('span');
        h.className = 'os-cat-h'; h.textContent = s[0]; n.className = 'n'; n.textContent = s[1].length; h.appendChild(n);
        frag.appendChild(h);
      }
      var ul = document.createElement('ul');
      ul.className = 'os-cat-list';
      s[1].forEach(function (r) { ul.appendChild(r.el); });
      frag.appendChild(ul);
    });
    if (!ws.length) {
      var p = document.createElement('p'), a = document.createElement('a');
      p.className = 'os-cat-empty'; p.textContent = 'No work fits. ';
      a.href = '#works'; a.textContent = 'Show all the works';
      a.addEventListener('click', function (ev) { ev.preventDefault(); q.value = ''; status.value = ''; lang.value = ''; draw(); });
      p.appendChild(a); frag.appendChild(p);
    }
    box.textContent = '';
    box.appendChild(frag);
    count.textContent = ws.length === rows.length ? rows.length + ' works' : ws.length + ' of ' + rows.length + ' works';
    [status, lang].forEach(function (s) { s.classList.toggle('on', !!s.value); });
  }
  [order, status, lang].forEach(function (s) { s.addEventListener('change', draw); });
  q.addEventListener('input', draw);
  sum.addEventListener('click', function () { sum.setAttribute('aria-pressed', box.classList.toggle('os-cat-sum')); });
  bar.hidden = false;
  count.textContent = rows.length + ' works';
})();
