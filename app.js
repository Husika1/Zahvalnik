/* Zahvalnik: svi zapisi ostaju u ovom telefonu (localStorage). */
'use strict';
(() => {
const KEY = 'zahvalnik_v1', UKEY = 'zahvalnik_uradjeno_v1', BKEY = 'zahvalnik_backup';
const MON = ['januar','februar','mart','april','maj','juni','juli','avgust','septembar','oktobar','novembar','decembar'];
const LOK = ['januaru','februaru','martu','aprilu','maju','junu','julu','avgustu','septembru','oktobru','novembru','decembru'];
const DAY = ['Nedjelja','Ponedjeljak','Utorak','Srijeda','Četvrtak','Petak','Subota'];
const $ = (s, r = document) => r.querySelector(s);
const view = $('#view');
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const I = {
  plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  l: '<path d="M15 5l-7 7 7 7"/>', r: '<path d="M9 5l7 7-7 7"/>', find: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/>',
  gear: '<circle cx="12" cy="12" r="3.100"/><path d="M18.7 9.9L21.6 10.1L21.6 13.9L18.7 14.1L18.2 15.3L20.1 17.5L17.5 20.1L15.3 18.2L14.1 18.7L13.9 21.6L10.1 21.6L9.9 18.7L8.7 18.2L6.5 20.1L3.9 17.5L5.8 15.3L5.3 14.1L2.4 13.9L2.4 10.1L5.3 9.9L5.8 8.7L3.9 6.5L6.5 3.9L8.7 5.8L9.9 5.3L10.1 2.4L13.9 2.4L14.1 5.3L15.3 5.8L17.5 3.9L20.1 6.5L18.2 8.7Z"/>',
};
const ic = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;

/* ---------- datumi (uvijek lokalno vrijeme) ---------- */
const p2 = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const D = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const today = () => iso(new Date());
const color = (s) => `var(--d${D(s).getDay()})`;
const COL = ['#3fc1a5','#c3aef5','#ffd23f','#f7a6c9','#7cc6fe','#b8e07a','#ff9b71'];
const nice = (s, y) => { const d = D(s); return `${DAY[d.getDay()]}, ${d.getDate()}. ${MON[d.getMonth()]}${y ? ' ' + d.getFullYear() + '.' : ''}`; };
const addM = (ym, n) => { const [y, m] = ym.split('-').map(Number); return iso(new Date(y, m - 1 + n, 1, 12)).slice(0, 7); };
const lok = (s) => LOK[+s.slice(5, 7) - 1];
const pl = (n) => (n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? 'zahvale' : 'zahvala');

/* ---------- podaci ---------- */
const valid = (e) => e && typeof e.id === 'string' && typeof e.text === 'string' && e.text.trim() &&
  typeof e.date === 'string' && /^\d{4}-\d\d-\d\d$/.test(e.date) && iso(D(e.date)) === e.date;
function load(key) {
  const raw = localStorage.getItem(key);
  if (!raw) return [];
  try { const a = JSON.parse(raw).entries; if (Array.isArray(a)) return a.filter(valid); } catch (_) {}
  localStorage.setItem(key + '_osteceno_' + Date.now(), raw); // nikad ne gazi nečitljive podatke
  return [];
}
let db = load(KEY);     // zahvale
let un = load(UKEY);    // urađeno
const get = (k) => (k === 'u' ? un : db);
const put = (k, a) => { if (k === 'u') un = a; else db = a; };
function save(k) {
  try { localStorage.setItem(k === 'u' ? UKEY : KEY, JSON.stringify({ app: 'zahvalnik', v: 1, entries: get(k) })); return true; }
  catch (_) { toast('Zapis nije sačuvan jer je memorija preglednika puna.'); return false; }
}
const sorted = (a) => a.slice().sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : x.at - y.at));
const ofDay = (d, k) => sorted(get(k).filter((e) => e.date === d));
const ofMonth = (ym) => db.filter((e) => e.date.startsWith(ym));
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/* ---------- poruka na dnu ---------- */
let tT;
function toast(msg, label, fn) {
  const t = $('#toast'); t.textContent = '';
  const s = document.createElement('span'); s.textContent = msg; t.append(s);
  if (label) { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { t.className = ''; fn(); }; t.append(b); }
  t.className = 'on'; clearTimeout(tT); tT = setTimeout(() => { t.className = ''; }, label ? 7000 : 3500);
}

