// Shiftarc's site. Everything here is an extra: without it every page is whole.
const d = document, root = d.documentElement, $ = (s, e = d) => e.querySelector(s), $$ = (s, e = d) => [...e.querySelectorAll(s)];
root.classList.remove('nojs');

// the app for the reader's device: Apple's store or the Android file; on any other computer both stay
const ua = navigator.userAgent, mine = /Android/i.test(ua) ? 'android' : /iPhone|iPad|iPod|Macintosh/.test(ua) ? 'apple' : '';
if (mine) $$('[data-for]').forEach(x => x.hidden = x.dataset.for !== mine);

// the reader's language, offered and not forced
try {
  const box = $('.suggest'), want = (navigator.languages || [navigator.language]).map(l => l.slice(0, 2).replace('iw', 'he')).find(l => $(`.lang a[lang=${l}]`));
  if (box && want && want !== root.lang && !localStorage.getItem('lang')) {
    const to = $(`.lang a[lang=${want}]`), a = $('a', box);
    a.href = to.href + location.hash; a.lang = want; a.dir = to.dir; a.textContent = to.dataset.say; box.hidden = false;
    a.onclick = () => localStorage.setItem('lang', want);
    $('button', box).onclick = () => { box.hidden = true; localStorage.setItem('lang', root.lang); };
  }
  $$('.lang a').forEach(a => a.addEventListener('click', () => localStorage.setItem('lang', a.lang)));
} catch {}
d.addEventListener('click', e => $$('.lang[open]').forEach(l => l.contains(e.target) || (l.open = false)));
d.addEventListener('keydown', e => e.key === 'Escape' && $$('.lang[open]').forEach(l => { l.open = false; $('summary', l).focus(); }));

// the first screen: the sun is dragged through the day, and the sky and the shift follow
const hero = $('.hero');
if (hero) {
  const T = JSON.parse($('#arc-words').textContent), track = $('.track'), orb = $('[role=slider]'), rtl = root.dir === 'rtl', big = $('.read b'), say = $('.read span');
  const X = h => { const x = h / 24 * 100; return rtl ? 100 - x : x; }, Y = h => 50 - 42 * Math.cos((h - 13) / 24 * 2 * Math.PI);
  const sky = [[0, '#1d1f5c', '#14163f', '#0d0e2b', 1], [4.8, '#3a3f9c', '#2a2b75', '#1d1f5c', 1], [6.2, '#ffd9a8', '#ffb58e', '#f59a94', 0], [9, '#dcf2ff', '#b4dffb', '#93cdf6', 0], [13, '#c9e9ff', '#9fd4f9', '#84c2f5', 0],
    [17, '#dcefff', '#ffe0b8', '#ffc498', 0], [18.6, '#ffcf9a', '#f9ab98', '#ee8fa4', 0], [19.6, '#5b46b8', '#43399a', '#2c2670', 1], [22, '#2c2b78', '#1d1f5c', '#0d0e2b', 1], [24, '#1d1f5c', '#14163f', '#0d0e2b', 1]];
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const shifts = [[7, 15, T.morning], [23, 31, T.night]];
  const span = m => { const h = Math.floor(m / 60), n = m % 60; return (h && n ? T.hm : h ? T.hh : T.mm).replace('{h}', h).replace('{m}', n); };
  let at = 7;
  const show = h => {
    at = h = Math.max(0, Math.min(23.75, Math.round(h * 4) / 4));
    orb.style.left = X(h) + '%'; orb.style.top = Y(h) + '%';
    const i = Math.max(1, sky.findIndex(s => s[0] >= h)), p = sky[i - 1], q = sky[i], k = (h - p[0]) / (q[0] - p[0] || 1);
    ['--a', '--b', '--c'].forEach((v, n) => { const x = rgb(p[n + 1]), y = rgb(q[n + 1]); hero.style.setProperty(v, `rgb(${x.map((c, j) => Math.round(c + (y[j] - c) * k))})`); });
    const night = p[4] + (q[4] - p[4]) * k > .5;
    hero.classList.toggle('night', night);
    hero.style.setProperty('--stars', night ? 1 : 0); hero.style.setProperty('--hink', night ? '#fff' : h > 8 && h < 16.5 ? '#0b2c66' : '#3f1026');
    const m = h * 60, now = shifts.map(s => [s, h < s[1] - 24 ? m + 1440 : m]).find(([s, t]) => t >= s[0] * 60 && t < s[1] * 60);
    const next = shifts.find(s => s[0] > h);
    const line = now ? T.on.replace('{s}', now[0][2]).replace('{t}', span(now[0][1] * 60 - now[1])) : T.before.replace('{s}', next[2]).replace('{t}', span(next[0] * 60 - m));
    const clock = `${String(Math.floor(h)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    big.textContent = clock; say.textContent = line;
    orb.setAttribute('aria-valuenow', m); orb.setAttribute('aria-valuetext', `${clock}. ${say.textContent}`);
  };
  const move = e => { const r = track.getBoundingClientRect(), x = (e.clientX - r.left) / r.width; show((rtl ? 1 - x : x) * 24); };
  track.addEventListener('pointerdown', e => { track.setPointerCapture(e.pointerId); move(e); });
  track.addEventListener('pointermove', e => track.hasPointerCapture(e.pointerId) && move(e));
  orb.addEventListener('keydown', e => {
    const n = { ArrowRight: rtl ? -.25 : .25, ArrowLeft: rtl ? .25 : -.25, ArrowUp: .25, ArrowDown: -.25, PageUp: 1, PageDown: -1 }[e.key];
    if (n) show(at + n); else if (e.key === 'Home') show(0); else if (e.key === 'End') show(24); else return;
    e.preventDefault();
  });
  const t = new Date(); show(t.getHours() + t.getMinutes() / 60); // the visitor's own hour
}

// the guide: covers, then one chapter at a time, with a search through all of them
const guide = $('.guide');
if (guide) {
  const chaps = $$('.chap'), covers = $('.covers'), find = $('.find'), none = $('.none'), head = $('.page header');
  if (new URLSearchParams(location.search).has('app')) root.classList.add('inapp');
  const open = first => {
    const c = chaps.find(c => '#' + c.id === location.hash);
    chaps.forEach(x => { x.toggleAttribute('hidden', x !== c); if (x !== c && c) x.setAttribute('hidden', 'until-found'); else if (x !== c) x.setAttribute('hidden', 'until-found'); });
    head.hidden = covers.hidden = !!c;
    if (!first) { scrollTo(0, 0); (c ? $('h2', c) : $('h1')).focus({ preventScroll: true }); }
  };
  $$('.chap h2, .page h1').forEach(h => h.tabIndex = -1);
  chaps.forEach(c => c.addEventListener('beforematch', () => { history.replaceState(null, '', '#' + c.id); setTimeout(() => open(true)); }));
  addEventListener('hashchange', () => open());
  find.hidden = false; open(true);
  const norm = s => s.toLowerCase().replaceAll('ё', 'е'), words = chaps.map(c => norm(c.textContent));
  find.oninput = () => {
    const q = norm(find.value).split(/\s+/).filter(Boolean).map(w => w.length > 5 ? w.slice(0, -2) : w.length > 4 ? w.slice(0, -1) : w);
    let n = 0;
    $$('li', covers).forEach((li, i) => { const ok = q.every(w => words[i].includes(w)); li.hidden = !ok; n += ok; });
    none.hidden = n > 0;
  };
}
