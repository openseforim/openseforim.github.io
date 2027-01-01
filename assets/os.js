/* Open Seforim shared header strip, display settings (theme, text size, Hebrew font) and footer. v2.
   Each reader page loads it with: <script src="/assets/os.js" defer></script>
   The footer is in the page (tools/postbuild.py writes it); the work's data comes from <script id="os-work"> in the
   page, else from /<slug>/work.json. */
(function () {
  // short work titles, written by build.py from the works' work.json (no flash of the slug)
  var TITLES = /*TITLES*/{"meiri-avot-introduction": "Menaḥem ha-Meiri, *Introduction to Avot*", "emden": "*Megillat Sefer*", "immanuel": "*Maḥberot*", "tahkemoni": "*Taḥkemoni*", "maaseh-shimshon": "*Ma'aseh Shimshon*", "even-bohan": "*Even Boḥan*", "migdal-oz": "*Migdal Oz*", "la-yesharim-tehillah": "*La-Yesharim Tehillah*", "ari-nohem": "*Ari Nohem*", "meshal-ha-kadmoni": "*Meshal ha-Kadmoni*", "tzitzat-novel-tzvi": "*Kitzur Tzitzat Novel Tzvi*", "maggid-meisharim": "*Maggid Meisharim*", "maagal-tov": "*Ma'agal Tov*", "meor-einayim": "*Me'or Einayim*", "weiss": "*Dor Dor ve-Dorshav*", "frankel-mevo": "*Mevo ha-Yerushalmi*", "iggerot-kenaot": "*Iggerot Kena'ot*", "frankel-darkhe": "*Darkhe ha-Mishnah*", "mishnat-eretz-yisrael": "*Mishnat Eretz Yisrael*", "kaftor-va-ferah": "*Kaftor va-Feraḥ*", "hyman": "*Toldot Tannaim ve-Amoraim*", "golden-age-poems": "*Sha'ar ha-Shir*", "glikl": "*Zikhroynes*", "zunz-namen": "*Namen der Juden*", "krochmal-moreh": "*Moreh Nevukhei ha-Zeman*", "arukh": "*Arukh*", "hai-ben-mekitz": "*Ḥai ben Mekitz*", "zunz-vortraege": "*Die gottesdienstlichen Vorträge der Juden*", "tzarfati-yeriah": "*Perush ha-Yeri‘ah ha-Gedolah*", "geonic-glossaries": "*Geonic Glossaries*", "yesod-olam": "*Yesod Olam*", "bochart": "*Hierozoicon*", "rapoport-toladot": "*Toladot*: Nathan of Rome", "lewysohn": "*Zoologie des Talmuds*", "loew": "*Flora der Juden*", "krauss-lehnwoerter": "*Lehnwörter*", "krauss-archaeologie": "*Talmudische Archäologie*", "bacher-tannaiten": "*Die Agada der Tannaiten*", "bacher-pal-amoraeer": "*Die Agada der palästinensischen Amoräer*", "barhebraeus": "*Chronography*", "defus": "Defus"}/*END*/;
  // GoatCounter site code (privacy-friendly page counts, no cookies). Empty = off.
  var GOATCOUNTER = 'openseforim';  // dashboard: https://openseforim.goatcounter.com/ (switched on 23-Nov-2026)
  var REPORT_MAIL = '';  // the address for corrections by e-mail (site issue 49). Empty = no e-mail link.
  var KEY = 'os-theme';
  var OLD_KEYS = ['ms-theme', 'me-theme', 'bh-theme', 'lz-theme'];
  var root = document.documentElement;

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  // one theme for all works; take over an old per-work choice once
  var theme = get(KEY);
  if (theme === null) {
    for (var i = 0; i < OLD_KEYS.length; i++) { var o = get(OLD_KEYS[i]); if (o) { theme = o; break; } }
  }
  theme = theme || 'auto';
  function apply(v) {
    // a site with its own palette (Defus) has no paper colours: show it light
    if (v === 'paper' && root.classList.contains('os-own-palette')) v = 'light';
    if (!v || v === 'auto') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', v);
    var m = document.querySelector('meta[name="color-scheme"]');  // written by the early script in <head>
    if (m) m.content = v === 'dark' ? 'dark' : (!v || v === 'auto') ? 'light dark' : 'light';
  }
  apply(theme);

  // Referrer policy: a link to another site (Sefaria, a library's scan) sends no referrer; links inside the site
  // keep it. Pages built since 12-Dec-2026 have the tag in <head> (tools/postbuild.py); this covers the older ones.
  if (!document.querySelector('meta[name="referrer"]')) {
    var rp = document.createElement('meta');
    rp.name = 'referrer'; rp.content = 'same-origin';
    document.head.appendChild(rp);
  }

  if (GOATCOUNTER && location.hostname === 'openseforim.org') {
    var gc = document.createElement('script');
    gc.async = true; gc.src = 'https://gc.zgo.at/count.js';
    gc.setAttribute('data-goatcounter', 'https://' + GOATCOUNTER + '.goatcounter.com/count');
    document.head.appendChild(gc);
  }

  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function today() { var d = new Date(); return ('0' + d.getDate()).slice(-2) + '-' + MON[d.getMonth()] + '-' + d.getFullYear(); }

  var slug =location.pathname.split('/').filter(Boolean)[0] || '';
  if (!Object.prototype.hasOwnProperty.call(TITLES, slug)) slug = '';  // site pages such as /about/ are not works

  // The site's part of the footer, on every page: three groups of links. This is the one place to change them. The line of links in the HTML
  // (FOOT in build.py, os-brand in the kit's postbuild.py) is what a program or a reader without JavaScript sees.
  (function () {
    var groups = [
      ['Read', [['/contents/', 'All contents'], ['/search/', 'Search all works'], ['/next/', 'Planned works']]],
      ['About', [['/about/', 'How the editions are made'], ['/help/', 'Help and corrections'], ['https://www.ezrabrand.com/', 'ezrabrand.com']]],
      ['Data and sources', [['/data/', 'For developers and AI'], ['https://github.com/openseforim', 'Code on GitHub'], ['/resources/', 'Scans and texts elsewhere']]]
    ];
    var brand = document.querySelector('footer.os-foot .os-brand');
    if (!brand) {
      if (slug || document.querySelector('footer')) return;
      document.body.insertAdjacentHTML('beforeend', '<footer class="os-foot"><div class="os-foot-in"><div class="os-brand"></div></div></footer>');
      brand = document.querySelector('footer.os-foot .os-brand');
    }
    brand.className = 'os-brand os-fg';
    brand.innerHTML = '<div class="os-fg-i"><p class="os-fg-n"><a href="/">Open Seforim</a></p>' +
      '<p>Hebrew and Judaica classics in English, beside the original. Edited by Ezra Brand.</p>' +
      // a work states its own license above
      (slug ? '' : '<p>Texts and translations are free to reuse, with credit: <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p>') +
      '</div>' + groups.map(function (g) {
        return '<nav aria-label="' + g[0] + '"><p class="os-fg-h">' + g[0] + '</p><ul>' + g[1].map(function (x) {
          return '<li><a href="' + x[0] + '"' + (x[0] === location.pathname ? ' aria-current="page"' : '') + '>' + x[1] + '</a></li>';
        }).join('') + '</ul></nav>';
      }).join('');
  })();
  var base = slug ? '/' + slug + '/' : '/';

  // work.json marks book titles as *Title*: show them in italics, and drop the marks in plain text
  function escHtml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function ital(s) { return escHtml(s).replace(/\*(.+?)\*/g, '<i>$1</i>'); }
  function plain(s) { return String(s).replace(/\*/g, ''); }

  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (text) e.textContent = text;
    return e;
  }

  // ---- strip ----
  var strip = el('div', { 'class': 'os-strip', role: 'navigation', 'aria-label': 'Open Seforim' });
  var inner = el('div', { 'class': 'os-strip-in' });
  var brandBox = el('div', { 'class': 'os-brandbox' });
  var home = el('a', { 'class': 'os-home', href: '/', 'aria-label': 'Open Seforim, home' });
  home.appendChild(el('img', { src: '/apple-touch-icon.png', alt: '', width: '26', height: '26' }));
  home.appendChild(el('span', {}, 'Open Seforim'));
  brandBox.appendChild(home);
  inner.appendChild(brandBox);
  var workLink = null;
  // a reader with its own top bar (a.brand) already names the work: the strip does not repeat it
  var ownBar = document.querySelector('a.brand');
  if (slug && !ownBar) {
    brandBox.appendChild(el('span', { 'class': 'os-sep', 'aria-hidden': 'true' }, '/'));
    workLink = el('a', { href: base, 'class': 'os-work' });
    workLink.innerHTML = ital(TITLES[slug] || slug);
    brandBox.appendChild(workLink);
  }
  inner.appendChild(el('span', { 'class': 'os-sp' }));
  var nav = el('div', { 'class': 'os-nav' });
  nav.appendChild(el('a', { href: '/#works' }, 'All works'));
  nav.appendChild(el('a', { href: '/next/', 'class': 'os-about' }, 'Planned'));
  nav.appendChild(el('a', { href: '/resources/', 'class': 'os-about' }, 'Resources'));
  if (!slug) nav.appendChild(el('a', { href: '/search/', 'class': 'os-lsearch' }, 'Search'));  // a work has its own search button
  nav.appendChild(el('a', { href: '/about/', 'class': 'os-about' }, 'About'));
  nav.appendChild(el('a', { href: '/help/', 'class': 'os-about' }, 'Help'));
  Array.prototype.forEach.call(nav.querySelectorAll('a'), function (a) {
    if (a.getAttribute('href') === location.pathname) a.setAttribute('aria-current', 'page');
  });
  inner.appendChild(nav);
  // ---- the current chapter in the strip, with a menu of all chapters ----
  // A chapter page has <nav class="crumb"><span><a href="index.html">All parts</a> · Part 4</span>…</nav>. The strip
  // floats, so the reader always sees which chapter this is. The pointer on it (or a click, or the pointer on the
  // "All parts" link of the page) opens the contents list of the work, read once from its index page (nav.os-toc).
  var crumb = document.querySelector('nav.crumb:not(.foot) > span:first-child');
  var crumbA = crumb && crumb.querySelector('a[href]');
  // the label is the page's own name: the links beside it ("Letters", "People") are other pages
  var hereTxt = '';
  if (crumbA) {
    var own = crumb.cloneNode(true);
    Array.prototype.forEach.call(own.querySelectorAll('a[href]'), function (a) { a.remove(); });
    hereTxt = (own.textContent.trim().replace(/[\s·]/g, '') ? own.textContent : crumb.textContent.replace(crumbA.textContent, ''))
      .replace(/(\s*·\s*)+/g, ' · ').replace(/^[\s·]+|[\s·]+$/g, '').trim();
  }
  if (workLink && hereTxt) {
    root.classList.add('os-has-ch');
    brandBox.appendChild(el('span', { 'class': 'os-sep os-ch-sep', 'aria-hidden': 'true' }, '/'));
    var chBtn = el('button', { type: 'button', 'class': 'os-ch-btn', 'aria-expanded': 'false', 'aria-controls': 'os-ch-menu',
      title: crumbA.textContent + ': the contents list' });
    chBtn.appendChild(el('span', { 'class': 'os-ch-here' }, hereTxt));
    chBtn.appendChild(el('span', { 'class': 'os-ch-caret', 'aria-hidden': 'true' }, '▾'));
    brandBox.appendChild(chBtn);
    var chMenu = el('div', { 'class': 'os-ch-menu', id: 'os-ch-menu', role: 'navigation', 'aria-label': crumbA.textContent });
    chMenu.hidden = true;
    document.body.appendChild(chMenu);
    var chLoaded = false, chTimer = null, chAnchor = null, chFocus = false;
    function chMark() {  // the chapter that is open: marked, its group open, brought into view
      var cur = null;
      Array.prototype.forEach.call(chMenu.querySelectorAll('a[href]'), function (x) {
        if (x.pathname === location.pathname && !cur) cur = x;
      });
      if (!cur) return;
      cur.setAttribute('aria-current', 'page');
      var d = cur.closest('details'); if (d) d.open = true;
      chMenu.scrollTop = Math.max(0, cur.offsetTop - chMenu.clientHeight / 2);
      if (chFocus) { chFocus = false; cur.focus({ preventScroll: true }); }
    }
    function chLoad() {
      if (chLoaded) return;
      chLoaded = true;
      chMenu.innerHTML = '<p class="os-ch-msg">…</p>';
      fetch(crumbA.href).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (t) {
        var toc = new DOMParser().parseFromString(t, 'text/html').querySelector('nav.os-toc');
        if (!toc) throw new Error('no list');
        chMenu.innerHTML = '';
        var all = el('a', { href: crumbA.getAttribute('href'), 'class': 'os-ch-all' }, crumbA.textContent);
        chMenu.appendChild(all);
        chMenu.appendChild(document.importNode(toc, true));
        chMark();
      }).catch(function () {
        chMenu.innerHTML = '';
        chMenu.appendChild(el('a', { href: crumbA.getAttribute('href'), 'class': 'os-ch-all' }, crumbA.textContent));
      });
    }
    function chOpen(open, anchor) {
      clearTimeout(chTimer);
      if (open) {
        chLoad();
        chAnchor = anchor || chBtn;
        var r = chAnchor.getBoundingClientRect(), w = document.documentElement.clientWidth;
        chMenu.style.top = Math.round(r.bottom + 6) + 'px';
        chMenu.style.left = Math.max(8, Math.min(Math.round(r.left), w - 8 - Math.min(416, w - 16))) + 'px';
        chMenu.style.maxHeight = Math.max(160, window.innerHeight - Math.round(r.bottom) - 22) + 'px';
      }
      var was = chMenu.hidden;
      chMenu.hidden = !open;
      chBtn.setAttribute('aria-expanded', String(open));
      if (open && was) chMark();
    }
    // a phone has no room for the chapter in the strip: a thin bar under the strip shows the work and the chapter
    // when the chapter's heading has left the screen; a tap opens the same menu
    var chBar = el('button', { type: 'button', 'class': 'os-chbar', 'aria-controls': 'os-ch-menu',
      'aria-label': hereTxt + ': the contents list' });
    chBar.appendChild(el('span', { 'class': 'os-chbar-t' }, (TITLES[slug] || slug).replace(/\*/g, '') + ' · ' + hereTxt));
    chBar.appendChild(el('span', { 'class': 'os-ch-caret', 'aria-hidden': 'true' }, '▾'));
    document.body.appendChild(chBar);
    chBar.addEventListener('click', function () { chOpen(chMenu.hidden || chAnchor !== chBar, chBar); });
    var chHead = document.querySelector('header.chapter') || crumb.parentNode;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        root.classList.toggle('os-chbar-on', !es[es.length - 1].isIntersecting);
        if (!chMenu.hidden && chAnchor === chBar && es[es.length - 1].isIntersecting) chOpen(false);
      }).observe(chHead);
    }
    function chLater(open, anchor) { clearTimeout(chTimer); chTimer = setTimeout(function () { chOpen(open, anchor); }, open ? 180 : 320); }
    chBtn.addEventListener('click', function () { chFocus = true; chOpen(chMenu.hidden || chAnchor !== chBtn, chBtn); });
    chMenu.addEventListener('keydown', function (e) {   // Tab leaves the menu: it closes, the focus goes back to the button
      if (e.key !== 'Tab') return;
      var links = chMenu.querySelectorAll('a[href], summary'), first = links[0], last = links[links.length - 1];
      if ((e.shiftKey && document.activeElement === first) || (!e.shiftKey && document.activeElement === last)) {
        e.preventDefault(); chOpen(false); chBtn.focus();
      }
    });
    if (window.matchMedia && window.matchMedia('(hover:hover)').matches) {
      chBtn.addEventListener('mouseenter', function () { chLater(true, chBtn); });
      crumbA.addEventListener('mouseenter', function () { chLater(true, crumbA); });
      [chBtn, crumbA, chMenu].forEach(function (x) { x.addEventListener('mouseleave', function () { chLater(false); }); });
      chMenu.addEventListener('mouseenter', function () { clearTimeout(chTimer); });
    }
    document.addEventListener('click', function (e) {
      if (!chMenu.hidden && !chMenu.contains(e.target) && !chBtn.contains(e.target) && !chBar.contains(e.target)) chOpen(false);
    });
    chMenu.addEventListener('click', function (e) {   // a link to a place on this same page: the page stays, so the menu closes
      var x = e.target.closest && e.target.closest('a[href]');
      if (x && x.hash && x.pathname === location.pathname) chOpen(false);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !chMenu.hidden) { chOpen(false); chBtn.focus(); } });
    window.addEventListener('scroll', function () { if (!chMenu.hidden && chAnchor === crumbA) chOpen(false); }, { passive: true });
  }
  // ---- search in this work (Hebrew or English) ----
  // The words are looked for in the index of the library search (/search/, repository openseforim/search), only in the
  // passages of this work: a question reads small files of the index, not the text of the work. It knows Hebrew prefixes,
  // plurals, other spellings, and words that do not stand side by side. "Also inside words" is the older way: it loads
  // the whole text (/<slug>/search.json, made by the work's own build) and compares letter by letter, so it also finds
  // a part of a word. It is used without a click when the index does not load or does not have this work yet.
  // The index is made once a day, so a work can be newer: the passage IDs never change, so its hits still open at the
  // right place; words added since then are found by "Also inside words" only, and the text for "not found" says so.
  if (slug) {
    var sBtn = el('button', { type: 'button', 'class': 'os-search-btn', 'aria-expanded': 'false', 'aria-controls': 'os-search',
      title: 'Search in this work only, in Hebrew or in English ( / )' });
    var sName = (TITLES[slug] || slug).replace(/\*/g, '');   // the short title of the work, without the italics marks
    sBtn.innerHTML = '<svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14"><circle cx="6.8" cy="6.8" r="4.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10.4 10.4 14.4 14.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg><span class="os-search-word">Search<span class="os-search-scope"> this work</span></span>';
    nav.appendChild(sBtn);
    var sBox = el('div', { 'class': 'os-search', id: 'os-search', role: 'dialog', 'aria-label': 'Search in this work' });
    sBox.hidden = true;
    var sIn = el('input', { type: 'search', 'class': 'os-search-in', placeholder: 'English or עברית',
      'aria-label': 'Search this work', autocomplete: 'off', spellcheck: 'false', dir: 'auto' });
    var sMsg = el('p', { 'class': 'os-search-msg', 'aria-live': 'polite' });
    var sOut = el('div', { 'class': 'os-search-out' });
    var sHead = el('p', { 'class': 'os-search-head' });
    sHead.innerHTML = 'Search in <b>' + ital(TITLES[slug] || slug) + '</b> <span>this work only</span>';
    var sFoot = el('p', { 'class': 'os-search-foot' });
    // the search in all the works (repository openseforim/search) takes over what is typed here
    var sAll = el('a', { href: '/search/' }, 'Search in all the works →');
    var sIns = el('button', { type: 'button', title: 'Compares letter by letter. Loads the whole text of the work.' }, 'Also inside words');
    sIns.hidden = true;
    sIns.addEventListener('click', function () { clearTimeout(sTimer); sRunAll(); });
    sFoot.appendChild(sAll); sFoot.appendChild(sIns);
    sAll.addEventListener('mousedown', function () { sAllTo(); });
    sAll.addEventListener('focus', function () { sAllTo(); });
    function sAllTo() { var v = sIn.value.trim(); sAll.href = '/search/' + (v ? '?q=' + encodeURIComponent(v) : ''); }
    sIn.setAttribute('aria-label', 'Search in ' + sName + ' (this work only)');
    sBox.appendChild(sHead); sBox.appendChild(sIn); sBox.appendChild(sMsg); sBox.appendChild(sOut); sBox.appendChild(sFoot);
    document.body.appendChild(sBox);
    var sData = null, sLoad = null, sLib = null, sTimer = null, sTurn = 0, sMore = null, S_MAX = 150;
    var sEsc = function (t) { return t.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    // [text for comparing, place of each of its characters in the original]; made only for the units that are shown
    var sNorm = function (t) { return t.normalize('NFD').replace(/־/g, ' ').replace(/[̀-֑ͯ-ֽֿ-ׇ]/g, '').toLowerCase(); };
    var sMap = function (t) {
      var out = '', map = [];
      for (var i = 0; i < t.length; i++) {
        var n = sNorm(t[i]);
        for (var k = 0; k < n.length; k++) { out += n[k]; map.push(i); }
      }
      return [out, map];
    };
    function sFetch() {
      if (!sLoad) {
        sMsg.textContent = 'Loading the text of the work…';
        var sGet = function (u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); };
        sLoad = sGet('/' + slug + '/search.json')
          .then(function (d) {
            d.u.forEach(function (u) { u[5] = sNorm(u[2]); u[6] = sNorm(u[3]); });
            sData = d; sMsg.textContent = '';
          });
        sLoad.catch(function () { sLoad = null; sMsg.textContent = 'Search is not available for this work.'; });
      }
      return sLoad;
    }
    function sSnip(orig, q) {  // the words around the first match, the match marked; all matches in the part marked
      var m = sMap(orig), at = m[0].indexOf(q);
      if (at < 0) return null;
      var a = m[1][at], b = m[1][at + q.length - 1] + 1;
      while (b < orig.length && sNorm(orig[b]) === '') b++;       // the points of the last letter
      var from = Math.max(0, a - 70), to = Math.min(orig.length, b + 110);
      if (from > 0) { var sp = orig.indexOf(' ', from); if (sp >= 0 && sp < a) from = sp + 1; }
      if (to < orig.length) { var sq = orig.lastIndexOf(' ', to); if (sq > b) to = sq; }
      return { html: (from > 0 ? '… ' : '') + sEsc(orig.slice(from, a)) + '<mark>' + sEsc(orig.slice(a, b)) + '</mark>' +
        sEsc(orig.slice(b, to)) + (to < orig.length ? ' …' : ''), hit: orig.slice(a, b) };
    }
    function sOpenLib() {
      if (!sLib) {
        sLib = Promise.all([import('/search/library.js'), import('/search/show.js')]).then(function (m) {
          return m[0].openLibrary('/search/index/').then(function (L) {
            if (!L.few) throw new Error('an older library.js');    // from the browser's cache
            return { L: L, show: m[1] };
          });
        });
        sLib.catch(function () { sLib = null; });
      }
      return sLib;
    }
    function sCount(n) { return n.toLocaleString('en-US') + (n === 1 ? ' passage' : ' passages'); }
    function sRun() {
      var raw = sIn.value.trim(), me = ++sTurn;
      sOut.innerHTML = ''; sMore = null; sMsg.textContent = '';
      sIns.hidden = sNorm(raw).length < 2;
      if (sIns.hidden) { sMsg.textContent = raw ? 'Type two letters or more.' : ''; return; }
      var slow = setTimeout(function () { if (me === sTurn) sMsg.textContent = 'Searching…'; }, 250);
      sOpenLib().then(function (x) {
        return me === sTurn && x.L.search(raw, { only: slug }).then(function (r) { return me === sTurn && sHits(x, r, me, raw); });
      }).then(function () { clearTimeout(slow); }, function (e) {
        clearTimeout(slow);
        if (me === sTurn) { console.warn('search index:', e); sRunAll(); }
      });
    }
    function sHits(x, r, me, raw) {
      var he = /[א-ת]/.test(raw), also = r.also.flat(), last = '', groups = [r.list, r.some], busy = false;
      sMsg.textContent = r.total
        ? sCount(r.total) + ' in ' + sName + (r.side && r.sure && r.side < r.total ? ', ' + r.side.toLocaleString('en-US') + ' with the words together' : '') + '.' +
          (also.length ? ' Also searched: ' + also.filter(function (y, i) { return also.indexOf(y) === i; }).slice(0, 6).join(', ') + '.' : '')
        : r.some.length ? 'No passage of ' + sName + ' has all the words. These have some of them.'
        : 'Not found in ' + sName + '. Try one word, or “Also inside words”: it reads the newest text, and finds parts of words.';
      var btn = el('button', { type: 'button', 'class': 'os-search-more' }, 'Show more');
      btn.addEventListener('click', function () { more(true); });
      // the first passages: as many as stand in four files of texts (about 28 KB each), at most ten; in two files when the
      // question itself was long, so that a first search stays under 0.5 MB; then more at a time
      function more(focus) {
        if (busy) return;
        busy = true;
        var g = groups[0].length ? 0 : 1, n = x.L.few(groups[g], last ? 8 : r.files > 9 ? 2 : 4, last ? 20 : 10), first = null;
        return x.L.read(groups[g].slice(0, n)).then(function (rows) {
          if (me !== sTurn) return;
          groups[g] = groups[g].slice(n);
          rows.forEach(function (u) {
            var src = x.show.excerpt(u.src, r.marks), en = x.show.excerpt(u.en, r.marks), s = (he ? src.n || !en.n : !en.n && src.n) ? src : en;
            var head = (g && r.total ? 'Some of the words · ' : '') + u.chapter;
            if (head !== last) { last = head; sOut.insertBefore(el('h3', { 'class': 'os-search-ch' }, head), btn.parentNode ? btn : null); }
            var a = el('a', { 'class': 'os-search-hit', href: base + u.page + '#' + (u.id || ':~:text=' + encodeURIComponent(s.hit).replace(/-/g, '%2D')) });
            if (u.id && s.hit) a.setAttribute('data-find', x.show.toFind(u, s.hit, r.marks).replace(/"page":"[^"]*"/, '"page":' + JSON.stringify(base + u.page)));
            var t = el('span', { 'class': 'os-search-sn' });
            if (s === src && /[א-תܐ-݊]/.test(s.hit || u.src.slice(0, 200))) { t.lang = 'he'; t.dir = 'rtl'; }
            t.appendChild(s.f);
            a.appendChild(t);
            sOut.insertBefore(a, btn.parentNode ? btn : null);
            first = first || a;
          });
          if (groups[0].length + groups[1].length) sOut.appendChild(btn); else { btn.remove(); sMore = null; }
          if (focus && first) first.focus();
          busy = false;
        }, function (e) { busy = false; if (!last) throw e; sMsg.textContent = 'More passages did not load. Try again.'; });
      }
      sMore = more;
      if (r.total + r.some.length) return more();
    }
    // letter by letter in the whole text of the work, also inside words
    function sRunAll() {
      var raw = sIn.value.trim(), q = sNorm(raw).replace(/\s+/g, ' '), me = ++sTurn;
      sOut.innerHTML = ''; sMore = null; sIns.hidden = true;
      sFetch().then(function () {
        if (me !== sTurn) return;   // the reader typed more
        var he = /[א-ת]/.test(q), hits = [], total = 0;
        sData.u.forEach(function (u) {
          var inEn = !he && u[5].indexOf(q) >= 0, inSrc = u[6].indexOf(q) >= 0;
          if (!inEn && !inSrc) return;
          total++;
          if (hits.length < S_MAX) hits.push([u, inEn]);
        });
        sMsg.textContent = total ? sCount(total) + ' of ' + sName + (total === 1 ? ' has' : ' have') + ' these letters, also inside words' + (total > S_MAX ? '; the first ' + S_MAX + ' are shown' : '') + '.'
          : 'These letters are not in ' + sName + '. Hebrew is compared without points; try one word, or part of a word.';
        var last = -1, frag = document.createDocumentFragment();
        hits.forEach(function (h) {
          var u = h[0], ch = sData.ch[u[0]], sn = sSnip(h[1] ? u[2] : u[3], q);
          if (!sn) return;
          if (u[0] !== last) { last = u[0]; frag.appendChild(el('h3', { 'class': 'os-search-ch' }, ch[1])); }
          // with an anchor: the link goes to the unit, and sShow() marks the words there (a text fragment would go
          // to the first place of the words on the page). Without one: a text fragment of the words found.
          var tf = u[1] ? u[1] : ':~:text=' + encodeURIComponent(sn.hit).replace(/-/g, '%2D');
          var aEl = el('a', { 'class': 'os-search-hit', href: base + ch[0] + '#' + tf });
          if (u[1]) aEl.setAttribute('data-find', JSON.stringify({ id: u[1], q: q, page: base + ch[0] }));
          var isHe = !h[1] && /[א-תܐ-݊]/.test(sn.hit);
          aEl.innerHTML = '<span class="os-search-sn"' + (isHe ? ' lang="he" dir="rtl"' : '') + '>' + sn.html + '</span>';
          frag.appendChild(aEl);
        });
        sOut.appendChild(frag);
        sOut.scrollTop = 0;
      }, function () {});
    }
    function sOpen(open) {
      if (open) {
        var r = sBtn.getBoundingClientRect();
        sBox.style.top = Math.round(Math.max(r.bottom, 40) + 6) + 'px';
        var cw = document.documentElement.clientWidth, bw = Math.min(544, cw - 16);
        sBox.style.right = Math.max(8, Math.min(Math.round(cw - r.right), cw - 8 - bw)) + 'px';
      }
      sBox.hidden = !open;
      sBtn.setAttribute('aria-expanded', String(open));
      if (open) { sIn.focus(); sIn.select(); sOpenLib().catch(function () {}); }
    }
    sBtn.addEventListener('click', function () { sOpen(sBox.hidden); });
    sIn.addEventListener('input', function () { sAllTo(); clearTimeout(sTimer); sTimer = setTimeout(sRun, 350); });
    sIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { clearTimeout(sTimer); sRun(); } });
    // the place found: the unit comes to the middle of the screen and the words are marked in it
    var sFound = null;
    function sShow(again) {
      var f = again || null;
      if (!f) try { f = JSON.parse(sessionStorage.getItem('os-find') || 'null'); sessionStorage.removeItem('os-find'); } catch (e) {}
      if (!f || location.pathname.replace(/\/$/, '/index.html') !== f.page.replace(/\/$/, '/index.html')) return;
      var box = document.getElementById(f.id);
      if (!box) return;
      sFound = f;
      if (!again) Array.prototype.forEach.call(document.querySelectorAll('mark.os-found'), function (m) {
        m.replaceWith(document.createTextNode(m.textContent));
      });
      var w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), nodes = [], n;
      while ((n = w.nextNode())) nodes.push(n);
      // f.q: the words side by side, as found; f.w (from the library search): each word found, marked wherever it stands
      var letter = /[\p{L}\p{N}]/u, best = null, bestIn = null;
      nodes.forEach(function (t) {
        if (!t.parentNode || t.parentNode.closest('script,style,button:not(.os-vref)' + (again ? ',mark' : ''))) return;   // a verse reference is a button
        if (again && !t.parentNode.closest('.os-vref')) return;
        var m = sMap(t.data), s = m[0], at = s.indexOf(f.q), hits = [];
        (f.w || []).forEach(function (x) {
          for (var i = s.indexOf(x); x && i >= 0; i = s.indexOf(x, i + x.length)) {
            if (!(i && letter.test(s[i - 1])) && !letter.test(s[i + x.length] || ' ')) hits.push([i, i + x.length]);
          }
        });
        if (!f.w && at >= 0) hits.push([at, at + f.q.length]);
        hits.sort(function (x, y) { return y[0] - x[0] || y[1] - x[1]; });
        var end = Infinity;                                        // from the last to the first: the places before stay right
        hits.forEach(function (h) {
          if (h[1] > end) return;
          end = h[0];
          var a = m[1][h[0]], b = m[1][h[1] - 1] + 1;
          while (b < t.data.length && sNorm(t.data[b]) === '') b++;
          var r = document.createRange(), mk = el('mark', { 'class': 'os-found' });
          r.setStart(t, a); r.setEnd(t, b);
          try { r.surroundContents(mk); } catch (e) { return; }
          if (at >= 0 && h[0] >= at && h[0] < at + f.q.length && (!best || bestIn === t)) { best = mk; bestIn = t; }  // the first place
        });
      });
      if (again) return;
      box.classList.add('os-found-in');
      // to the best place, and again after the load (the browser or the sentence view goes to the address then),
      // unless the reader has scrolled
      var goal = best || box.querySelector('mark.os-found'), moved = false;
      if (goal) goal.classList.add('os-found-goal');
      var go = function () { if (!moved) (goal || box).scrollIntoView({ block: 'center' }); };
      ['wheel', 'touchstart', 'keydown'].forEach(function (z) { addEventListener(z, function () { moved = true; }, { once: true, passive: true }); });
      setTimeout(go, 60);
      if (document.readyState !== 'complete') addEventListener('load', function () { setTimeout(go, 60); });
    }
    sOut.addEventListener('scroll', function () { if (sMore && sOut.scrollTop + sOut.clientHeight > sOut.scrollHeight - 200) sMore(); }, { passive: true });
    sOut.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (!a) return;
      var f = a.getAttribute('data-find');
      if (f) { try { sessionStorage.setItem('os-find', f); } catch (x) {} }
      sOpen(false);
      if (f && a.pathname === location.pathname) setTimeout(function () { sShow(); }, 30);   // the same page: no load follows
    });
    sShow();
    // os-verses.js writes the references of the page new, a little later; the marks in them are made again
    document.addEventListener('os-refs', function () { if (sFound) sShow(sFound); });
    document.addEventListener('click', function (e) {
      if (!sBox.hidden && !sBox.contains(e.target) && !sBtn.contains(e.target)) sOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !sBox.hidden) { sOpen(false); sBtn.focus(); return; }
      var t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
      if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); sOpen(true); }
    });
  }
  // ---- display panel: theme, text size, Hebrew font (one choice for all works) ----
  // The choice is applied before the page paints by the early script that tools/postbuild.py writes in <head>.
  var SIZES = [['s', 'A−', 'Smaller'], ['', 'A', 'Normal'], ['l', 'A+', 'Larger'], ['xl', 'A++', 'Largest']];
  // [key, label, CSS family, (not used: the old Google Fonts parameter)]; the default ('') is Noto Serif Hebrew
  var HEFONTS = [['', 'Noto Serif', '"Noto Serif Hebrew"', 'Noto+Serif+Hebrew:wght@400;600'],
    ['frank', 'Frank Ruhl', '"Frank Ruhl Libre"', 'Frank+Ruhl+Libre:wght@400;600'],
    ['david', 'David', '"David Libre"', 'David+Libre:wght@400;500'],
    ['device', 'Device font', '"SBL Hebrew","Ezra SIL","Taamey Frank CLM","Frank Ruehl CLM",David,"Times New Roman"', '']];
  var SAMPLE = 'בְּרֵאשִׁית בָּרָא אֱלֹהִים';
  var ownPalette = root.classList.contains('os-own-palette');
  function fontLink() {}  // the font faces are in os.css (self-hosted); the browser fetches a face when it is used
  var disp = el('button', { type: 'button', 'class': 'os-disp-btn', 'aria-expanded': 'false', 'aria-controls': 'os-disp',
    'aria-label': 'Display settings', title: 'Theme, text size and Hebrew font, for all works' });
  disp.innerHTML = '<span aria-hidden="true" class="os-aa">Aa</span><span class="os-disp-word">Display</span>';
  inner.appendChild(disp);

  var panel = el('div', { 'class': 'os-disp', id: 'os-disp', role: 'dialog', 'aria-label': 'Display settings' });
  panel.hidden = true;
  function row(label) {
    var r = el('div', { 'class': 'os-disp-row' });
    r.appendChild(el('div', { 'class': 'os-disp-label' }, label));
    panel.appendChild(r);
    return r;
  }
  var sel = el('select', { id: 'os-theme-sel', name: 'os-theme', 'aria-label': 'Colour theme' });
  [['auto', 'Auto (as device)'], ['light', 'Light'], ['paper', 'Paper'], ['dark', 'Dark']].forEach(function (o) {
    sel.appendChild(el('option', { value: o[0] }, o[1]));
  });
  sel.value = theme === '' ? 'auto' : theme;
  sel.addEventListener('change', function () { set(KEY, sel.value); apply(sel.value); });
  row('Theme').appendChild(sel);
  if (!ownPalette) {  // Defus keeps its own type
    var curSize = root.getAttribute('data-os-size') || '';
    var sg = el('div', { 'class': 'os-seg', role: 'group', 'aria-label': 'Text size' });
    SIZES.forEach(function (z) {
      var b = el('button', { type: 'button', title: z[2], 'aria-pressed': String(z[0] === curSize) }, z[1]);
      b.addEventListener('click', function () {
        if (z[0]) root.setAttribute('data-os-size', z[0]); else root.removeAttribute('data-os-size');
        set('os-size', z[0]);
        Array.prototype.forEach.call(sg.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      });
      sg.appendChild(b);
    });
    row('Text size').appendChild(sg);
    var curHe = root.getAttribute('data-os-he') || '';
    var fg = el('div', { 'class': 'os-fonts', role: 'radiogroup', 'aria-label': 'Hebrew font' });
    HEFONTS.forEach(function (f) {
      var b = el('button', { type: 'button', role: 'radio', 'aria-checked': String(f[0] === curHe) });
      b.appendChild(el('span', { 'class': 'os-fname' }, f[1]));
      var smp = el('span', { 'class': 'os-fsample', lang: 'he', dir: 'rtl' }, SAMPLE);
      smp.style.fontFamily = f[2] + ',serif';
      b.appendChild(smp);
      b.addEventListener('click', function () {
        fontLink(f[3]);
        if (f[0]) root.setAttribute('data-os-he', f[0]); else root.removeAttribute('data-os-he');
        set('os-he', f[0]);
        Array.prototype.forEach.call(fg.children, function (x) { x.setAttribute('aria-checked', String(x === b)); });
      });
      fg.appendChild(b);
    });
    row('Hebrew font').appendChild(fg);
  }
  // A row of buttons in the display panel; the choice is kept in localStorage[key] and set as the attribute attr on
  // <html> (the early script in <head> restores os-width, os-mv, os-cols, os-mn, os-refs before the page paints).
  var seg = function (label, key, attr, opts, after) {
    var cur = get(key) || '';
    if (cur) root.setAttribute(attr, cur);
    var g = el('div', { 'class': 'os-seg os-seg-text', role: 'group', 'aria-label': label });
    opts.forEach(function (z) {
      var b = el('button', { type: 'button', 'aria-pressed': String(z[0] === cur), title: z[2] }, z[1]);
      b.addEventListener('click', function () {
        if (z[0]) root.setAttribute(attr, z[0]); else root.removeAttribute(attr);
        set(key, z[0]);
        Array.prototype.forEach.call(g.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        if (after) after(z[0]);
      });
      g.appendChild(b);
    });
    var rw = row(label);
    rw.classList.add('os-row-' + key.replace(/^os-/, ''));
    rw.appendChild(g);
    return rw;
  };
  // "Columns" (os-width, one choice for all works): '' wide, 'narrow', 'narrowest' (assets/os.css: the two columns
  // close together; in the narrowest the Hebrew column is narrower than the English, as its lines are shorter)
  var WIDTHS = [['', 'Wide', 'The full width of the page'], ['narrow', 'Narrow', 'The two texts close together'],
    ['narrowest', 'Narrowest', 'The two columns side by side in the middle of the page, with little space between them']];
  // Sentence pairs (issue #18): a row with class "segd" has <span class="s" data-s="N"> around each sentence group
  // in both columns. Pointing at a sentence lights up its pair; "Rows: Sentences" shows each pair as its own line.
  var segRows = document.querySelectorAll('.row.segd');
  if (segRows.length) {
    var saved = [];
    function sentences(on) {
      root.classList.toggle('os-sent', on);
      Array.prototype.forEach.call(segRows, function (r, k) {
        if (on && saved[k] === undefined) {
          saved[k] = r.innerHTML;
          var en = r.querySelector('p.en'), he = r.querySelector('p.he');
          var es = en.querySelectorAll('span.s'), hs = he.querySelectorAll('span.s');
          var frag = document.createDocumentFragment();
          for (var n = 0; n < es.length; n++) {
            var pair = el('div', { 'class': 'os-pair' });
            var pe = en.cloneNode(false), ph = he.cloneNode(false);
            pe.appendChild(es[n]);
            if (hs[n]) ph.appendChild(hs[n]);
            pair.appendChild(pe); pair.appendChild(ph);
            frag.appendChild(pair);
          }
          r.removeChild(en); r.removeChild(he);
          r.appendChild(frag);
        } else if (!on && saved[k] !== undefined) {
          r.innerHTML = saved[k];
          saved[k] = undefined;
        }
      });
    }
    // Rows that the editor divided into lines (Even Boḥan: .row.segd.lined) are short line pairs in the Sentences
    // view: there "Columns" can bring the two columns together, as in the line-aligned readers below.
    var widthRow = null;
    var showWidth = function () { if (widthRow) widthRow.hidden = !root.classList.contains('os-sent'); };
    var curRows = get('os-rows') === 'sent' ? 'sent' : 'para';
    var rg = el('div', { 'class': 'os-seg os-seg-text', role: 'group', 'aria-label': 'Rows' });
    [['para', 'Paragraphs'], ['sent', 'Sentences']].forEach(function (z) {
      var b = el('button', { type: 'button', 'aria-pressed': String(z[0] === curRows),
        title: z[0] === 'sent' ? 'Each sentence on its own line, beside its translation' : 'One paragraph per row, as printed' }, z[1]);
      b.addEventListener('click', function () {
        set('os-rows', z[0]);
        var hash = location.hash;
        sentences(z[0] === 'sent');
        showWidth();
        Array.prototype.forEach.call(rg.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        if (hash) { var t = document.getElementById(hash.slice(1)); if (t) t.scrollIntoView(); }
      });
      rg.appendChild(b);
    });
    row('Rows').appendChild(rg);
    if (curRows === 'sent') {
      sentences(true);
      // the page has another length now: go to the address (#note) again, when the reader did not scroll before that
      if (location.hash) {
        var moved = false, mark = function () { moved = true; };
        ['wheel', 'touchstart', 'keydown'].forEach(function (z) { addEventListener(z, mark, { once: true, passive: true }); });
        addEventListener('load', function () {
          setTimeout(function () {
            var g = document.querySelector('.os-found-goal');      // a word found by the search goes before its passage
            var t = moved ? null : g || document.getElementById(decodeURIComponent(location.hash.slice(1)));
            if (t) t.scrollIntoView(g ? { block: 'center' } : undefined);
          }, 150);
        });
      }
    }
    if (document.querySelector('.row.segd.lined') && !document.querySelector('.blk .row')) {
      widthRow = seg('Columns', 'os-width', 'data-os-width', WIDTHS);
      showWidth();
    }
    function light(ev, on) {
      var s = ev.target.closest && ev.target.closest('.row.segd span.s');
      if (!s) return;
      var r = s.closest('.row');
      Array.prototype.forEach.call(r.querySelectorAll('span.s[data-s="' + s.getAttribute('data-s') + '"]'), function (x) {
        x.classList.toggle('os-s-on', on);
      });
    }
    document.addEventListener('mouseover', function (ev) { light(ev, true); });
    document.addEventListener('mouseout', function (ev) { light(ev, false); });
  }
  // "Text: Both, Original, English" in every reader whose rows have the two texts (the choice is kept for all works).
  // Not on a page where most rows are one-line entries (.li: the name lists of Zunz, Namen).
  var allRows = document.querySelectorAll('main .row'), twoTexts = 0;
  Array.prototype.forEach.call(allRows, function (r) { if (!r.classList.contains('li') && r.querySelector('.he,.cell.de') && r.querySelector('.en')) twoTexts++; });
  if (twoTexts && twoTexts * 2 >= allRows.length) {
    root.classList.add('os-two');
    seg('Text', 'os-cols', 'data-os-cols',
      [['', 'Both', 'The original text and the English side by side'], ['he', 'Original', 'The original text only'],
       ['en', 'English', 'The English translation only']], function () { document.dispatchEvent(new CustomEvent('os-margin')); });
  }
  // "Transliteration: On tap, In the line" on a page whose Greek, Arabic, Syriac words have one (oskit.translit:
  // span.nl[data-tr]). Not where the reader has its own switch for it (Hierozoicon, Lewysohn).
  if (document.querySelector('.nl[data-tr]') && !document.querySelector('[data-toggle="show-tr"]')) {
    seg('Transliteration', 'os-tr', 'data-os-tr',
      [['', 'On tap', 'Point at a Greek, Arabic or Syriac word, or tap it, to see it in Latin or Hebrew letters'],
       ['1', 'In the line', 'The transliteration stands in brackets after each word']]);
  }
  // Line-aligned readers (Immanuel, Taḥkemoni: .blk .row, short lines). "Columns: Narrow" brings the two columns
  // together; "Bible verses: In the margin" shows the Hebrew of the Bible references beside each line on a wide
  // screen (assets/os-verses.js reads the verses from /assets/tanakh/<Book>.json, a book at a time, when a row comes
  // into view). Both choices are kept for all such works.
  if (document.querySelector('.blk .row')) {
    var marginNote = el('p', { 'class': 'os-disp-note' });
    var marginFits = function () {   // as the media queries of assets/os.css
      var tight = root.hasAttribute('data-os-width') || root.hasAttribute('data-os-cols');
      var scan = root.classList.contains('os-scan-on');   // the scan panel takes up to 700 px of the window
      return window.matchMedia('(min-width:' + ((tight ? 1240 : 1500) + (scan ? 700 : 0)) + 'px)').matches;
    };
    var marginSay = function () {
      var on = root.hasAttribute('data-os-mv') || root.hasAttribute('data-os-mn');
      marginNote.hidden = !on || marginFits();
      var tight = root.hasAttribute('data-os-width') || root.hasAttribute('data-os-cols');
      var alone = window.matchMedia('(min-width:' + (tight ? 1240 : 1500) + 'px)').matches;   // fits with no scan panel
      marginNote.textContent = (alone && root.classList.contains('os-scan-on'))
        ? 'The margin is hidden while the scan panel is open: this window is not wide enough for both. Close the scan to see the margin.'
        : window.matchMedia('(min-width:1240px)').matches
        ? 'The margin does not fit beside wide columns in this window. Choose Columns: Narrow, or make the window wider.'
        : 'The margin needs a wider window (1240 px or more). In this window a click on a reference shows the verse.';
    };
    var marginChanged = function () { document.dispatchEvent(new CustomEvent('os-margin')); marginSay(); };
    window.addEventListener('resize', marginSay);
    document.addEventListener('os-margin', marginSay);   // also sent by os-scan.js when the scan panel opens or closes
    seg('Columns', 'os-width', 'data-os-width', WIDTHS, function () { marginSay(); });
    if (document.querySelector('.blk .row span.ref')) {
      seg('References', 'os-refs', 'data-os-refs',
        [['', 'Shown', 'The references in gray brackets are shown'], ['off', 'Hidden', 'A clean reading text, without the references']]);
      seg('Bible verses', 'os-mv', 'data-os-mv',
        [['', 'On click', 'A click on a reference shows its text'],
         ['1', 'In the margin', 'The Hebrew of each verse beside its line (wide screens)']], marginChanged);
    }
    if (document.querySelector('.blk .row a.warn[href^="#n"]')) {
      seg('Notes', 'os-mn', 'data-os-mn',
        [['', 'At the end', 'A click on a note mark goes to the note at the end of the page'],
         ['1', 'In the margin', 'Each note beside its line (wide screens)']], marginChanged);
    }
    panel.appendChild(marginNote);
    marginSay();
  }
  var moreLinks = el('p', { 'class': 'os-disp-links' });
  [['/search/', 'Search all works'], ['/contents/', 'All contents'], ['/about/', 'About'], ['/help/', 'Help'], ['/next/', 'Planned works'], ['/resources/', 'Resources']].forEach(function (x) {
    moreLinks.appendChild(el('a', { href: x[0] }, x[1]));
  });
  panel.appendChild(moreLinks);
  // UX 8: a line number is the door to the link and the citation of the line: it says so
  Array.prototype.forEach.call(document.querySelectorAll('a.ln[href^="#"]'), function (a) {
    var t = 'Line ' + a.textContent.trim() + ': link and citation';
    a.title = t; a.setAttribute('aria-label', t);
  });
  // Notes: a visible way back to the text. A note reference is <a href="#NOTE" id="REF"> in the text; the readers
  // link the note back with <a href="#REF"> (mostly its number, which did not look like a way back; in Mishnat
  // Eretz Yisrael it stood in the line-number gutter). That link gets a ↩ and says what it does.
  (function () {
    var done = [];
    Array.prototype.forEach.call(document.querySelectorAll('a[href^="#"][id]'), function (ref) {
      var note = document.getElementById(decodeURIComponent(ref.getAttribute('href').slice(1)));
      if (!note || note === ref || note.contains(ref) || done.indexOf(note) >= 0) return;
      var back = null;
      Array.prototype.forEach.call(note.querySelectorAll('a[href^="#"]'), function (a) {
        if (!back && decodeURIComponent(a.getAttribute('href').slice(1)) === ref.id) back = a;
      });
      if (!back) return;
      done.push(note);
      back.classList.add('os-fnlink');  // os.css keeps it visible on a phone, where .ln is hidden
      back.title = 'Back to the text';
      back.setAttribute('aria-label', 'Note ' + back.textContent.trim() + ': back to the text');
      if (/[↩↑⤴]/.test(note.textContent)) return;  // the reader shows an arrow already
      back.appendChild(el('span', { 'class': 'os-fnback', 'aria-hidden': 'true' }, '↩'));
    });
  })();
  function placePanel() {  // the panel is fixed, under the button, wherever the button is (strip or reader bar)
    var r = disp.getBoundingClientRect();
    panel.style.top = Math.round(r.bottom + 6) + 'px';
    panel.style.right = Math.max(8, Math.round(document.documentElement.clientWidth - r.right)) + 'px';
  }
  function openPanel(open) {
    if (open && !ownPalette) HEFONTS.forEach(function (f) { fontLink(f[3]); });  // load the samples
    if (open) placePanel();
    panel.hidden = !open;
    disp.setAttribute('aria-expanded', String(open));
  }
  disp.addEventListener('click', function () { openPanel(panel.hidden); });
  document.addEventListener('click', function (e) {
    if (!panel.hidden && !panel.contains(e.target) && !disp.contains(e.target)) openPanel(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !panel.hidden) { openPanel(false); disp.focus(); }
  });

  strip.appendChild(inner);
  document.body.insertBefore(strip, document.body.firstChild);
  // "Skip to text": the first stop for keyboard users, to the page's <main> (or the first heading's block)
  var mainEl = document.querySelector('main, [role="main"]') ||(document.querySelector('h1') || {}).parentNode;
  if (mainEl && mainEl !== document.body) {
    if (!mainEl.id) mainEl.id = 'os-main';
    if (!mainEl.hasAttribute('tabindex')) mainEl.setAttribute('tabindex', '-1');
    document.body.insertBefore(el('a', { 'class': 'os-skip', href: '#' + mainEl.id }, 'Skip to text'), strip);
  }
  document.body.insertBefore(panel, strip.nextSibling);

  // hide the readers' own theme selects and size buttons (the display panel replaces them)
  var own = document.querySelectorAll('select#theme, .size[aria-label="Text size"]');
  for (var j = 0; j < own.length; j++) {
    var s = own[j], wrap = s.closest('label') || s;
    wrap.classList.add('os-hidden');
  }
  window.addEventListener('resize', function () { if (!panel.hidden) placePanel(); });
  window.addEventListener('scroll', function () { if (!panel.hidden) placePanel(); }, { passive: true });

  // ---- floating header ----
  // A reader with its own sticky bar (Emden .bar, Lewysohn nav.where) gets the Display button in that bar, so it
  // stays in reach while reading: where the reader's old theme select was, or at the end. Other pages: the strip
  // itself floats (html.os-float). Decided once, at load (Emden's bar is not sticky on a phone).
  var sticky = null;
  Array.prototype.some.call(document.querySelectorAll('body > .bar, .bar, nav.where'), function (b) {
    var p = getComputedStyle(b).position;
    if ((p === 'sticky' || p === 'fixed') && b.offsetParent !== null) { sticky = b; return true; }
    return false;
  });
  if (sticky) {
    var oldSel = sticky.querySelector('select#theme');
    disp.classList.add('os-disp-inbar');
    var before = sticky.querySelector('form[role="search"]') || (oldSel && (oldSel.closest('label') || oldSel));
    if (before) before.parentNode.insertBefore(disp, before);
    else (sticky.querySelector('.barin') || sticky).appendChild(disp);
    root.classList.add('os-has-bar');
  } else if (!ownPalette) {
    root.classList.add('os-float');
  }

  // ---- the work: data and footer ----
  // tools/postbuild.py writes the footer (edition, citation, downloads, corrections) into every page, with the
  // work's data in <script id="os-work">; here only what needs a browser: the "accessed" date, the copy and PDF
  // buttons, and the "Start reading" button. A page without that block falls back to work.json (no footer).
  // the site's home page: one "Continue reading" line, for the work read most recently (from the reading progress below)
  var cont = document.getElementById('os-cont');
  if (cont && !slug) {
    var best = null;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k.indexOf('os-last:') !== 0) continue;
        var s2 = k.slice(8), v = JSON.parse(localStorage.getItem(k) || 'null');
        if (v && v.p && TITLES[s2] && (!best || (v.d || 0) > (best[1].d || 0))) best = [s2, v];
      }
    } catch (e) { best = null; }
    if (best) {
      var a = el('a', { href: '/' + best[0] + '/' + best[1].p });
      a.innerHTML = ital(TITLES[best[0]]) + ': ';
      a.appendChild(document.createTextNode(best[1].t.replace(/^(Chapter|Gate|Part) [A-Za-z0-9-]+[:.] /, '') + ' →'));
      cont.appendChild(document.createTextNode('Continue reading: '));
      cont.appendChild(a);
      cont.hidden = false;
    }
  }
  if (!slug) return;
  // the work's home page (its contents page) gets a prominent "Start reading" button, from work.json "start"
  var isHome = location.pathname === base || location.pathname === base + 'index.html';
  if (isHome) document.documentElement.classList.add('os-home');

  function startButton(w) {
    if (!w.start || document.querySelector('a.os-start')) return;
    var b = document.querySelector('a.cta') || el('a');  // a reader's own call-to-action is promoted, not doubled
    b.href = w.start;
    b.className = 'os-start';
    b.innerHTML = 'Start reading' + (w.start_label ? ': ' + ital(w.start_label) : '') + ' <span aria-hidden="true">→</span>';
    var h1 = document.querySelector('h1');
    var head = h1 && h1.closest('header');
    if (head) head.appendChild(b);
    else if (h1) h1.parentNode.insertBefore(b, h1.nextElementSibling && /^P$/.test(h1.nextElementSibling.tagName)
      ? h1.nextElementSibling.nextSibling : h1.nextSibling);
    else document.body.insertBefore(b, document.body.firstChild);
  }

  // ---- reading progress, kept in this browser only: the last page read and the pages seen, per work ----
  // A chapter page records itself; the home page shows "Continue: …" beside "Start reading" and, in a contents
  // list marked .os-toc, a ✓ on the pages seen (the volume or section of the last page is opened).
  var here = location.pathname.slice(base.length) || 'index.html';
  var KLAST = 'os-last:' + slug, KSEEN = 'os-seen:' + slug;
  function seenList() { try { return JSON.parse(get(KSEEN) || '[]'); } catch (e) { return []; } }
  if (!isHome && !document.querySelector('meta[name="robots"][content*="noindex"]') && /\.html$/.test(here) && !/^(introduction|background|about|abbreviations|404)\b/.test(here)) {
    var h = document.querySelector('h1');
    set(KLAST, JSON.stringify({ p: here, t: h ? h.textContent.replace(/\s+/g, ' ').trim().slice(0, 140) : here, d: Date.now() }));
    var s = seenList();
    if (s.indexOf(here) < 0) { s.push(here); set(KSEEN, JSON.stringify(s.slice(-3000))); }
  }
  function progress(w) {
    var last = null;
    try { last = JSON.parse(get(KLAST) || 'null'); } catch (e) { last = null; }
    var seen = seenList();
    Array.prototype.forEach.call(document.querySelectorAll('.os-toc a[href]'), function (a) {
      var href = a.getAttribute('href');
      if (seen.indexOf(href) >= 0) { a.classList.add('os-seen'); a.title = 'You opened this part on this device'; }
      if (last && href === last.p) { var d = a.closest('details'); if (d) d.open = true; }
    });
    var tocEl = document.querySelector('.os-toc');
    if (tocEl && tocEl.querySelector('a.os-seen') && !document.querySelector('.os-toc-legend')) {
      tocEl.parentNode.insertBefore(el('p', { 'class': 'os-toc-legend' }, '✓ a part that you opened on this device'), tocEl.nextSibling);
    }
    if (!last || last.p === w.start) return;
    var start = document.querySelector('a.os-start');
    var c = el('a', { href: last.p, 'class': 'os-continue' });
    c.textContent = 'Continue: ' + last.t + ' →';
    if (start) start.parentNode.insertBefore(c, start.nextSibling);
  }

  function footer(w) {
    if (workLink && w.short_title) workLink.innerHTML = ital(w.short_title);
    var f = document.querySelector('footer.os-foot');
    if (!f) return;
    var acc = ' (accessed ' + today() + ')';
    var cp = f.querySelector('.os-acc');
    if (cp) cp.textContent = acc;
    var cite = plain((w.cite || (w.title + '. Open Seforim')) + '. ' +
      (w.doi ? 'https://doi.org/' + w.doi : 'https://openseforim.org' + base) + acc + '.');
    var btn = f.querySelector('button.os-copy');
    if (btn) {
      btn.hidden = false;
      btn.addEventListener('click', function () {
        var done = function () { btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = 'Copy citation'; }, 1600); };
        if (navigator.clipboard) navigator.clipboard.writeText(cite).then(done, function () {});
      });
    }
    // this chapter as PDF: the browser's print dialog with the print stylesheet of os.css (issue #15)
    Array.prototype.forEach.call(f.querySelectorAll('.os-chap, .os-pdfw'), function (x) { x.hidden = false; });
    Array.prototype.forEach.call(f.querySelectorAll('a.os-pdf'), function (x) {
      x.addEventListener('click', function (ev) { ev.preventDefault(); window.print(); });
    });
    reportLink = f.querySelector('a.os-report-link');
  }

  function initWork() {
    var data = document.getElementById('os-work'), w = null;
    try { w = data && JSON.parse(data.textContent); } catch (e) { w = null; }
    function go(w) {
      if (!w) return;
      work = w;
      if (isHome) { startButton(w); progress(w); }
      footer(w);
      showPassage(true);  // page opened at an address: a passage only, not a note or note mark
    }
    if (w) go(w);
    else fetch(base + 'work.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; })
      .then(go).catch(function () {});
  }

  // ---- cite this passage: a bar for the passage in the address (#anchor) ----
  var work = null, bar = null, reportLink = null;
  // a new GitHub issue on the "Report a mistake" form (correction.yml in the org repo openseforim/.github), with
  // the title (work, chapter, passage) and the passage link filled in
  function issueUrl(where, url) {
    var title = 'Correction: ' + plain(work.short_title || work.title) + ': ' + where;
    return work.repo + '/issues/new?template=correction.yml&title=' + encodeURIComponent(title) +
      '&passage=' + encodeURIComponent(url);
  }
  // the same report as an e-mail, for a reader with no GitHub account
  function mailUrl(where, url) {
    return 'mailto:' + REPORT_MAIL + '?subject=' + encodeURIComponent('Correction: ' + plain(work.short_title || work.title) + ': ' + where) +
      '&body=' + encodeURIComponent('Passage: ' + url + '\n\nWhat is wrong:\n\nWhat it should be:\n');
  }
  function passageLabel(t, id) {
    if (t.getAttribute('data-label')) return t.getAttribute('data-label');
    var m;
    if ((m = /^l(\d+)$/.exec(id))) return 'line ' + m[1];
    if ((m = /^s(\d+)$/.exec(id))) return slug === 'meor-einayim' || slug === 'barhebraeus' ? 'segment ' + m[1] : '§ ' + m[1];
    if ((m = /^s(\d+)-(\d+)$/.exec(id))) return '§ ' + m[1] + ', paragraph ' + m[2];
    if ((m = /^p(\d+)$/.exec(id)) && slug === 'hyman') return 'paragraph ' + m[1];
    if ((m = /^p(\d+)$/.exec(id)) && slug === 'bochart') return 'paragraph ' + (+m[1] + 1);
    var h = t.querySelector('h1,h2,h3,h4');
    return h ? h.textContent.replace(/\s+/g, ' ').trim().slice(0, 80) : '#' + id;
  }
  function chapterTitle() {
    var h = document.querySelector('h1');
    if (!h || location.pathname.replace(/index\.html$/, '') === base) return '';
    h = h.cloneNode(true);
    Array.prototype.forEach.call(h.querySelectorAll('.sub, small'), function (s) { s.remove(); });
    return h.textContent.replace(/\s+/g, ' ').trim();
  }
  function copyBtn(label, value) {
    var b = el('button', { type: 'button', 'class': 'os-copy' }, label);
    b.addEventListener('click', function () {
      if (navigator.clipboard) navigator.clipboard.writeText(value).then(function () {
        b.textContent = 'Copied'; setTimeout(function () { b.textContent = label; }, 1600);
      }, function () {});
    });
    return b;
  }
  function showPassage(onLoad) {
    closePassage();
    if (reportLink && work && work.repo) {
      var ch0 = chapterTitle();
      reportLink.href = issueUrl(ch0 || 'whole work', location.origin + location.pathname);
    }
    var id = decodeURIComponent(location.hash.slice(1));
    if (!work || !id || id === 'notes' || id === 'top' || id === 'os-main') return;
    var t = document.getElementById(id);
    if (!t || t.closest('footer, .os-foot, nav')) return;
    if (onLoad === true && !isPassage(t)) return;
    var label = passageLabel(t, id), ch = chapterTitle();
    var url = location.origin + location.pathname + '#' + encodeURIComponent(id);
    var c = plain(work.cite || work.title) + '. ' + (ch ? ch + ', ' : '') + label + '. ' + url + ' (accessed ' + today() + ').' +
      (work.doi ? ' https://doi.org/' + work.doi : '');
    bar = el('div', { 'class': 'os-passage', role: 'region', 'aria-label': 'Cite this passage' });
    bar.appendChild(el('span', { 'class': 'os-passage-label', title: (ch ? ch + ', ' : '') + label },
      label.charAt(0).toUpperCase() + label.slice(1)));
    bar.appendChild(copyBtn('Copy citation', c));
    bar.appendChild(copyBtn('Copy link', url));
    if (work.repo) {
      var where = (ch ? ch + ', ' : '') + label;
      var rl = el('a', { 'class': 'os-copy os-report', href: issueUrl(where, url), target: '_blank', rel: 'noopener' }, 'Report a mistake');
      bar.appendChild(rl);
      if (REPORT_MAIL) bar.appendChild(el('a', { 'class': 'os-copy os-report', href: mailUrl(where, url) }, 'Report by e-mail'));
      if (reportLink) reportLink.href = issueUrl(where, url);
    }
    var x = el('button', { type: 'button', 'class': 'os-passage-x', 'aria-label': 'Close' }, '×');
    x.addEventListener('click', closePassage);
    bar.appendChild(x);
    document.body.appendChild(bar);
    root.classList.add('os-passage-on');  // os.css: room under the text, so that the bar covers none of it
  }
  // references in [gray brackets] or Sefaria links: a click shows the text (assets/os-verses.js, loaded only when needed)
  if (document.querySelector('span.ref, a.ref[href*="sefaria.org/"], a.ref[data-ref]')) {
    var vs = document.createElement('script');
    vs.src = '/assets/os-verses.js';
    vs.defer = true;
    // a click on a Sefaria link before that file has come: wait for it, do not leave the page
    window.osRefEarly = function (ev) {
      var a = ev.target.closest && ev.target.closest('a.ref[href*="sefaria.org/"], a.ref[data-ref]');
      if (!a || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      ev.preventDefault(); window.osRefWaiting = a;
    };
    document.addEventListener('click', window.osRefEarly);
    vs.onerror = function () {
      document.removeEventListener('click', window.osRefEarly);
      if (window.osRefWaiting) location.href = window.osRefWaiting.href;
    };
    document.head.appendChild(vs);
  }

  // page markers with scans: the "Scan" button and panel (assets/os-scan.js, loaded only when needed)
  if (document.querySelector('a.pg, a.pb, a.scanlink, [data-scan-img], a[href*="archive.org/details/"][href*="/page/n"]')) {
    var sc = document.createElement('script');
    sc.src = '/assets/os-scan.js';
    sc.defer = true;
    // on a phone, a tap on a page marker before that file has come: wait for it, do not leave for the library
    window.osScanEarly = function (ev) {
      var a = ev.target.closest && ev.target.closest('a.pg, a.pb, a.scanlink');
      if (!a || !window.matchMedia('(max-width: 999px)').matches || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      ev.preventDefault(); window.osScanWaiting = a;
    };
    document.addEventListener('click', window.osScanEarly);
    sc.onerror = function () {
      document.removeEventListener('click', window.osScanEarly);
      if (window.osScanWaiting) location.href = window.osScanWaiting.href;
    };
    document.head.appendChild(sc);
  }

  // The bar opens only when the reader asks for this passage: a permalink (a link inside its own target,
  // such as a paragraph number) is clicked, or the page opens at a passage address. Footnote jumps, the
  // jump back from a note, and Back/Forward do not open it.
  function closePassage() { if (bar) { bar.remove(); bar = null; } root.classList.remove('os-passage-on'); }
  function isPassage(t) {
    return t && !t.matches('a, sup, span, li') && !t.closest('ol, ul, aside, .notes, footer, .os-foot, nav');
  }
  var lastLink = null;
  window.addEventListener('hashchange', function () {
    var l = lastLink; lastLink = null;
    var t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (l && t && t.contains(l)) showPassage(); else closePassage();
  });
  document.addEventListener('click', function (e) {
    var l = e.target.closest && e.target.closest('a[href^="#"]');
    if (bar && !bar.contains(e.target) && !l) closePassage();
    if (!l) return;
    lastLink = l;
    var own = document.getElementById(decodeURIComponent(l.getAttribute('href').slice(1)));
    if (own && own.contains(l) && isPassage(own)) {  // the browser scrolls the passage to its scroll margin: that is where it is now
      own.style.scrollMarginTop = (own.getBoundingClientRect().top - (parseFloat(getComputedStyle(root).scrollPaddingTop) || 0)) + 'px';
      setTimeout(function () {   // not before the browser has drawn the page two times: a slow phone scrolls late
        requestAnimationFrame(function () { requestAnimationFrame(function () { own.style.scrollMarginTop = ''; }); });
      }, 400);
    }
    if (l.getAttribute('href') === location.hash) {  // same anchor clicked again: no hashchange
      lastLink = null;
      var t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (t && t.contains(l)) setTimeout(showPassage, 0);
    }
  }, true);
  initWork();

  // Shared files (/assets/*.css, *.js) are linked with no ?v= stamp, so a change of one of them needs no change in
  // the pages of the works. The server lets a browser keep a file for 10 minutes. After the page is shown, each
  // shared file of this page is read twice: the copy the browser has (no network), then the server's copy (a short
  // "not changed" answer most times; this also puts a new copy in the browser's store for the next page). When the
  // two differ, a style sheet is put in again at once; a script is new from the next page.
  function freshen() {
    if (!window.fetch || !window.Promise) return;
    var seen = {};
    Array.prototype.forEach.call(
      document.querySelectorAll('link[rel="stylesheet"][href^="/assets/"], script[src^="/assets/"]'), function (el) {
        var url = (el.getAttribute('href') || el.getAttribute('src')).split('?')[0];
        if (seen[url]) return;
        seen[url] = 1;
        var mine;
        fetch(url, { cache: 'force-cache' }).then(function (r) { return r.ok ? r.text() : null; }).then(function (t) {
          mine = t;
          return mine === null ? null : fetch(url, { cache: 'no-cache' });
        }).then(function (r) { return r && r.ok ? r.text() : null; }).then(function (now) {
          if (now === null || now === mine || el.tagName !== 'LINK' || !el.parentNode) return;
          var n = document.createElement('link');
          n.rel = 'stylesheet';
          n.href = url + '?v=' + Date.now().toString(36);
          n.onload = function () { if (el.parentNode) el.parentNode.removeChild(el); };
          el.parentNode.insertBefore(n, el.nextSibling);
        }).catch(function () {});
      });
  }
  // GitHub issue forms ("Report a mistake", "Suggest a work", "Send a better scan", ...) open in a new tab, so the
  // reader keeps their place in the text. Also links that os.js itself adds or rewrites later (the passage bar).
  function newTab(a) {
    if (!a || !/^https:\/\/github\.com\/[^#?]+\/issues\/new\b/.test(a.href || '')) return;
    a.target = '_blank';
    if (!/\bnoopener\b/.test(a.rel || '')) a.rel = ((a.rel || '') + ' noopener').trim();
  }
  Array.prototype.forEach.call(document.querySelectorAll('a[href*="/issues/new"]'), newTab);
  document.addEventListener('click', function (ev) { newTab(ev.target.closest && ev.target.closest('a[href]')); }, true);

  // ---- a note opens at its place ----
  // A click on a note mark shows the note in a box at the mark (on a phone: a sheet at the lower edge), so the reader
  // keeps their place. The list of notes at the end of the page stays, and the box has a link to it. The readers have
  // these marks: a.warn (#n7), sup > a (#fn-7, #tn-a), a.fn (#en-n7, #de-n7). A page without scripts, and a click with
  // Ctrl, Shift or Cmd, follow the link as before.
  var npop = null, nmark = null;
  function noteBox(a) {   // the element that holds the note of a mark; null = this link is not a note mark
    var id = decodeURIComponent((a.getAttribute('href') || '').slice(1));
    var t = id && document.getElementById(id);
    if (!t) return null;
    var box = t.closest('li, .fnrow, .row');
    if (!box || box.contains(a)) return null;
    // a real note: an item of a list of notes, or a row that has its link back to the text
    if (!box.matches('.fnrow') && !box.querySelector('.fnback, .fnup, .os-fnlink, a.back') &&
        !box.closest('#notes, .notes, .tn-list, .trans-notes, .notes-blk')) return null;
    return box;
  }
  function closeNote(refocus) {
    if (npop) { npop.remove(); npop = null; }
    if (nmark) { nmark.setAttribute('aria-expanded', 'false'); if (refocus) nmark.focus({ preventScroll: true }); nmark = null; }
  }
  function placeNote() {
    if (!npop || !nmark) return;
    var body = npop.querySelector('.os-npop-body');
    npop.style.cssText = ''; body.style.maxHeight = '';
    if (innerWidth < 600) { npop.classList.add('os-npop-sheet'); return; }
    npop.classList.remove('os-npop-sheet');
    var r = nmark.getBoundingClientRect(), w = Math.min(460, innerWidth - 24);
    npop.style.width = w + 'px';
    npop.style.left = Math.max(12, Math.min(r.left + scrollX - 24, scrollX + document.documentElement.clientWidth - w - 12)) + 'px';
    var below = innerHeight - r.bottom - 20, above = r.top - 66, room = Math.max(below, above), h = npop.offsetHeight;
    if (h > room) { body.style.maxHeight = Math.max(100, body.offsetHeight - (h - room)) + 'px'; h = npop.offsetHeight; }
    npop.style.top = (h > below && above > below ? r.top + scrollY - h - 6 : r.bottom + scrollY + 6) + 'px';
  }
  function openNote(a, box, byKey) {
    closeNote(false);
    var c = box.cloneNode(true);
    // out: the links back to the text, the number in the margin, page numbers of the print, and all ids
    var ref = '#' + (a.id || (a.closest('sup[id]') || {}).id || '');
    Array.prototype.forEach.call(c.querySelectorAll('a[href^="#"]'), function (x) {
      if (x.matches('.ln, .fnback, .fnup, .os-fnlink, .back') || (ref !== '#' && x.getAttribute('href') === ref)) x.remove();
    });
    Array.prototype.forEach.call(c.querySelectorAll('.os-mv, .fnpage'), function (x) { x.remove(); });
    Array.prototype.forEach.call(c.querySelectorAll('[id]'), function (x) { x.removeAttribute('id'); });
    nmark = a;
    a.setAttribute('aria-expanded', 'true');
    var label = 'Note ' + a.textContent.replace(/[⚠\s*()\[\]]/g, '');
    npop = el('div', { 'class': 'os-npop', role: 'dialog', 'aria-label': label, tabindex: '-1' });
    var head = el('div', { 'class': 'os-npop-h' });
    head.appendChild(el('b', {}, label));
    var go = el('a', { 'class': 'os-npop-go', href: a.getAttribute('href') }, 'In the list of notes ↓');
    go.addEventListener('click', function () { setTimeout(function () { closeNote(false); }, 0); });
    head.appendChild(go);
    var x = el('button', { type: 'button', 'class': 'os-npop-x', 'aria-label': 'Close' }, '×');
    x.addEventListener('click', function () { closeNote(true); });
    head.appendChild(x);
    npop.appendChild(head);
    var body = el('div', { 'class': 'os-npop-body' });
    while (c.firstChild) body.appendChild(c.firstChild);
    npop.appendChild(body);
    document.body.appendChild(npop);
    placeNote();
    if (byKey) npop.focus({ preventScroll: true });
  }
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t.closest) return;
    var a = t.closest('a.warn[href^="#"], sup a[href^="#"], a.fn[href^="#"]');
    var box = a && !ev.defaultPrevented && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey && !ev.altKey ? noteBox(a) : null;
    if (box) {
      ev.preventDefault();
      if (a === nmark) closeNote(true); else openNote(a, box, ev.detail === 0);
      return;
    }
    if (npop && !npop.contains(t) && !t.closest('.os-vpop')) closeNote(false);
  });
  document.addEventListener('keydown', function (ev) {   // Escape: first a verse opened out of the note, then the note
    if (ev.key === 'Escape' && npop && !document.querySelector('.os-vpop')) closeNote(true);
  }, true);
  window.addEventListener('resize', placeNote);

  // ---- a passage with an ID but no link of its own (Hyman, the paragraphs of Lewysohn): a small # at its end ----
  if (slug) Array.prototype.forEach.call(document.querySelectorAll('main .row[id]:not(.note):not(.fnrow)'), function (r) {
    if (r.querySelector('a[href="#' + r.id + '"]')) return;
    var en = r.querySelectorAll('.en p, p.en'), at = en[en.length - 1];
    if (!at) return;
    var t = 'Link and citation of this passage';
    at.appendChild(document.createTextNode(' '));
    at.appendChild(el('a', { 'class': 'os-self', href: '#' + r.id, title: t, 'aria-label': t }, '#'));
  });

  // ---- a phone: the door to the link, citation and report of a passage ----
  // The number of a passage is hidden there. With few passages on the page, each one shows it as a small button at its
  // end. With many (verse, dictionaries) it shows on the passage that the reader taps.
  (function () {
    // a.os-pn = the number of a passage (its link goes to its own row); in some readers a.ln is also a note's link back
    var lns = Array.prototype.filter.call(document.querySelectorAll('main .row > a.ln[href^="#"]'), function (a) {
      return decodeURIComponent(a.getAttribute('href').slice(1)) === a.parentNode.id;
    });
    lns.forEach(function (a) { a.classList.add('os-pn'); });
    if (!lns.length) return;
    root.classList.add(lns.length > 120 ? 'os-ln-tap' : 'os-ln-all');
    if (lns.length <= 120) return;
    document.addEventListener('click', function (ev) {
      if (!ev.target.closest || ev.target.closest('a, button, input, select, .os-npop, .os-vpop, .os-passage')) return;
      var row = ev.target.closest('main .row'), old = document.querySelector('.row.os-tapped');
      if (old) old.classList.remove('os-tapped');
      if (row && row !== old && !String(getSelection())) row.classList.add('os-tapped');
    });
  })();

  // ---- long pages: back to the top; the button shows while the reader scrolls up ----
  (function () {
    if (ownPalette || document.documentElement.scrollHeight < innerHeight * 5) return;
    var top = el('button', { type: 'button', 'class': 'os-top', hidden: '' }, '↑ Top'), last = scrollY, wait = false;
    top.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'auto' });
      top.hidden = true;
      var m = document.querySelector('.os-skip'); if (m) m.focus({ preventScroll: true });
    });
    document.body.appendChild(top);
    window.addEventListener('scroll', function () {
      if (wait) return;
      wait = true;
      requestAnimationFrame(function () {
        wait = false;
        var y = scrollY;
        if (Math.abs(y - last) < 8) return;
        top.hidden = !(y < last && y > innerHeight * 3);
        last = y;
      });
    }, { passive: true });
  })();

  if (document.readyState === 'complete') setTimeout(freshen, 1500);
  else window.addEventListener('load', function () { setTimeout(freshen, 1500); });
})();