/* ---------- pisanje: svako slovo se odmah čuva ---------- */
let ed = null;      // { id, date, orig, k }
let lateRender;
function openEdit(date, id, k) {
  finish(false);
  const old = id && get(k).find((e) => e.id === id);
  ed = { id: id || newId(), date, k, orig: old ? { ...old } : null };
  render();
  const t = $('textarea'); if (!t) return;
  grow(t); t.focus({ preventScroll: true }); t.setSelectionRange(t.value.length, t.value.length);
  t.closest('li').scrollIntoView({ block: 'nearest' });
}
const grow = (t) => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
function typed(val) {
  const text = val.replace(/\s*\n\s*/g, ' '), k = ed.k;
  const e = get(k).find((x) => x.id === ed.id);
  if (!text.trim()) put(k, get(k).filter((x) => x.id !== ed.id));
  else if (e) e.text = text;
  else get(k).push({ ...(ed.orig || { id: ed.id, date: ed.date, at: Date.now() }), text });
  save(k);
}
function finish(draw = true) {
  if (!ed) return;
  const was = ed; ed = null; clearTimeout(lateRender);
  const e = get(was.k).find((x) => x.id === was.id);
  if (e && e.text !== e.text.trim()) { e.text = e.text.trim(); save(was.k); }
  if (!e && was.orig) undoToast(was.orig, was.k);
  if (e && !was.orig) {
    if (was.k !== 'u') {
      const total = db.length;
      if (isGoal(total)) toast(`Ovo ti je ${total}. zahvala ukupno. Bravo!`);
      else if (was.date !== today()) toast(`${ofMonth(was.date.slice(0, 7)).length}. zahvala u ${lok(was.date)}`);
    }
    navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {});
  }
  if (draw) render();
}
function undoToast(orig, k) {
  toast('Zapis je obrisan.', 'Vrati', () => { if (!get(k).some((x) => x.id === orig.id)) get(k).push(orig); save(k); if (!ed) render(); });
}
function removeEntry() {
  const k = ed.k, e = ed.orig || get(k).find((x) => x.id === ed.id);
  put(k, get(k).filter((x) => x.id !== ed.id)); save(k); ed = null;
  if (e) undoToast(e, k);
  render();
}
function listHTML(date, last, k = 'z') {
  const a = ofDay(date, k), u = k === 'u', tick = u ? `<i class="tick" style="background:${color(date)}">${ic('check')}</i>` : '';
  const box = (txt) => `<li class="edit">${tick}<textarea rows="1" maxlength="1000" enterkeyhint="done" aria-label="${u ? 'Urađeno' : 'Zahvala'}" placeholder="${u ? 'Danas sam…' : 'Zahvalan sam na…'}">${esc(txt)}</textarea><button class="del" data-a="del">Obriši</button></li>`;
  let h = a.map((e) => (ed && ed.id === e.id ? box(e.text) : `<li><button class="entry" data-a="edit" data-k="${k}" data-id="${esc(e.id)}" data-date="${date}" aria-label="Uredi: ${esc(e.text)}">${tick}<span>${esc(e.text)}</span></button></li>`)).join('');
  if (ed && ed.k === k && ed.date === date && !a.some((e) => e.id === ed.id)) h += box('');
  return h ? `<ul class="list${last ? ' last' : ''}${u ? ' done' : ''}">${h}</ul>` : '';
}
const addBtn = (date, k = 'z') => (ed ? `<button class="main" data-a="done">${ic('check')}Gotovo</button>`
  : `<button class="main" data-a="add" data-k="${k}" data-date="${date}">${ic('plus')}${ofDay(date, k).length ? 'Dodaj još nešto' : k === 'u' ? 'Upiši šta si uradio' : 'Dodaj zahvalu'}</button>`);

