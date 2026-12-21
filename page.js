{
const $ = i => document.getElementById(i), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const H = (i, a, f) => { if ($(i)) $(i).innerHTML = a.map(f).join(''); };
const fire = el => el.dispatchEvent(new Event('input', { bubbles: true }));
const esc = s => s.replace(/&/g, '&amp;');
const live = !document.body.dataset.page; // exported pages carry data-page and use real links

// ---------- home page lists
H('logos', [['starbucks', 'Starbucks'], ['chevron', 'Chevron'], ['cintas', 'Cintas'], ['newmark-knight-frank', 'Newmark Knight Frank'], ['drexel-university', 'Drexel University'], ['twin-eagle', 'Twin Eagle'], ['ku-resources', 'KU Resources, Inc.'], ['british-airways', 'British Airways'], ['att', 'AT&amp;T'], ['hampton-university', 'Hampton University']],
  ([f, n]) => `<li><img src="img/client-${f}.png" alt="${n}"></li>`);
if (live) {
  H('days', [1, 2, 3, 4, 5, 6, 7], d => `<span>Day ${d}</span>`);
  H('cats', SITE.services, s => `<div class="cat"><h3><a href="#services-${s.slug}">${PAGES.plain(s.title)}</a></h3><div>${s.items.map(x => `<button type="button" class="m" data-pick="${esc(x.name)}" aria-pressed="false">${esc(x.name)}</button>`).join('')}</div></div>`);
  H('il', SITE.industries, e => `<li><h3><a href="#industries-${e.slug}">${PAGES.plain(e.title)}</a></h3><p>${esc(e.blurb)}</p></li>`);
  H('st', SITE.states, ([n, s, t]) => `<li><h3>${n}${s ? `<span>${s}</span>` : ''}</h3><ul>${t.map(x => `<li data-t="${x[0]}">${x[0]}</li>`).join('')}</ul></li>`);
}

// ---------- materials picked for the quote
const picks = [];
const sync = () => $$('[data-pick]').forEach(b => {
  const on = picks.includes(b.dataset.pick);
  b.setAttribute('aria-pressed', on);
  if (b.closest('.items')) b.textContent = on ? 'Added' : 'Add to quote';
});
const toggle = t => {
  const w = $('waste'), head = picks.join('; ');
  // keep whatever the visitor typed after the picked materials
  const own = (w.value.startsWith(head) ? w.value.slice(head.length) : w.value).replace(/^[;\s]+/, '');
  picks.includes(t) ? picks.splice(picks.indexOf(t), 1) : picks.push(t);
  w.value = [picks.join('; '), own].filter(Boolean).join('; ');
  fire(w); sync();
  $('tray').hidden = !picks.length;
  $('tn').textContent = `${picks.length} material${picks.length > 1 ? 's' : ''} added`;
};

if ($('look')) $('look').oninput = e => {
  const q = e.target.value.trim().toLowerCase().replace(/\?+$/, '').replace(/(ies|s)$/, '');
  const cs = new Set;
  $$('.cat').forEach(c => {
    const h = c.querySelector('h3').textContent;
    let any = !q || h.toLowerCase().includes(q);
    if (q && any) cs.add(h);
    $$('.m', c).forEach(b => {
      const y = !!q && b.textContent.toLowerCase().includes(q);
      b.classList.toggle('hit', y);
      if (y) { any = true; cs.add(h); }
    });
    c.classList.toggle('off', !any);
  });
  $('hit').classList.toggle('no', !!q && !cs.size);
  $('hit').textContent = !q ? 'Tap any material below to add it to your quote.'
    : cs.size ? `Yes. Listed under ${[...cs].join(', ').toLowerCase()}.`
    : 'Not listed by that name. Call (855) 754-3598 and ask us.';
};

// ---------- service map
const land = (d, f) => `<path d="${d}" fill="${f}" stroke="#e4edf9" stroke-width="2.5"/>`;
const drawMaps = () => $$('svg[data-map]:empty').forEach(m => m.innerHTML =
  land(MAP.near, '#cddbf0') + land(MAP.ny, '#00419a') + land(MAP.pa, '#0a55bd') + land(MAP.nj, '#1c7400') +
  [['New York', 300, 205], ['Pennsylvania', 118, 432]].map(([n, x, y]) => `<text class="sn" x="${x}" y="${y}" text-anchor="middle">${n}</text>`).join('') +
  SITE.states.flatMap(s => s[2]).map(([n, lon, lat, d, out]) => {
    const x = (lon + 80.6) * 74.314, y = (45.1 - lat) * 100;
    const tx = { l: x - 10, r: out, u: x + 4, d: x }[d], an = { l: 'end', r: 'start' }[d] || 'middle', ty = y + { l: 5, r: 5, u: -11, d: 19 }[d];
    return `<g class="t" data-t="${n}">${out ? `<path d="M${x} ${y}H${out - 4}"/>` : ''}<circle class="pt" cx="${x}" cy="${y}" r="5.5"/><text x="${tx}" y="${ty}" text-anchor="${an}"${out ? ' class="out"' : ''}>${n}</text></g>`;
  }).join(''));
drawMaps();
const hover = on => e => {
  const t = e.target.closest?.('li[data-t],a[data-town]');
  if (t) $$(`.t[data-t="${t.dataset.t || t.dataset.town}"]`).forEach(g => g.classList.toggle('on', on));
  const p = on && e.target.closest?.('[data-ph]');
  if (p) $('swap').src = $('swap').src.replace(/[^/]+$/, p.dataset.ph + '.jpg');
};
document.addEventListener('mouseover', hover(true));
document.addEventListener('mouseout', hover(false));
document.addEventListener('focusin', hover(true));

// ---------- quote builder
H('ty', [['steel', '55-gallon steel drum'], ['poly', '55-gallon poly drum'], ['d30', '30-gallon drum'], ['pail', '5-gallon pail'], ['tote', 'Tote (275 / 330 gallon)'], ['box', 'Cubic yard box'], ['bulk', 'Bulk / tanker'], ['other', 'Other / not sure']],
  ([v, n], i) => `<label><input type="radio" name="ty" id="ty-${v}" value="${v}"${i ? '' : ' checked'}><span>${n}</span></label>`);
const cap = () => {
  const t = document.querySelector('[name=ty]:checked'), q = Math.max(1, Math.min(999, +$('qty').value || 1));
  $('cap').textContent = `${q} × ${t.nextElementSibling.textContent}, ${$('freq').value.toLowerCase()}`;
  const im = $('load'), src = im.src.replace(/[^/]+$/, `load-${t.value}.jpg`);
  if (im.src !== src) im.src = src;
};
let touched = false; // once the visitor sets the load, page changes leave it alone
$('form').addEventListener('input', e => { if (/^(ty-|qty)/.test(e.target.id)) touched = true; cap(); });
$('form').addEventListener('change', cap);
const step = d => { $('qty').value = Math.max(1, Math.min(999, (+$('qty').value || 0) + d)); fire($('qty')); };
$('less').onclick = () => step(-1);
$('more').onclick = () => step(1);
const preset = load => {
  if (touched) return;
  $('ty-' + (load || 'steel')).checked = true;
  $('qty').value = load === 'bulk' ? 1 : load === 'box' ? 4 : 12;
  cap();
};
preset(document.body.dataset.load);

if ($('ask')) $('ask').onsubmit = e => {
  e.preventDefault();
  const v = $('start').value.trim();
  if (v) {
    $('waste').value = v;
    const n = v.match(/\b(\d{1,3})\b(?=\D*(drum|tote|pail|box))/i);
    if (n) {
      $('qty').value = n[1];
      const k = { drum: 'steel', tote: 'tote', pail: 'pail', box: 'box' }[n[2].toLowerCase()];
      $('ty-' + k).checked = true;
      touched = true;
    }
    fire($('waste'));
  }
  $('quote').scrollIntoView();
  $(v ? 'state' : 'waste').focus({ preventScroll: true });
};
// TODO when going live: post these fields to the company's inbox or CRM
$('form').onsubmit = e => { e.preventDefault(); $('done').hidden = false; };

const quoteSeen = new IntersectionObserver(e => { $('tray').style.visibility = e[0].isIntersecting ? 'hidden' : ''; });
quoteSeen.observe($('quote'));

// About is a section of the home page: mark its menu item while it fills the middle of the screen
if ($('about')) new IntersectionObserver(e => {
  $$('header nav a[href$="#about"]').forEach(a => a.classList.toggle('here', e[e.length - 1].isIntersecting));
}, { rootMargin: '-45% 0px -45%' }).observe($('about'));

// ---------- Services, Industries and Markets submenus: hover with a mouse, arrow button for touch and keyboard
$$('.dd').forEach(d => {
  const b = d.querySelector('button');
  let wait;
  const set = on => { clearTimeout(wait); d.classList.toggle('open', on); b.setAttribute('aria-expanded', on); };
  const later = (on, ms) => { clearTimeout(wait); wait = setTimeout(set, ms, on); };
  b.onclick = () => set(!d.classList.contains('open'));
  if (d.closest('#menu')) return;
  // short pauses: no flash as the pointer crosses the menu, no slamming shut if it slips off
  d.onpointerenter = e => { if (e.pointerType === 'mouse') later(true, 90); };
  d.onpointerleave = e => { if (e.pointerType === 'mouse') later(false, 160); };
  // with a mouse the panel is already open, so clicking the arrow must not close it
  b.onclick = e => set(e.detail && d.matches(':hover') && matchMedia('(hover:hover)').matches ? true : !d.classList.contains('open'));
  d.addEventListener('focusout', e => { if (e.relatedTarget && !d.contains(e.relatedTarget)) set(false); });
  d.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  document.addEventListener('pointerdown', e => { if (!d.contains(e.target)) set(false); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !d.classList.contains('open')) return;
    if (d.contains(document.activeElement)) b.focus();
    set(false);
  });
});

