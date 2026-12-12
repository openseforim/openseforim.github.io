/* The /next/ list (build.py next_page): find box, status and language filters. The rows are in the page already,
   in sections by status; this script only hides them. A link to /next/#<work> opens that row. */
(function () {
  var box = document.getElementById('os-nx'), bar = document.getElementById('os-cat-bar');
  if (!box || !bar) return;
  function $(id) { return document.getElementById(id); }
  function plain(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  var rows = Array.prototype.map.call(box.querySelectorAll('details.os-nx'), function (d) {
    return { el: d, st: d.getAttribute('data-st'), lang: d.getAttribute('data-lang'),
      text: plain(d.querySelector('summary').textContent) };
  });
  var secs = box.querySelectorAll('.os-nx-sec');
  var q = $('os-cat-q'), status = $('os-cat-status'), lang = $('os-cat-lang'), count = $('os-cat-count');
  var empty = document.createElement('p'), all = document.createElement('a');
  empty.className = 'os-cat-empty'; empty.textContent = 'No work fits. '; empty.hidden = true;
  all.href = '#works'; all.textContent = 'Show all the works';
  all.addEventListener('click', function (ev) { ev.preventDefault(); q.value = ''; status.value = ''; lang.value = ''; draw(); });
  empty.appendChild(all); box.appendChild(empty);
  function draw() {
    var f = plain(q.value.trim()), n = 0;
    rows.forEach(function (r) {
      var on = (!status.value || r.st === status.value) && (!lang.value || r.lang === lang.value) && (!f || r.text.indexOf(f) >= 0);
      r.el.hidden = !on;
      if (on) n++;
    });
    Array.prototype.forEach.call(secs, function (s) { s.hidden = !s.querySelector('details.os-nx:not([hidden])'); });
    empty.hidden = n > 0;
    count.textContent = n === rows.length ? rows.length + ' works' : n + ' of ' + rows.length + ' works';
    [status, lang].forEach(function (s) { s.classList.toggle('on', !!s.value); });
  }
  [status, lang].forEach(function (s) { s.addEventListener('change', draw); });
  q.addEventListener('input', draw);
  function openHash() {
    var d = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (d && d.tagName === 'DETAILS') { d.open = true; d.scrollIntoView(); }
  }
  window.addEventListener('hashchange', openHash);
  bar.hidden = false;
  draw();
  openHash();
})();