/* ---------- sjećanje ---------- */
function memory(t) {
  const d = D(t), back = (y, m, n) => { const x = new Date(d.getFullYear() - y, d.getMonth() - m, d.getDate() - n, 12); return (y || m) && x.getDate() !== d.getDate() ? null : iso(x); };
  const seed = Math.floor(d.getTime() / 864e5);
  const tries = [[back(1, 0, 0), 'Prije godinu dana'], [back(2, 0, 0), 'Prije dvije godine'], [back(0, 6, 0), 'Prije šest mjeseci'], [back(0, 1, 0), 'Prije mjesec dana'], [back(0, 0, 7), 'Prije sedam dana']];
  for (const [day, label] of tries) { const a = day && ofDay(day); if (a && a.length) return { e: a[seed % a.length], label }; }
  const old = sorted(db.filter((e) => e.date < back(0, 0, 7)));
  if (!old.length) return null;
  const e = old[(seed * 7919) % old.length];
  return { e, label: nice(e.date, e.date.slice(0, 4) !== t.slice(0, 4)) };
}

/* ---------- ciljevi ---------- */
const nextGoal = (n) => [10, 25, 50, 100, 150, 200, 250, 300, 400, 500].find((g) => g > n) || (Math.floor(n / 250) + 1) * 250;
const isGoal = (n) => n > 0 && nextGoal(n - 1) === n;

/* ---------- ekrani ---------- */
const needBackup = () => { const b = JSON.parse(localStorage.getItem(BKEY) || 'null'); const n = db.length + un.length; return n >= 15 && (!b || (Date.now() - b.at > 30 * 864e5 && n > b.n)); };
const setBtn = () => `<a class="ic${needBackup() || upd ? ' dot' : ''}" href="#/postavke" aria-label="Postavke">${ic('gear')}</a>`;

function vDanas() {
  const t = today(), n = ofMonth(t.slice(0, 7)).length, has = ofDay(t).length, m = ed ? null : memory(t);
  return `<div class="hero" style="background:${color(t)}"><div class="top"><span>Zahvalnik</span>${setBtn()}</div><h1>Na čemu sam danas zahvalan?</h1><p>${nice(t)}</p></div>
  <div class="body">${listHTML(t) || '<p class="hint">Dovoljna je i sitnica: topao čaj, dobar razgovor, miran dan.</p>'}${addBtn(t)}
  ${has && !ed ? `<p class="ok">Ovo ti je ${n}. zahvala u ${lok(t)}</p>` : ''}
  ${m ? `<button class="mem" data-a="go" data-date="${m.e.date}"><b>${m.label}</b>${esc(m.e.text)}</button>` : ''}</div>`;
}

