// ==UserScript==
// @name         TP Romskanner (NTNU)
// @namespace    https://github.com/
// @version      1.1
// @description  Skanner alle rom i TP Rombestilling og viser ledige luker for en hel dag i ett rutenett.
// @match        https://tp.educloud.no/ntnu/app/rombestilling/*
// @grant        none
// ==/UserScript==

(function () {
  'use strict';

  const WS = '/ntnu/ws';
  const DELAY_MS = 250; // pause mellom kall, for å være snill mot serveren
  const pad = (n) => String(n).padStart(2, '0');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const getJSON = async (path) => {
    const r = await fetch(WS + path, { credentials: 'include' });
    if (!r.ok) throw new Error(`${r.status} på ${path} (er du logget inn?)`);
    return r.json();
  };

  // ---------- UI ----------
  function el(tag, attrs = {}, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'style') e.style.cssText = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v);
    }
    kids.flat().forEach((k) => e.append(k instanceof Node ? k : document.createTextNode(k ?? '')));
    return e;
  }

  const css = `
  #trs-btn{position:fixed;right:20px;bottom:20px;z-index:99999;background:#00509e;color:#fff;border:0;border-radius:24px;padding:12px 18px;font:600 14px Inter,sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25)}
  #trs{position:fixed;inset:24px;z-index:99999;background:#fff;color:#1a1a1a;border-radius:12px;box-shadow:0 10px 40px rgba(0,0,0,.35);display:flex;flex-direction:column;font:13px Inter,sans-serif}
  #trs header{display:flex;flex-wrap:wrap;gap:10px;align-items:end;padding:14px 16px;border-bottom:1px solid #e5e5e5}
  #trs label{display:flex;flex-direction:column;gap:3px;font-size:11px;color:#555}
  #trs input,#trs select{font:13px Inter,sans-serif;padding:5px 6px;border:1px solid #ccc;border-radius:6px}
  #trs button{font:600 13px Inter,sans-serif;padding:7px 14px;border-radius:6px;border:0;cursor:pointer}
  #trs .go{background:#00509e;color:#fff} #trs .x{background:#eee;margin-left:auto}
  #trs .status{padding:8px 16px;color:#555;font-size:12px}
  #trs .wrap{overflow:auto;flex:1;padding:0 16px 16px}
  #trs table{border-collapse:collapse;width:100%}
  #trs th,#trs td{border-bottom:1px solid #f0f0f0;padding:4px 6px;text-align:left;white-space:nowrap}
  #trs thead th{position:sticky;top:0;background:#fff;z-index:1;font-size:11px;color:#555}
  #trs td.h{width:34px;text-align:center;padding:0}
  #trs td.free{background:#3ba55d} #trs td.busy{background:#f3f3f3}
  #trs td.free:hover{outline:2px solid #1d6b36}
  #trs a{color:#00509e;text-decoration:none}
  #trs .meta{color:#777;font-size:11px}
  #trs .card{border-bottom:1px solid #eee;padding:10px 2px}
  #trs .card b{font-size:15px}
  #trs .chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
  #trs .chip{background:#3ba55d;color:#fff;border-radius:12px;padding:3px 10px;font-size:13px;font-weight:600}
  @media (max-width:700px){
    #trs{inset:0;border-radius:0}
    #trs header{gap:8px;padding:10px}
    #trs header label{flex:1 1 40%}
    #trs input,#trs select{font-size:16px;width:100%!important;box-sizing:border-box}
    #trs button{flex:1 1 40%;padding:10px;font-size:15px}
    #trs .x{margin-left:0}
    #trs-btn{right:12px;bottom:12px}
  }
  `;

  async function open() {
    if (document.getElementById('trs')) return;
    const today = new Date();
    const dateStr = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;

    const areaSel = el('select', {}, el('option', { value: '' }, 'Alle campuser'));
    const typeSel = el('select', {}, el('option', { value: '' }, 'Alle romtyper'));
    const date = el('input', { type: 'date', value: dateStr });
    const from = el('input', { type: 'number', min: 0, max: 23, value: 8, style: 'width:56px' });
    const to = el('input', { type: 'number', min: 1, max: 24, value: 22, style: 'width:56px' });
    const minSize = el('input', { type: 'number', min: 0, value: 4, style: 'width:64px' });
    const minBlock = el('input', { type: 'number', min: 1, max: 4, value: 1, style: 'width:56px' });
    const search = el('input', { type: 'text', placeholder: 'f.eks. R5, Realfag', style: 'width:140px' });
    const status = el('div', { class: 'status' }, 'Velg filter og trykk «Skann».');
    const wrap = el('div', { class: 'wrap' });

    const panel = el('div', { id: 'trs' },
      el('header', {},
        el('label', {}, 'Dato', date),
        el('label', {}, 'Fra kl.', from),
        el('label', {}, 'Til kl.', to),
        el('label', {}, 'Campus', areaSel),
        el('label', {}, 'Romtype', typeSel),
        el('label', {}, 'Min. plasser', minSize),
        el('label', {}, 'Min. sammenhengende timer', minBlock),
        el('label', {}, 'Søk i navn/bygg', search),
        el('button', { class: 'go', onclick: () => scan() }, 'Skann'),
        el('button', { class: 'x', onclick: () => panel.remove() }, 'Lukk'),
      ),
      status, wrap,
    );
    document.body.append(panel);

    // Fyll inn campuser og romtyper
    try {
      const [areas, types, quotas] = await Promise.all([
        getJSON('/room/2.0/areas.php'), getJSON('/room/types/'), getJSON('/user/quotas.php'),
      ]);
      areas.data.filter((a) => a.active).sort((a, b) => a.name.localeCompare(b.name, 'no'))
        .forEach((a) => areaSel.append(el('option', { value: a.id }, a.name)));
      types.filter((t) => t.show_in_roombooking && t.id !== 'EKS')
        .forEach((t) => typeSel.append(el('option', { value: t.id }, t.name_no)));
      const g = [...areaSel.options].find((o) => o.text === 'Gløshaugen');
      if (g) areaSel.value = g.value;
      typeSel.value = 'GRUPPE';
      const u = quotas?.user?.student?.room;
      if (u) status.textContent = `Kvote: ${u.bookings_remaining} bestillinger og ${u.duration_remaining.slice(0, 5)} timer igjen. Velg filter og trykk «Skann».`;
    } catch (e) { status.textContent = 'Klarte ikke å hente filtre: ' + e.message; }

    let cache = null; // { key, hours, rooms: Map }

    async function scan() {
      const d = date.value, h0 = +from.value, h1 = +to.value;
      if (!(h1 > h0)) { status.textContent = '«Til» må være etter «Fra».'; return; }
      const key = `${d}|${h0}|${h1}`;
      if (!cache || cache.key !== key) {
        const rooms = new Map();
        const hours = [];
        for (let h = h0; h < h1; h++) {
          status.textContent = `Skanner ${pad(h)}:00–${pad(h + 1)}:00 … (${h - h0 + 1}/${h1 - h0})`;
          const s = `${d}T${pad(h)}:00:00`, e = `${d}T${pad(h + 1)}:00:00`;
          const list = await getJSON(`/rombestilling/possible.php?start=${encodeURIComponent(s)}&duration=3600000&end=${encodeURIComponent(e)}`);
          hours.push(h);
          for (const r of list) {
            if (!rooms.has(r.id)) rooms.set(r.id, { ...r, free: new Set() });
            if (r.available && r.can_book) rooms.get(r.id).free.add(h);
          }
          await sleep(DELAY_MS);
        }
        cache = { key, hours, rooms };
      }
      render();
    }

    function longestRun(free, hours) {
      let best = 0, cur = 0, bestStart = null, curStart = null;
      for (const h of hours) {
        if (free.has(h)) { if (cur === 0) curStart = h; cur++; if (cur > best) { best = cur; bestStart = curStart; } }
        else cur = 0;
      }
      return { best, bestStart };
    }

    function render() {
      const { hours, rooms } = cache;
      const q = search.value.trim().toLowerCase();
      const rows = [...rooms.values()]
        .filter((r) => r.free.size > 0)
        .filter((r) => !areaSel.value || r.area_id === areaSel.value)
        .filter((r) => !typeSel.value || r.typeid === typeSel.value)
        .filter((r) => (r.size || 0) >= +minSize.value)
        .filter((r) => !q || `${r.name} ${r.acronym} ${r.building_name} ${r.building_acronym}`.toLowerCase().includes(q))
        .map((r) => ({ r, run: longestRun(r.free, hours) }))
        .filter((x) => x.run.best >= +minBlock.value)
        .sort((a, b) => b.run.best - a.run.best || b.r.free.size - a.r.free.size || a.r.name.localeCompare(b.r.name, 'no'));

      status.textContent = `${rows.length} rom med ledige luker ${date.value} (${pad(hours[0])}–${pad(hours.at(-1) + 1)}). Grønn = ledig og bookbar. Book i TP som vanlig.`;

      // Mobil: kort med ledige tidsrom i stedet for bredt rutenett
      if (window.innerWidth < 700) {
        const spans = (free) => {
          const out = []; let s = null;
          for (const h of [...hours, null]) {
            if (h !== null && free.has(h)) { if (s === null) s = h; }
            else if (s !== null) { out.push(`${pad(s)}–${pad((h ?? hours.at(-1) + 1))}`); s = null; }
          }
          return out;
        };
        wrap.replaceChildren(rows.length ? el('div', {}, rows.map(({ r }) => el('div', { class: 'card' },
          r.coordinates ? el('a', { href: r.coordinates.replace('http:', 'https:'), target: '_blank' }, el('b', {}, r.name)) : el('b', {}, r.name),
          el('div', { class: 'meta' }, `${r.building_name} · ${r.size ?? '?'} plasser · ${r.roomtype?.name_no || r.typeid}`),
          el('div', { class: 'chips' }, spans(r.free).map((t) => el('span', { class: 'chip' }, t))),
        ))) : el('p', {}, 'Ingen ledige rom med disse filtrene.'));
        return;
      }

      const table = el('table', {},
        el('thead', {}, el('tr', {},
          el('th', {}, 'Rom'), el('th', {}, 'Bygg'), el('th', {}, 'Plasser'), el('th', {}, 'Lengste'),
          hours.map((h) => el('th', { style: 'text-align:center' }, pad(h))),
        )),
        el('tbody', {}, rows.map(({ r, run }) => el('tr', {},
          el('td', {}, r.coordinates ? el('a', { href: r.coordinates.replace('http:', 'https:'), target: '_blank', title: 'Åpne i MazeMap' }, r.name) : r.name,
            ' ', el('span', { class: 'meta' }, r.roomtype?.name_no || r.typeid)),
          el('td', {}, r.building_name, ' ', el('span', { class: 'meta' }, r.area_name)),
          el('td', {}, String(r.size ?? '')),
          el('td', {}, `${run.best} t fra ${pad(run.bestStart)}`),
          hours.map((h) => el('td', { class: 'h ' + (r.free.has(h) ? 'free' : 'busy'), title: `${r.name} ${pad(h)}:00–${pad(h + 1)}:00 ${r.free.has(h) ? 'ledig' : 'opptatt'}` })),
        ))),
      );
      wrap.replaceChildren(rows.length ? table : el('p', {}, 'Ingen ledige rom med disse filtrene.'));
    }

    // Filtrering etter skann trenger ikke nye kall
    [areaSel, typeSel, minSize, minBlock].forEach((x) => x.addEventListener('change', () => cache && render()));
    search.addEventListener('input', () => cache && render());
  }

  if (!document.getElementById('trs-style')) document.head.append(el('style', { id: 'trs-style' }, css));
  if (!document.getElementById('trs-btn')) document.body.append(el('button', { id: 'trs-btn', onclick: open }, '🔍 Romskanner'));
  open();
})();
