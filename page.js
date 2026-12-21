{
const $ = i => document.getElementById(i), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const H = (i, a, f) => { if ($(i)) $(i).innerHTML = a.map(f).join(''); };
const fire = el => el.dispatchEvent(new Event('input', { bubbles: true }));
const esc = s => s.replace(/&/g, '&amp;');
const live = !document.body.dataset.page; // exported pages carry data-page and use real links

// ---------- a refresh starts at the top of the page; Back and Forward still return to where you were
if (performance.getEntriesByType('navigation')[0]?.type === 'reload') {
  const top = () => scrollTo({ top: 0, behavior: 'instant' });
  history.scrollRestoration = 'manual';
  if (!live && location.hash) history.replaceState(history.state, '', location.pathname + location.search);
  top();
  addEventListener('load', () => { top(); setTimeout(() => history.scrollRestoration = 'auto', 300); });
}

// ---------- home page lists
H('logos', [['starbucks', 'Starbucks'], ['chevron', 'Chevron'], ['cintas', 'Cintas'], ['newmark-knight-frank', 'Newmark Knight Frank'], ['drexel-university', 'Drexel University'], ['twin-eagle', 'Twin Eagle'], ['ku-resources', 'KU Resources, Inc.'], ['british-airways', 'British Airways'], ['att', 'AT&amp;T'], ['hampton-university', 'Hampton University']],
  ([f, n]) => `<li><img src="img/client-${f}.png" alt="${n}" loading="lazy"></li>`);
if (live) {
  H('days', [1, 2, 3, 4, 5, 6, 7], d => `<span>Day ${d}</span>`);
  H('cats', SITE.services, s => `<div class="cat"><h3><a href="#services-${s.slug}">${PAGES.plain(s.title)}</a></h3><div>${s.items.map(x => `<button type="button" class="m" data-pick="${esc(x.name)}" aria-pressed="false">${esc(x.name)}</button>`).join('')}</div></div>`);
  H('il', SITE.industries, e => `<li><h3><a href="#industries-${e.slug}">${PAGES.plain(e.title)}</a></h3><p>${esc(e.blurb)}</p></li>`);
  H('st', SITE.states, ([n, s, t]) => `<li><h3>${n}${s ? `<span>${s}</span>` : ''}</h3><ul>${t.map(x => `<li data-t="${x[0]}, ${n}">${x[0]}</li>`).join('')}</ul></li>`);
}

// ---------- quote draft: what the visitor has picked so far, kept for this browser tab only.
// Contact details are never stored.
const KEY = 'hw-draft';
let draft;
const readDraft = () => {
  draft = { picks: [], waste: '', ty: '', qty: '', hz: '', freq: '', city: '', state: '', town: '', load: '', ...draft };
  try { Object.assign(draft, JSON.parse(sessionStorage.getItem(KEY))); } catch {}
};
const saveDraft = () => { try { sessionStorage.setItem(KEY, JSON.stringify(draft)); } catch {} };
readDraft();
const parts = () => draft.waste.split(/;\s*/).map(x => x.trim()).filter(Boolean);
const sync = () => {
  $$('[data-pick]').forEach(b => {
    const on = draft.picks.includes(b.dataset.pick);
    b.setAttribute('aria-pressed', on);
    if (b.closest('.items')) b.textContent = on ? 'Added' : 'Add to quote';
  });
  const n = draft.picks.length;
  $('tray').hidden = !n || !!$('form');
  $('tn').textContent = `${n} material${n === 1 ? '' : 's'} added`;
};
const toggle = t => {
  const on = draft.picks.includes(t);
  draft.picks = on ? draft.picks.filter(x => x !== t) : [...draft.picks, t];
  draft.waste = (on ? parts().filter(x => x !== t) : [...parts(), t]).join('; ');
  saveDraft(); sync();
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
  land(MAP.near, '#cddbf0') + land(MAP.pa, '#0a55bd') + land(MAP.nj, '#1c7400') + land(MAP.md, '#00419a') + land(MAP.nc, '#00419a') + land(MAP.ga, '#0a55bd') +
  [['Pennsylvania', 400, 82], ['North Carolina', 368, 474], ['Georgia', 108, 628], ['Maryland', 622, 222, 1]].map(([n, x, y, out]) => `<text class="sn${out ? ' out' : ''}" x="${x}" y="${y}" text-anchor="${out ? 'start' : 'middle'}">${n}</text>`).join('') +
  SITE.states.flatMap(s => s[2].map(t => [s[0], ...t])).map(([s, n, lon, lat, tx, ty, an, out]) => {
    const x = ((lon + 85.7) * 51.2).toFixed(1), y = ((42.45 - lat) * 64).toFixed(1);
    return `<g class="t" data-t="${n}, ${s}">${out ? `<path d="M${x} ${y}L${an === 'end' ? tx + 4 : tx - 4} ${ty - 5}"/>` : ''}<circle class="pt" cx="${x}" cy="${y}" r="4.5"/><text x="${tx}" y="${ty}" text-anchor="${an}"${out ? ' class="out"' : ''}>${n}</text></g>`;
  }).join(''));
drawMaps();
const hover = on => e => {
  const t = e.target.closest?.('li[data-t],a[data-town]');
  if (t) $$(`.t[data-t="${t.dataset.t || `${t.dataset.town}, ${t.dataset.state}`}"]`).forEach(g => g.classList.toggle('on', on));
  const p = on && e.target.closest?.('[data-ph]');
  if (p) $('swap').src = $('swap').src.replace(/[^/]+$/, p.dataset.ph + '.jpg');
};
document.addEventListener('mouseover', hover(true));
document.addEventListener('mouseout', hover(false));
document.addEventListener('focusin', hover(true));

// ---------- quote page
const cap = () => {
  const t = document.querySelector('[name=ty]:checked'), q = Math.max(1, Math.min(999, +$('qty').value || 1));
  $('cap').textContent = `${q} × ${t.nextElementSibling.textContent}, ${$('freq').value.toLowerCase()}`;
  const im = $('load'), src = im.src.replace(/[^/]+$/, `load-${t.value}.jpg`);
  if (im.src !== src) im.src = src;
};
const fill = () => {
  $('waste').value = draft.waste;
  // until the visitor sets a container, suggest the usual one for the last service or industry they read about
  const load = draft.ty || draft.load || 'steel';
  $('ty-' + load).checked = true;
  $('qty').value = draft.qty || (load === 'bulk' ? 1 : load === 'box' ? 4 : 12);
  if (draft.hz) $(draft.hz).checked = true;
  if (draft.freq) $('freq').value = draft.freq;
  $('city').value = draft.city; $('state').value = draft.state;
  $('qh').innerHTML = draft.town ? `Your ${draft.town} pickup, quoted today.` : 'Get your <span class="nb">same-day</span> quote.';
  cap();
};
const initForm = () => {
  // TODO when going live: post the contact form to the company's inbox as well
  if ($('msg')) $('msg').onsubmit = e => { e.preventDefault(); $('sent').hidden = false; };
  if (!$('form')) return;
  H('ty', [['steel', '55-gallon steel drum'], ['poly', '55-gallon poly drum'], ['d30', '30-gallon drum'], ['pail', '5-gallon pail'], ['tote', 'Tote (275 / 330 gallon)'], ['box', 'Cubic yard box'], ['bulk', 'Bulk / tanker'], ['other', 'Other / not sure']],
    ([v, n]) => `<label><input type="radio" name="ty" id="ty-${v}" value="${v}"><span>${n}</span></label>`);
  fill();
  $('form').oninput = e => {
    const { id, value } = e.target;
    if (/^ty-/.test(id)) draft.ty = value;
    else if (/^hz/.test(id)) draft.hz = id;
    else if (['waste', 'qty', 'freq', 'city', 'state'].includes(id)) draft[id] = value;
    draft.picks = draft.picks.filter(x => parts().includes(x));
    if (draft.city !== draft.town) draft.town = '';
    saveDraft(); cap();
  };
  const step = d => { $('qty').value = Math.max(1, Math.min(999, (+$('qty').value || 0) + d)); fire($('qty')); };
  $('less').onclick = () => step(-1);
  $('more').onclick = () => step(1);
  // TODO when going live: post these fields to the company's inbox or CRM, then clear the draft
  $('form').onsubmit = e => { e.preventDefault(); $('done').hidden = false; };
};
const seen = load => { if (load) { draft.load = load; saveDraft(); } };
if (!live) { seen(document.body.dataset.load); initForm(); }
sync();
// the back button can restore a page as it was: catch up with picks made since
addEventListener('pageshow', e => { if (e.persisted) { readDraft(); if ($('form')) fill(); sync(); } });

// home page box: "6 drums of used solvent" sets the waste, the count and the container
if ($('ask')) $('ask').onsubmit = e => {
  e.preventDefault();
  const v = $('start').value.trim();
  if (v) {
    draft.waste = [...draft.picks, v].join('; ');
    const n = v.match(/\b(\d{1,3})\b(?=\D*(drum|tote|pail|box))/i);
    if (n) { draft.qty = n[1]; draft.ty = { drum: 'steel', tote: 'tote', pail: 'pail', box: 'box' }[n[2].toLowerCase()]; }
    saveDraft();
  }
  document.querySelector('header .btn').click();
};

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
  if (a.dataset.town) { draft.city = draft.town = a.dataset.town; draft.state = a.dataset.state; saveDraft(); }
  const h = a.getAttribute('href');
  // already on the quote page: update the form in place so nothing typed is lost
  if ($('form') && (live ? h === '#quote' : a.href === location.href.split(/[?#]/)[0])) { e.preventDefault(); fill(); scrollTo({ top: 0 }); }
  else if (live && h[0] === '#' && h === location.hash) { e.preventDefault(); route(); }
});

// ---------- single-file preview: the hash picks the page
const homeTitle = document.title, homeQuote = live && [$('gh').textContent, $('gl').textContent];
let shown = 'home';
const mark = k => $$('header nav a').forEach(a => { const t = a.getAttribute('href').slice(1); !a.matches('.all,[data-town]') && [k, k.split('-')[0]].includes(t) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
function route() {
  const k = decodeURIComponent(location.hash.slice(1)), p = PAGES.get(k), jump = t => scrollTo({ top: t, behavior: 'instant' });
  if (!p && k && !$('home').contains($(k)) && k !== 'top') return; // an anchor on the current page
  const [h, l] = p?.quote || homeQuote;
  if (p && shown !== k) $('view').innerHTML = p.html;
  if (!p) $('view').innerHTML = '';
  shown = p ? k : 'home';
  $('home').hidden = !!p; $('view').hidden = !p;
  document.title = p ? p.title : homeTitle;
  $('gh').textContent = h; $('gl').textContent = l; $('go').hidden = k === 'quote';
  mark(p ? k : 'top');
  drawMaps(); seen(p?.load); initForm(); sync();
  const s = !p && k && k !== 'top' && $(k);
  s ? s.scrollIntoView({ behavior: 'instant' }) : jump(0);
}
if (live) { addEventListener('hashchange', route); location.hash ? route() : mark('top'); }
}