let month = null, sel = null, q = null;
function vDani() {
  const t = today(), cur = t.slice(0, 7);
  if (q !== null) return `<div class="top back"><button class="ic" data-a="closeq" aria-label="Zatvori pretragu">${ic('l')}</button><div class="srch"><input id="q" type="search" value="${esc(q)}" placeholder="Traži po riječi" aria-label="Traži po riječi" autocomplete="off" enterkeyhint="search"></div><span style="width:12px"></span></div><div class="body" id="res">${results()}</div>`;
  month = month || cur; if (!sel || !sel.startsWith(month)) sel = month === cur ? t : null;
  const [y, m] = month.split('-').map(Number), n = new Date(y, m, 0).getDate(), off = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const cnt = {}; ofMonth(month).forEach((e) => { cnt[e.date] = (cnt[e.date] || 0) + 1; });
  let g = '';
  for (let d = 1; d <= n; d++) {
    const s = `${month}-${p2(d)}`, c = cnt[s];
    g += `<button data-a="day" data-date="${s}" ${s > t ? 'disabled' : ''} class="${c ? 'has ' : ''}${s === t ? 'now ' : ''}${s === sel ? 'sel' : ''}" style="${d === 1 ? `grid-column-start:${off + 1};` : ''}${c ? `background:${color(s)}` : ''}" aria-label="${nice(s)}, ${c ? c + ' ' + pl(c) : 'bez zapisa'}" aria-pressed="${s === sel}">${d}</button>`;
  }
  const day = !sel ? '<p class="none day">Izaberi dan da ga pročitaš ili dopuniš.</p>'
    : `<section class="day"><h2>${nice(sel)}</h2>${listHTML(sel, true) || '<p class="none">Za ovaj dan još nema zapisa.</p>'}${addBtn(sel)}</section>`;
  return `<div class="top"><span>Zahvalnik</span><button class="ic" data-a="openq" aria-label="Pretraga">${ic('find')}</button></div><div class="body">
  <div class="mh"><h1>${cap(MON[m - 1])} ${y}.</h1><div><button class="ic" data-a="prev" aria-label="Prethodni mjesec">${ic('l')}</button><button class="ic" data-a="next" ${month >= cur ? 'disabled' : ''} aria-label="Sljedeći mjesec">${ic('r')}</button></div></div>
  <div class="wk" aria-hidden="true">${['Pon','Uto','Sri','Čet','Pet','Sub','Ned'].map((w) => `<span>${w}</span>`).join('')}</div><div class="grid">${g}</div>${day}</div>`;
}
const MAP = { č: 'c', ć: 'c', š: 's', ž: 'z', đ: 'd' };
const fold = (s) => s.toLowerCase().replace(/[čćšžđ]/g, (c) => MAP[c]);
function results() {
  const k = fold(q.trim()); if (!k) return '<p class="none">Upiši riječ, npr. šetnja ili posao.</p>';
  const a = sorted(db).reverse().filter((e) => fold(e.text).includes(k));
  if (!a.length) return '<p class="none">Nema zapisa sa tom riječi.</p>';
  return a.slice(0, 200).map((e) => { const i = fold(e.text).indexOf(k), x = e.text;
    return `<button class="res" data-a="go" data-date="${e.date}"><small><s style="background:${color(e.date)}"></s>${nice(e.date, true)}</small>${esc(x.slice(0, i))}<mark>${esc(x.slice(i, i + k.length))}</mark>${esc(x.slice(i + k.length))}</button>`; }).join('');
}

function vZbir() {
  const t = today(), cur = t.slice(0, 7), prev = addM(cur, -1), now = sorted(ofMonth(cur)), n = now.length, total = db.length;
  const before = ofMonth(prev).filter((e) => e.date.slice(8) <= t.slice(8)).length, diff = n - before;
  const first = total ? sorted(db)[0].date.slice(0, 7) : cur, ms = [];
  for (let x = cur; x >= first && ms.length < 12; x = addM(x, -1)) ms.unshift([x, ofMonth(x).length]);
  const mx = Math.max(1, ...ms.map((x) => x[1]));
  return `<div class="top"><span>Zahvalnik</span></div><div class="body"><h1 class="big"><strong>${n}</strong><span>${pl(n)}<br>u ${lok(cur)}</span></h1>
  ${n && before && diff > 0 ? `<p class="cmp">${diff} više nego u ${lok(prev)} do ${+t.slice(8)}. u mjesecu</p>` : ''}
  ${n ? `<div class="dots" role="img" aria-label="${n} ${pl(n)}, svaka u boji svog dana">${now.map((e) => `<s style="background:${color(e.date)}"></s>`).join('')}</div>` : `<p class="cmp">Svaka zahvala ovdje postane jedna tačka u boji svog dana.</p>`}
  ${ms.length > 1 ? `<section class="ms"><h2>Po mjesecima</h2>${ms.map(([x, c]) => `<button class="r${x === cur ? ' cur' : ''}" data-a="gom" data-m="${x}" aria-label="${cap(MON[+x.slice(5) - 1])} ${x.slice(0, 4)}, ${c} ${pl(c)}"><span>${cap(MON[+x.slice(5) - 1])}</span><span><em class="${c ? '' : 'z'}" style="width:${(c / mx * 100).toFixed(1)}%"></em></span><b>${c}</b></button>`).join('')}</section>` : ''}
  ${total ? `<div class="sum"><b>Ukupno ${total}</b><span>još ${nextGoal(total) - total} do ${nextGoal(total)}</span></div>` : ''}</div>`;
}