// ---------- clicks shared by every page
document.addEventListener('click', e => {
  const b = e.target.closest('[data-pick]');
  if (b) return toggle(b.dataset.pick);
  const a = e.target.closest('a');
  if (!a) return;
  if (a.closest('#menu')) $('menu').open = false;
  if (a.dataset.town) { $('city').value = a.dataset.town; $('state').value = a.dataset.state; fire($('city')); fire($('state')); $('qh').textContent = `Your ${a.dataset.town} pickup, quoted today.`; }
  const h = a.getAttribute('href');
  if (h === '#quote') { e.preventDefault(); $('quote').scrollIntoView(); }
  else if (live && h[0] === '#' && h === location.hash) { e.preventDefault(); route(); }
});

// ---------- single-file preview: the hash picks the page
const homeTitle = document.title, homeQuote = [$('qh').textContent, $('ql').textContent];
let shown = 'home';
function route() {
  const k = decodeURIComponent(location.hash.slice(1)), p = PAGES.get(k), jump = t => scrollTo({ top: t, behavior: 'instant' });
  if (!p && k && !$('home').contains($(k)) && k !== 'top') return; // an anchor on the current page
  const [h, l] = p ? p.quote : homeQuote;
  if (p && shown !== k) $('view').innerHTML = p.html;
  if (!p) $('view').innerHTML = '';
  shown = p ? k : 'home';
  $('home').hidden = !!p; $('view').hidden = !p;
  document.title = p ? p.title : homeTitle;
  $('qh').textContent = h; $('ql').textContent = l;
  $$('header nav a').forEach(a => { const t = a.getAttribute('href').slice(1); p && !a.matches('.all') && [k, k.split('-')[0]].includes(t) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  drawMaps(); sync(); preset(p?.load);
  const s = !p && k && k !== 'top' && $(k);
  s ? s.scrollIntoView({ behavior: 'instant' }) : jump(0);
}
if (live) { addEventListener('hashchange', route); if (location.hash) route(); }
}