/* ---------- urađeno: pisanje za dan + prethodni dani po datumima ---------- */
let uDay = null, uMax = 30;
function vUradjeno() {
  const t = today(), d = uDay && uDay < t ? uDay : t, isT = d === t;
  const days = [...new Set(un.map((e) => e.date))].filter((x) => x < d).sort().reverse();
  return `<div class="hero dark"><div class="top"><span>Urađeno</span></div><h1>${isT ? 'Šta sam danas uradio?' : 'Šta sam uradio tog dana?'}</h1>
  <div class="pick"><button class="ic" data-a="uprev" aria-label="Dan ranije">${ic('l')}</button><p>${nice(d, d.slice(0, 4) !== t.slice(0, 4))}</p><button class="ic" data-a="unext" ${isT ? 'disabled' : ''} aria-label="Dan kasnije">${ic('r')}</button></div></div>
  <div class="body">${listHTML(d, false, 'u') || `<p class="hint">${isT ? 'Upiši sve što si danas uspio da uradiš, jedno po jedno.' : 'Za ovaj dan još nema zapisa.'}</p>`}${addBtn(d, 'u')}
  ${days.length ? `<section class="past"><h2>Prethodni dani</h2>${days.slice(0, uMax).map((x) => `<h3>${nice(x, x.slice(0, 4) !== t.slice(0, 4))}</h3>${listHTML(x, true, 'u')}`).join('')}${days.length > uMax ? '<button class="second" data-a="umore">Prikaži starije</button>' : ''}</section>` : ''}</div>`;
}
const uMove = (n) => { finish(false); const t = today(), x = D(uDay || t); x.setDate(x.getDate() + n); uDay = iso(x) >= t ? null : iso(x); render(); };

let updMsg = '';
function vPost() {
  const b = JSON.parse(localStorage.getItem(BKEY) || 'null');
  return `<div class="top back"><button class="ic" data-a="back" aria-label="Nazad">${ic('l')}</button><span>Postavke</span></div><div class="body set">
  <section><h2>Kopija zapisa</h2><p>Zapisi postoje samo na ovom telefonu. Povremeno sačuvaj kopiju, najbolje na Google Drive.</p><p>${b ? `Zadnja kopija: ${nice(iso(new Date(b.at)), true)}` : 'Još nema sačuvane kopije.'}</p>
  ${canShare() ? `<button class="main" data-a="share" ${db.length + un.length ? '' : 'disabled'}>Pošalji kopiju na Drive</button><button class="second" data-a="down" ${db.length + un.length ? '' : 'disabled'}>Sačuvaj kopiju na telefon</button>` : `<button class="main" data-a="down" ${db.length + un.length ? '' : 'disabled'}>Sačuvaj kopiju na telefon</button>`}
  <label class="second" tabindex="0" role="button">Vrati zapise iz kopije<input type="file" id="imp" accept=".txt,.json,text/plain,application/json" hidden></label></section>
  <section><h2>Ažuriranje</h2><p>Tvoja verzija: ${APP_VERSION}${updMsg ? '<br>' + esc(updMsg) : ''}</p>
  ${upd ? `<div class="new"><b>Novo: ${esc(upd.name ? upd.name + ' ' : '')}${esc(upd.version)}</b>${upd.notes.map(esc).join('<br>')}</div>` : ''}
  <button class="main" data-a="update">Ažuriraj aplikaciju</button><button class="second" data-a="check">Provjeri ažuriranje</button></section></div>`;
}

/* ---------- kopija ---------- */
const backupFile = () => new File([JSON.stringify({ app: 'zahvalnik', v: 1, izvezeno: new Date().toISOString(), entries: sorted(db), uradjeno: sorted(un) }, null, 1)], `Zahvalnik ${today()}.txt`, { type: 'text/plain' });
function canShare() { try { return !!navigator.canShare && navigator.canShare({ files: [new File(['a'], 'a.txt', { type: 'text/plain' })] }); } catch (_) { return false; } }
const backedUp = () => { localStorage.setItem(BKEY, JSON.stringify({ at: Date.now(), n: db.length + un.length })); render(); };
function download() {
  const f = backupFile(), a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000); backedUp(); toast('Kopija je u folderu Preuzimanja.');
}
async function shareCopy() {
  try { await navigator.share({ files: [backupFile()], title: 'Zahvalnik, kopija zapisa' }); backedUp(); toast('Kopija je poslana.'); }
  catch (e) { if (e.name !== 'AbortError') toast('Slanje nije uspjelo. Sačuvaj kopiju na telefon.'); }
}
async function importCopy(file) {
  let z, u;
  try { const j = JSON.parse(await file.text()); if (j.app !== 'zahvalnik' || !Array.isArray(j.entries)) throw 0; z = j.entries.filter(valid); u = (Array.isArray(j.uradjeno) ? j.uradjeno : []).filter(valid); }
  catch (_) { toast('Ovo nije kopija Zahvalnika. Izaberi fajl „Zahvalnik … .txt“.'); return; }
  let n = 0;
  for (const [k, a] of [['z', z], ['u', u]]) {
    const before = get(k), have = new Set(before.map((e) => e.id));
    const add = a.filter((e) => !have.has(e.id) && have.add(e.id)).map((e) => ({ id: e.id, date: e.date, at: +e.at || 0, text: e.text.trim().slice(0, 1000) }));
    if (!add.length) continue;
    put(k, before.concat(add));
    if (!save(k)) { put(k, before); render(); return; }
    n += add.length;
  }
  render(); toast(n ? `Vraćeno zapisa: ${n}` : 'Svi zapisi iz kopije su već ovdje.');
}

/* ---------- crtanje i navigacija ---------- */
const route = () => (location.hash.replace(/^#\//, '') || 'danas').split('/');
let shown = '';
function render() {
  clearTimeout(lateRender);
  const [r, arg] = route();
  if (r === 'dani' && arg && arg !== shown.split('/')[1]) { month = arg.slice(0, 7); sel = arg.length === 10 ? arg : null; q = null; }
  if (r !== 'dani') { q = null; }
  if (r === 'dani' && !arg && shown.split('/')[0] !== 'dani') { month = sel = null; }
  if (r !== 'uradjeno') { uDay = null; uMax = 30; }
  const moved = shown.split('/')[0] !== r; shown = arg ? r + '/' + arg : r;
  view.innerHTML = r === 'dani' ? vDani() : r === 'zbir' ? vZbir() : r === 'uradjeno' ? vUradjeno() : r === 'postavke' ? vPost() : vDanas();
  document.body.classList.toggle('typing', !!ed);
  document.querySelectorAll('#nav a').forEach((a) => { const on = a.hash === '#/' + r || (a.hash === '#/danas' && !['dani', 'zbir', 'postavke', 'uradjeno'].includes(r)); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  $('meta[name=theme-color]').content = r === 'uradjeno' ? '#15171c' : ['dani', 'zbir', 'postavke', 'uradjeno'].includes(r) ? '#ffffff' : COL[new Date().getDay()];
  if (moved) scrollTo(0, 0);
}
addEventListener('hashchange', () => { finish(false); render(); });
const ACT = {
  add: (b) => openEdit(b.dataset.date, null, b.dataset.k), edit: (b) => openEdit(b.dataset.date, b.dataset.id, b.dataset.k),
  uprev: () => uMove(-1), unext: () => uMove(1), umore: () => { uMax += 60; render(); }, done: () => finish(), del: removeEntry,
  day: (b) => { finish(false); sel = b.dataset.date; render(); },
  prev: () => { finish(false); month = addM(month, -1); sel = null; render(); }, next: () => { finish(false); month = addM(month, 1); sel = null; render(); },
  openq: () => { finish(false); q = ''; render(); $('#q').focus(); }, closeq: () => { q = null; render(); },
  go: (b) => { const h = '#/dani/' + b.dataset.date; q = null; if (location.hash === h) { month = b.dataset.date.slice(0, 7); sel = b.dataset.date; render(); } else location.hash = h; },
  gom: (b) => { location.hash = '#/dani/' + b.dataset.m; },
  back: () => { if (history.length > 1) history.back(); else location.hash = '#/danas'; },
  share: shareCopy, down: download, check: () => checkUpdate(true), update: applyUpdate,
};
view.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) ACT[b.dataset.a](b); });
// tastatura ostaje otvorena dok se ne pusti dugme, da se klik ne izgubi
view.addEventListener('pointerdown', (e) => { if (ed && e.target.closest('[data-a=done],[data-a=del]')) e.preventDefault(); });
view.addEventListener('mousedown', (e) => { if (ed && e.target.closest('[data-a=done],[data-a=del]')) e.preventDefault(); });
view.addEventListener('input', (e) => {
  if (e.target.id === 'q') { q = e.target.value; $('#res').innerHTML = results(); return; }
  if (e.target.tagName !== 'TEXTAREA' || !ed) return;
  const nl = e.inputType === 'insertLineBreak'; grow(e.target); typed(e.target.value); if (nl) finish();
});
view.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'TEXTAREA' && ((e.key === 'Enter' && !e.isComposing) || e.key === 'Escape')) { e.preventDefault(); finish(); }
  if (e.target.id === 'q' && e.key === 'Enter') e.target.blur();
  if (e.target.matches('label.second') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); $('#imp').click(); }
});
view.addEventListener('focusout', (e) => {
  if (e.target.tagName !== 'TEXTAREA' || !ed) return;
  const id = ed.id; clearTimeout(lateRender);
  lateRender = setTimeout(() => { if (ed && ed.id === id && document.hasFocus() && document.activeElement !== $('textarea')) finish(); }, 250);
});
view.addEventListener('change', (e) => { if (e.target.id === 'imp' && e.target.files[0]) { importCopy(e.target.files[0]); e.target.value = ''; } });
addEventListener('storage', (e) => { if ((e.key === KEY || e.key === UKEY) && !ed) { db = load(KEY); un = load(UKEY); render(); } });
let lastDay = today();
const wake = () => { if (document.hidden) return; if (today() !== lastDay && !ed) { lastDay = today(); month = sel = uDay = null; render(); } checkUpdate(false); };
document.addEventListener('visibilitychange', wake);
setInterval(() => { if (!document.hidden && today() !== lastDay && !ed) { lastDay = today(); render(); } }, 30000);

/* ---------- ažuriranje ---------- */
let upd = null, reg = null, applying = false, lastCheck = 0;
const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
async function checkUpdate(manual) {
  if (!manual && Date.now() - lastCheck < 36e5) return;
  lastCheck = Date.now();
  try {
    const v = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then((r) => r.json());
    upd = newer(v.version, window.APP_VERSION) ? { version: v.version, name: v.name || '', notes: v.notes || [] } : null;
    updMsg = upd ? '' : manual ? 'Imaš najnoviju verziju.' : updMsg;
    if (upd && reg) reg.update().catch(() => {});
  } catch (_) { if (manual) updMsg = 'Nema interneta, pokušaj kasnije.'; }
  if (!ed && q === null) render();
}
function swap(w) { if (applying) return; applying = true; navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true }); w.postMessage('skipWaiting'); }
async function applyUpdate() {
  finish(false); toast('Provjeravam…');
  await checkUpdate(true);
  if (!upd) { toast(updMsg); return; }
  toast(`Ažuriram na ${upd.version}…`);
  if (!reg) { location.reload(); return; }
  await reg.update().catch(() => {});
  if (reg.waiting) return swap(reg.waiting);
  const w = reg.installing;
  if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') swap(w); else if (w.state === 'redundant' && !applying) toast('Ažuriranje nije uspjelo. Pokušaj ponovo.'); });
  else { toast('Nova verzija još nije spremna. Pokušaj za minutu.'); }
}
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').then((r) => {
    reg = r;
    if (r.waiting && navigator.serviceWorker.controller && !ed) swap(r.waiting); // nova verzija se uključi pri otvaranju
  }).catch(() => {});
}
render(); checkUpdate(false);
})();
