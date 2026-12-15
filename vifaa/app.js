import { fungua } from './store.js';
import {
  HALI, VIZIDISHO_MSINGI, iso, addDays, sikuKati, kizidisho, jumlaMstari, jumlaStoo,
  upatikanaji, upungufuWaEvent, hesabuQuote, tsh, simuWa,
  fedhaZaEvent, mapatoYaKifaa, NJIA_MALIPO, AINA_GHARAMA,
} from './logic.js';

const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const leo = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const tarehe = d => {
  if (!d) return '';
  const [y, m, s] = d.split('-');
  return `${Number(s)} ${['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ago', 'Sep', 'Okt', 'Nov', 'Des'].at(Number(m) - 1)} ${y}`;
};

const S = {
  db: null, duka: null, stoo: [], vifaa: [], serials: [], wateja: [], events: [], quotes: [], invoices: [], malipo: [], gharama: [], mip: {},
  tab: 'events', chujio: 'hai', ratibaStoo: null, ratibaAnza: null,
};
const MASHARTI = 'Asilimia 50 kabla ya event, salio siku ya event.';
const UJUMBE = 'Asante kwa kutuchagua. Ifuatayo ni nukuu ya huduma ya vifaa kwa event yako.';
const mip = () => ({ vizidisho: VIZIDISHO_MSINGI, validSiku: 14, vat: 0, ulizoInashikilia: true, masharti: MASHARTI, ujumbe: UJUMBE, ...S.mip });
const ctx = () => ({ vifaa: S.vifaa, events: S.events, serials: S.serials, mipangilio: mip() });
const fctx = () => ({ vifaa: S.vifaa, mipangilio: mip(), invoices: S.invoices, malipo: S.malipo, gharama: S.gharama });
const mwenye = () => S.duka && S.db && S.duka.mmiliki === S.db.user.uid;

function toast(msg, muda = 2600) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast.h); toast.h = setTimeout(() => { t.hidden = true; }, muda);
}
function kosa(e) {
  console.error(e);
  const c = e && e.code;
  toast(c === 'permission-denied' ? 'Imeshindikana: kifurushi cha Daftari Pro kimeisha, au huna ruhusa.' : 'Imeshindikana kuhifadhi. Angalia mtandao ujaribu tena.', 4000);
}
async function salama(fn) { try { return await fn(); } catch (e) { kosa(e); return null; } }

// ---------- kuanza ----------
async function anza() {
  let db;
  try { db = await fungua(); } catch (e) { console.error(e); return lango('Imeshindikana kufungua. Angalia mtandao kisha ujaribu tena.'); }
  if (db.hali === 'hajaingia') return lango('Ingia kwenye Daftari Pro kwanza, kisha urudi hapa.', true);
  if (db.hali === 'hakunaBiashara') return lango('Akaunti yako bado haina biashara. Fungua Daftari Pro uanzishe biashara yako kwanza.', true);
  S.db = db;
  $('#lango').hidden = true; $('#app').hidden = false;
  if (db.demo) $('#demoBar').hidden = false;

  db.sikilizaDuka(d => { S.duka = d; $('#bizName').textContent = d ? d.jina || '' : ''; bango(); chora(); }, kosa);
  const sik = (col, key, after) => db.sikiliza(col, list => { S[key] = list; if (after) after(list); chora(); }, kosa);
  sik('ukStoo', 'stoo', list => {
    list.sort((a, b) => (a.jina || '').localeCompare(b.jina || ''));
    if (!list.length && mwenye() && !anza.stooImeundwa) { anza.stooImeundwa = true; salama(() => db.ongeza('ukStoo', { jina: 'Stoo kuu' })); }
  });
  sik('ukVifaa', 'vifaa', list => list.sort((a, b) => (a.kundi || '').localeCompare(b.kundi || '') || (a.kundiDogo || '').localeCompare(b.kundiDogo || '') || (a.jina || '').localeCompare(b.jina || '')));
  sik('ukSerial', 'serials', list => list.sort((a, b) => (a.namba || '').localeCompare(b.namba || '', undefined, { numeric: true })));
  sik('ukWateja', 'wateja', list => list.sort((a, b) => (a.jina || '').localeCompare(b.jina || '')));
  sik('ukEvents', 'events', list => list.sort((a, b) => (b.matumiziAnza || '').localeCompare(a.matumiziAnza || '')));
  sik('ukQuotes', 'quotes');
  sik('ukInvoices', 'invoices');
  sik('ukMalipo', 'malipo', list => list.sort((a, b) => (a.tarehe || '').localeCompare(b.tarehe || '')));
  sik('ukGharama', 'gharama', list => list.sort((a, b) => (a.tarehe || '').localeCompare(b.tarehe || '')));
  sik('ukMipangilio', 'mipList', list => { S.mip = (list.find(x => x.id === 'main') || {}); });

  document.querySelectorAll('#tabs button').forEach(b => b.addEventListener('click', () => { S.tab = b.dataset.tab; chora(); scrollTo(0, 0); }));
}

function lango(msg, kiungo) {
  $('#app').hidden = true; $('#lango').hidden = false;
  $('#langoMsg').textContent = msg;
  $('#langoLink').hidden = !kiungo;
}

function bango() {
  const d = S.duka, b = $('#banner');
  if (!d || S.db.demo) { b.hidden = true; return; }
  const hadi = d.hadi && d.hadi.toMillis ? d.hadi.toMillis() : 0;
  const hai = d.imethibitishwa === true && hadi > Date.now();
  b.hidden = hai;
  b.textContent = hai ? '' : 'Kifurushi cha Daftari Pro hakijawashwa au kimeisha: unaweza kuangalia, lakini huwezi kuhifadhi mpaka ulipie.';
}

// ---------- kuchora ----------
function chora() {
  document.querySelectorAll('#tabs button').forEach(b => b.toggleAttribute('aria-current', b.dataset.tab === S.tab));
  const m = $('#main');
  if (S.tab === 'events') m.innerHTML = viewEvents();
  else if (S.tab === 'vifaa') m.innerHTML = viewVifaa();
  else if (S.tab === 'ratiba') m.innerHTML = viewRatiba();
  else if (S.tab === 'wateja') m.innerHTML = viewWateja();
  else if (S.tab === 'mipangilio') m.innerHTML = viewMipangilio();
  wiring();
}

const jinaMteja = id => (S.wateja.find(w => w.id === id) || {}).jina || '';
const jinaStoo = id => (S.stoo.find(w => w.id === id) || {}).jina || '';

function viewEvents() {
  const chujio = S.chujio;
  const list = S.events.filter(e => chujio === 'zote' || (chujio === 'hai' ? e.hali !== 'imefutwa' && (e.matumiziMwisho || '9') >= leo() : e.hali === chujio));
  const chips = [['hai', 'Zijazo'], ['ulizo', 'Ulizo'], ['inasubiri', 'Inasubiri'], ['imethibitishwa', 'Imethibitishwa'], ['imefutwa', 'Zilizofutwa'], ['zote', 'Zote']]
    .map(([k, l]) => `<button class="chip" data-chujio="${k}" ${k === chujio ? 'aria-pressed="true"' : ''}>${l}</button>`).join('');
  const cards = list.map(e => {
    const q = hesabuQuote(e, ctx());
    const pungu = upungufuWaEvent(e, ctx());
    const quotes = S.quotes.filter(x => x.eventId === e.id);
    return `<button class="card ev" data-event="${esc(e.id)}">
      <div class="row1"><b>#${esc(e.namba || '')} ${esc(e.jina)}</b><span class="hali h-${esc(e.hali)}">${esc(HALI[e.hali] || e.hali)}</span></div>
      <div class="row2">${esc(jinaMteja(e.mtejaId) || 'Hakuna mteja')} · ${esc(tarehe(e.matumiziAnza))}${e.matumiziMwisho && e.matumiziMwisho !== e.matumiziAnza ? ' hadi ' + esc(tarehe(e.matumiziMwisho)) : ''}</div>
      <div class="row3"><span class="dots">
        <i class="${(e.mistari || []).length ? 'ok' : ''}" title="Vifaa">Vifaa</i>
        <i class="${pungu.length ? 'bad' : (e.mistari || []).length ? 'ok' : ''}" title="Stoo">${pungu.length ? 'Upungufu' : 'Stoo'}</i>
        <i class="${quotes.length ? 'ok' : ''}" title="Quotation">Quotation${quotes.length > 1 ? ' v' + quotes.length : ''}</i>
        ${(() => { const f = fedhaZaEvent(e, fctx()); return f.invoice || f.imelipwa ? `<i class="${f.salio <= 0 ? 'ok' : f.imelipwa ? 'part' : ''}" title="Malipo">${f.salio <= 0 ? 'Imelipwa' : 'Imelipwa ' + f.asilimia + '%'}</i>` : ''; })()}
      </span><b>${tsh(fedhaZaEvent(e, fctx()).jumla)}</b></div>
    </button>`;
  }).join('') || `<p class="empty">Hakuna event hapa. Bonyeza "Event mpya" kuanza.</p>`;
  return `<div class="bar"><h2>Events</h2><button class="btn" id="eventMpya">+ Event mpya</button></div>
    ${muhtasariFedha()}
    <div class="chips">${chips}</div><div class="list">${cards}</div>`;
}

function muhtasariFedha() {
  const mwezi = leo().slice(0, 7);
  const hai = S.events.filter(e => e.hali !== 'imefutwa');
  const zaMwezi = hai.filter(e => (e.matumiziAnza || '').slice(0, 7) === mwezi && e.hali === 'imethibitishwa');
  const f = zaMwezi.map(e => fedhaZaEvent(e, fctx()));
  const madeni = hai.filter(e => e.hali === 'imethibitishwa').map(e => fedhaZaEvent(e, fctx())).filter(x => x.salio > 0 && x.imelipwa + x.salio > 0);
  const jumla = f.reduce((a, x) => a + x.jumla, 0), imelipwa = f.reduce((a, x) => a + x.imelipwa, 0), faida = f.reduce((a, x) => a + x.faida, 0);
  if (!zaMwezi.length && !madeni.length) return '';
  return `<div class="summary">
    <div><span>Mwezi huu (zilizothibitishwa)</span><b>${tsh(jumla)}</b><small>Imelipwa ${tsh(imelipwa)}</small></div>
    ${mwenye() ? `<div><span>Faida ya mwezi</span><b>${tsh(faida)}</b><small>baada ya gharama za event</small></div>` : ''}
    <div class="${madeni.length ? 'warn' : ''}"><span>Madeni ya wateja</span><b>${tsh(madeni.reduce((a, x) => a + x.salio, 0))}</b><small>event ${madeni.length}</small></div>
  </div>`;
}

function viewVifaa() {
  const stoo = S.stoo;
  let kundi = null;
  const rows = S.vifaa.map(v => {
    const k = `${v.kundi || 'Mengineyo'}${v.kundiDogo ? ' · ' + v.kundiDogo : ''}`;
    const head = k !== kundi ? `<h3 class="grp">${esc(k)}</h3>` : '';
    kundi = k;
    const idadi = stoo.map(s => `${esc(s.jina)}: <b>${jumlaStoo(v, s.id, S.serials)}</b>`).join(' · ');
    const mbovu = v.aina === 'serial' ? S.serials.filter(s => s.kifaaId === v.id && s.hali && s.hali !== 'kizima').length : 0;
    return `${head}<button class="card" data-kifaa="${esc(v.id)}">
      <div class="row1"><b>${esc(v.jina)}</b><span>${tsh(v.beiSiku)}/siku</span></div>
      ${(() => { if (!mwenye() || !v.beiNunua) return ''; const r = mapatoYaKifaa(v, { ...ctx(), hadi: leo() }); return `<div class="roi"><i style="width:${Math.min(100, r.asilimia || 0)}%"></i></div><div class="row2">Kimerudisha ${r.asilimia}% ya gharama yake (${tsh(r.mapato)} kati ya ${tsh(r.gharama)})</div>`; })()}
      <div class="row2">${v.aina === 'serial' ? 'Kimoja kimoja (serial)' : 'Kwa idadi'} · ${idadi || 'Hakuna stoo'}${mbovu ? ` · <span class="badtxt">${mbovu} kibovu/kimepotea</span>` : ''}</div>
    </button>`;
  }).join('') || `<p class="empty">Bado hujaweka kifaa. Anza na kifaa chako cha kwanza, mfano Moving Head.</p>`;
  return `<div class="bar"><h2>Vifaa</h2><button class="btn" id="kifaaMpya">+ Kifaa</button></div><div class="list">${rows}</div>`;
}

function viewRatiba() {
  if (!S.ratibaStoo || !S.stoo.find(s => s.id === S.ratibaStoo)) S.ratibaStoo = (S.stoo[0] || {}).id || null;
  if (!S.ratibaAnza) S.ratibaAnza = leo();
  const siku = Array.from({ length: 14 }, (_, i) => addDays(S.ratibaAnza, i));
  const head = siku.map(d => `<th class="${d === leo() ? 'today' : ''}">${['J3', 'J4', 'J5', 'Al', 'Ij', 'J1', 'J2'].at((new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7)}<br>${Number(d.slice(8))}</th>`).join('');
  const body = S.vifaa.map(v => {
    const cells = siku.map(d => {
      const r = upatikanaji({ kifaa: v, stooId: S.ratibaStoo, anza: d, mwisho: d, isipokuwa: null, ...ctx() });
      const cls = r.vipo < 0 ? 'neg' : r.vimechukuliwa > 0 ? (r.vipo === 0 ? 'zero' : 'used') : '';
      return `<td class="${cls}" data-cell="${esc(v.id)}|${d}">${r.vipo}</td>`;
    }).join('');
    return `<tr><th class="nm">${esc(v.jina)}<small>${jumlaStoo(v, S.ratibaStoo, S.serials)} stoo</small></th>${cells}</tr>`;
  }).join('');
  const opts = S.stoo.map(s => `<option value="${esc(s.id)}" ${s.id === S.ratibaStoo ? 'selected' : ''}>${esc(s.jina)}</option>`).join('');
  return `<div class="bar"><h2>Ratiba ya vifaa</h2></div>
    <div class="ctrl"><select id="rStoo">${opts}</select>
      <button class="ghost" id="rNyuma">‹ Wiki</button><input type="date" id="rAnza" value="${S.ratibaAnza}"><button class="ghost" id="rMbele">Wiki ›</button></div>
    <p class="hint">Namba ni vifaa vilivyobaki stoo kila siku. Nyekundu = upungufu; bonyeza kuona event zinazogongana.</p>
    ${S.vifaa.length ? `<div class="scroll"><table class="grid"><thead><tr><th class="nm">Kifaa</th>${head}</tr></thead><tbody>${body}</tbody></table></div>` : '<p class="empty">Weka vifaa kwanza.</p>'}`;
}

function viewWateja() {
  const rows = S.wateja.map(w => {
    const evs = S.events.filter(e => e.mtejaId === w.id && e.hali !== 'imefutwa');
    const jumla = evs.reduce((a, e) => a + hesabuQuote(e, ctx()).jumla, 0);
    return `<button class="card" data-mteja="${esc(w.id)}"><div class="row1"><b>${esc(w.jina)}</b><span>${evs.length} event</span></div>
      <div class="row2">${esc(w.simu || '')}${w.mahali ? ' · ' + esc(w.mahali) : ''}${jumla ? ' · ' + tsh(jumla) : ''}</div></button>`;
  }).join('') || '<p class="empty">Hakuna mteja bado. Wateja pia wanaongezwa ukiunda event.</p>';
  return `<div class="bar"><h2>Wateja</h2><button class="btn" id="mtejaMpya">+ Mteja</button></div><div class="list">${rows}</div>`;
}

function viewMipangilio() {
  const m = mip(), lh = m.letterhead || {}, d = S.duka || {};
  const viz = (m.vizidisho || []).map((r, i) => `<tr><td><input type="number" min="1" step="1" data-vz="siku" data-i="${i}" value="${esc(r.siku)}"></td><td><input type="number" min="0" step="0.05" data-vz="k" data-i="${i}" value="${esc(r.k)}"></td><td><button class="x" data-vzdel="${i}" aria-label="Ondoa">×</button></td></tr>`).join('');
  const stoo = S.stoo.map(s => `<li><span>${esc(s.jina)}</span><button class="ghost sm" data-stoo-edit="${esc(s.id)}">Badilisha jina</button></li>`).join('');
  return `<div class="bar"><h2>Mipangilio</h2></div>
  <form class="box" id="mipForm">
    <h3>Letterhead ya quotation</h3>
    <p class="hint">Inaonekana juu ya kila quotation. Usipojaza, jina na simu ya biashara yako kwenye Daftari Pro vinatumika.</p>
    <div class="logoRow">${lh.logo ? `<img src="${lh.logo}" alt="Logo" class="logoPrev" style="background:${esc(lh.rangi || '#111')}">` : '<span class="nologo">Hakuna logo</span>'}
      <label class="ghost filebtn">Pakia logo<input type="file" id="logoFile" accept="image/*" hidden></label>${lh.logo ? '<button type="button" class="ghost" id="logoOndoa">Ondoa</button>' : ''}</div>
    <div class="f2">
      <label>Jina<input name="jina" value="${esc(lh.jina || d.jina || '')}"></label>
      <label>Mhusika<input name="mhusika" value="${esc(lh.mhusika || '')}" placeholder="mfano: Samweli Zakaria"></label>
      <label>Simu<input name="simu" value="${esc(lh.simu || d.simu || '')}"></label>
      <label>Barua pepe<input name="email" value="${esc(lh.email || '')}"></label>
      <label>Anwani<input name="anwani" value="${esc(lh.anwani || d.mahali || '')}"></label>
      <label>TIN<input name="tin" value="${esc(lh.tin || '')}"></label>
      <label>Rangi ya kichwa<input type="color" name="rangi" value="${esc(lh.rangi || '#111111')}"></label>
      <label>Rangi ya pambo<input type="color" name="pambo" value="${esc(lh.pambo || '#cc9f42')}"></label>
    </div>
    <h3>Bei na quotation</h3>
    <p class="hint">Kizidisho: event ya siku nyingi inalipiwa bei ya siku × kizidisho, si × siku zote. Mfano: siku 4 × kizidisho 2.</p>
    <table class="viz"><thead><tr><th>Kuanzia siku</th><th>Kizidisho</th><th></th></tr></thead><tbody>${viz}</tbody></table>
    <button type="button" class="ghost" id="vzOngeza">+ Safu</button>
    <div class="f2">
      <label>Quotation inadumu (siku)<input type="number" min="1" name="validSiku" value="${esc(m.validSiku)}"></label>
      <label>VAT (%)<input type="number" min="0" step="0.5" name="vat" value="${esc(m.vat)}"></label>
    </div>
    <label class="full">Masharti ya malipo<textarea name="masharti" rows="2">${esc(m.masharti)}</textarea></label>
    <label class="full">Jinsi ya kulipa (inaonekana kwenye invoice)<textarea name="maelekezo" rows="2" placeholder="mfano: M-Pesa 0765 871 478 (Samweli Zakaria)">${esc(m.maelekezo || '')}</textarea></label>
    <label class="full">Ujumbe kwa mteja (juu ya quotation)<textarea name="ujumbe" rows="2">${esc(m.ujumbe)}</textarea></label>
    <h3>Stoo na upatikanaji</h3>
    <label class="check"><input type="checkbox" name="ulizoInashikilia" ${m.ulizoInashikilia !== false ? 'checked' : ''}> Event ya "Ulizo" inashikilia vifaa (Inasubiri na Imethibitishwa zinashikilia kila mara)</label>
    <ul class="stooList">${stoo}</ul>
    <button type="button" class="ghost" id="stooOngeza">+ Stoo</button>
    <div class="actions"><button class="btn" type="submit">Hifadhi mipangilio</button></div>
    ${S.db.demo ? '<button type="button" class="ghost" id="demoUpya">Futa data ya majaribio, anza upya</button>' : ''}
  </form>`;
}

// ---------- matukio ya skrini ----------
function wiring() {
  const on = (sel, ev, fn) => document.querySelectorAll(sel).forEach(el => el.addEventListener(ev, fn));
  on('[data-chujio]', 'click', e => { S.chujio = e.currentTarget.dataset.chujio; chora(); });
  on('[data-event]', 'click', e => fomuEvent(S.events.find(x => x.id === e.currentTarget.dataset.event)));
  on('#eventMpya', 'click', () => fomuEvent(null));
  on('[data-kifaa]', 'click', e => kifaaKimoja(e.currentTarget.dataset.kifaa));
  on('#kifaaMpya', 'click', () => fomuKifaa(null));
  on('[data-mteja]', 'click', e => fomuMteja(S.wateja.find(w => w.id === e.currentTarget.dataset.mteja)));
  on('#mtejaMpya', 'click', () => fomuMteja(null));
  on('#rStoo', 'change', e => { S.ratibaStoo = e.target.value; chora(); });
  on('#rAnza', 'change', e => { S.ratibaAnza = e.target.value || leo(); chora(); });
  on('#rNyuma', 'click', () => { S.ratibaAnza = addDays(S.ratibaAnza, -7); chora(); });
  on('#rMbele', 'click', () => { S.ratibaAnza = addDays(S.ratibaAnza, 7); chora(); });
  on('[data-cell]', 'click', e => {
    const [kid, d] = e.currentTarget.dataset.cell.split('|');
    const v = S.vifaa.find(x => x.id === kid);
    const r = upatikanaji({ kifaa: v, stooId: S.ratibaStoo, anza: d, mwisho: d, isipokuwa: null, ...ctx() });
    toast(r.migongano.length ? `${v.jina}, ${tarehe(d)}: ` + r.migongano.map(c => `#${c.namba || ''} ${c.jina} (${c.idadi})`).join(', ') : `${v.jina}, ${tarehe(d)}: hakuna event.`, 5000);
  });
  if (S.tab === 'mipangilio') wiringMip();
}

function wiringMip() {
  const f = $('#mipForm');
  let viz = (mip().vizidisho || []).map(r => ({ ...r }));
  let logo = (mip().letterhead || {}).logo || '';
  f.querySelectorAll('[data-vz]').forEach(inp => inp.addEventListener('input', () => { viz[inp.dataset.i][inp.dataset.vz] = Number(inp.value); }));
  f.querySelectorAll('[data-vzdel]').forEach(b => b.addEventListener('click', () => { viz.splice(Number(b.dataset.vzdel), 1); hifadhiMip(true); }));
  $('#vzOngeza').addEventListener('click', () => { const last = viz.at(-1) || { siku: 0, k: 1 }; viz.push({ siku: last.siku + 1, k: last.k }); hifadhiMip(true); });
  $('#logoFile').addEventListener('change', async e => {
    const file = e.target.files[0]; if (!file) return;
    logo = await punguzaPicha(file, 360);
    hifadhiMip(true);
  });
  const ondoa = $('#logoOndoa'); if (ondoa) ondoa.addEventListener('click', () => { logo = ''; hifadhiMip(true); });
  $('#stooOngeza').addEventListener('click', () => { const j = prompt('Jina la stoo mpya'); if (j && j.trim()) salama(() => S.db.ongeza('ukStoo', { jina: j.trim() })); });
  f.querySelectorAll('[data-stoo-edit]').forEach(b => b.addEventListener('click', () => {
    const s = S.stoo.find(x => x.id === b.dataset.stooEdit); const j = prompt('Jina jipya la stoo', s.jina);
    if (j && j.trim()) salama(() => S.db.weka('ukStoo', s.id, { jina: j.trim() }));
  }));
  const demo = $('#demoUpya'); if (demo) demo.addEventListener('click', () => { if (confirm('Futa data yote ya majaribio?')) S.db.anzaUpya(); });
  f.addEventListener('submit', e => { e.preventDefault(); hifadhiMip(false); });

  async function hifadhiMip(kimya) {
    const fd = new FormData(f);
    const lh = {};
    ['jina', 'mhusika', 'simu', 'email', 'anwani', 'tin', 'rangi', 'pambo'].forEach(k => { lh[k] = String(fd.get(k) || '').trim(); });
    lh.logo = logo;
    const data = {
      letterhead: lh,
      vizidisho: viz.filter(r => r.siku > 0 && r.k > 0).sort((a, b) => a.siku - b.siku),
      validSiku: Math.max(1, Number(fd.get('validSiku')) || 14),
      vat: Math.max(0, Number(fd.get('vat')) || 0),
      masharti: String(fd.get('masharti') || '').trim(),
      ujumbe: String(fd.get('ujumbe') || '').trim(),
      maelekezo: String(fd.get('maelekezo') || '').trim(),
      ulizoInashikilia: fd.get('ulizoInashikilia') === 'on',
    };
    const ok = await salama(() => S.db.weka('ukMipangilio', 'main', data));
    if (ok !== null && !kimya) toast('Mipangilio imehifadhiwa');
  }
}

function punguzaPicha(file, upana) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, upana / img.width);
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      res(c.toDataURL('image/png'));
      URL.revokeObjectURL(img.src);
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}

// ---------- sheet ----------
function sheet(html) {
  const s = $('#sheet');
  s.innerHTML = `<div class="sheetIn"><button class="close" id="sheetClose" aria-label="Funga">×</button>${html}</div>`;
  s.hidden = false; document.body.classList.add('noscroll');
  $('#sheetClose').addEventListener('click', fungaSheet);
  s.scrollTop = 0;
  return s;
}
function fungaSheet() { $('#sheet').hidden = true; $('#sheet').innerHTML = ''; document.body.classList.remove('noscroll'); }

// ---------- mteja ----------
function fomuMteja(w, baada) {
  const s = sheet(`<h2>${w ? 'Mteja' : 'Mteja mpya'}</h2>
    <form class="box" id="mtejaForm">
      <label class="full">Jina<input name="jina" required value="${esc(w && w.jina)}"></label>
      <div class="f2"><label>Simu<input name="simu" type="tel" value="${esc(w && w.simu)}" placeholder="07XX XXX XXX"></label>
      <label>Mahali<input name="mahali" value="${esc(w && w.mahali)}"></label>
      <label>TIN (si lazima)<input name="tin" value="${esc(w && w.tin)}"></label></div>
      <div class="actions">${w ? '<button type="button" class="ghost danger" id="mtejaFuta">Futa</button>' : ''}<button class="btn" type="submit">Hifadhi</button></div>
    </form>
    ${w ? `<h3>Event zake</h3><div class="list">${S.events.filter(e => e.mtejaId === w.id).map(e => `<div class="card flat"><div class="row1"><b>#${esc(e.namba || '')} ${esc(e.jina)}</b><span>${esc(HALI[e.hali])}</span></div><div class="row2">${esc(tarehe(e.matumiziAnza))} · ${tsh(hesabuQuote(e, ctx()).jumla)}</div></div>`).join('') || '<p class="empty">Hakuna bado.</p>'}</div>` : ''}`);
  s.querySelector('#mtejaForm').addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = { jina: String(fd.get('jina')).trim(), simu: String(fd.get('simu')).trim(), mahali: String(fd.get('mahali')).trim(), tin: String(fd.get('tin')).trim() };
    if (!data.jina) return;
    const id = await salama(() => w ? S.db.weka('ukWateja', w.id, data) : S.db.ongeza('ukWateja', data));
    if (id === null) return;
    fungaSheet(); toast('Mteja amehifadhiwa');
    if (baada) baada(id);
  });
  const f = s.querySelector('#mtejaFuta');
  if (f) f.addEventListener('click', async () => {
    if (S.events.some(e => e.mtejaId === w.id)) return toast('Mteja huyu ana event; hawezi kufutwa.');
    if (confirm('Futa mteja ' + w.jina + '?')) { await salama(() => S.db.futa('ukWateja', w.id)); fungaSheet(); }
  });
}

// ---------- kifaa ----------
function fomuKifaa(v) {
  const stooInputs = S.stoo.map(s => `<label>${esc(s.jina)} (idadi)<input type="number" min="0" data-idadi="${esc(s.id)}" value="${esc(v && v.idadi && v.idadi[s.id] || 0)}"></label>`).join('');
  const s = sheet(`<h2>${v ? 'Badilisha kifaa' : 'Kifaa kipya'}</h2>
    <form class="box" id="kifaaForm">
      <label class="full">Jina la kifaa<input name="jina" required value="${esc(v && v.jina)}" placeholder="mfano: Moving Head 380w"></label>
      <div class="f2">
        <label>Kundi<input name="kundi" list="makundi" value="${esc(v && v.kundi)}" placeholder="Taa, Sauti…"></label>
        <label>Kundi dogo<input name="kundiDogo" list="madogo" value="${esc(v && v.kundiDogo)}" placeholder="Moving heads, Par…"></label>
        <label>Bei ya kukodisha kwa siku (TSh)<input name="beiSiku" type="number" min="0" inputmode="numeric" value="${esc(v && v.beiSiku)}"></label>
        ${mwenye() ? `<label>Bei ya kununua kimoja (TSh)<input name="beiNunua" type="number" min="0" inputmode="numeric" value="${esc(v && v.beiNunua)}"></label>` : ''}
      </div>
      <fieldset class="seg"><legend>Kinafuatiliwaje?</legend>
        <label><input type="radio" name="aina" value="serial" ${!v || v.aina !== 'bulk' ? 'checked' : ''} ${v ? 'disabled' : ''}> Kimoja kimoja (serial: MH-01, MH-02…) · kwa vifaa vya thamani</label>
        <label><input type="radio" name="aina" value="bulk" ${v && v.aina === 'bulk' ? 'checked' : ''} ${v ? 'disabled' : ''}> Kwa idadi tu · nyaya, clamps, stendi</label>
      </fieldset>
      <div id="bulkBox" class="f2">${stooInputs}</div>
      <div id="serialBox" class="f2" ${v ? 'hidden' : ''}>
        <label>Idadi ya vifaa<input type="number" min="0" name="serIdadi" value="0"></label>
        <label>Herufi za serial<input name="serKianzo" placeholder="mfano: MH" maxlength="8"></label>
        <label>Stoo<select name="serStoo">${S.stoo.map(x => `<option value="${esc(x.id)}">${esc(x.jina)}</option>`).join('')}</select></label>
      </div>
      <datalist id="makundi">${[...new Set(S.vifaa.map(x => x.kundi).filter(Boolean))].map(k => `<option value="${esc(k)}">`).join('')}</datalist>
      <datalist id="madogo">${[...new Set(S.vifaa.map(x => x.kundiDogo).filter(Boolean))].map(k => `<option value="${esc(k)}">`).join('')}</datalist>
      <div class="actions">${v ? '<button type="button" class="ghost danger" id="kifaaFuta">Futa</button>' : ''}<button class="btn" type="submit">Hifadhi</button></div>
    </form>`);
  const f = s.querySelector('#kifaaForm');
  const sasisha = () => {
    const aina = (f.querySelector('[name=aina]:checked') || {}).value;
    s.querySelector('#bulkBox').hidden = aina !== 'bulk';
    s.querySelector('#serialBox').hidden = aina !== 'serial' || !!v;
  };
  f.querySelectorAll('[name=aina]').forEach(r => r.addEventListener('change', sasisha)); sasisha();
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(f);
    const aina = v ? v.aina : fd.get('aina');
    const data = {
      jina: String(fd.get('jina')).trim(), kundi: String(fd.get('kundi')).trim(), kundiDogo: String(fd.get('kundiDogo')).trim(),
      beiSiku: Number(fd.get('beiSiku')) || 0, aina,
    };
    if (mwenye()) data.beiNunua = Number(fd.get('beiNunua')) || 0;
    if (aina === 'bulk') { data.idadi = {}; f.querySelectorAll('[data-idadi]').forEach(i => { data.idadi[i.dataset.idadi] = Number(i.value) || 0; }); }
    if (!data.jina) return;
    const id = await salama(() => v ? S.db.weka('ukVifaa', v.id, data) : S.db.ongeza('ukVifaa', data));
    if (id === null) return;
    if (!v && aina === 'serial') {
      const n = Math.min(200, Number(fd.get('serIdadi')) || 0);
      const kianzo = String(fd.get('serKianzo') || '').trim().toUpperCase() || data.jina.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase() || 'K';
      await ongezaSerial(id, kianzo, n, fd.get('serStoo'));
    }
    toast('Kifaa kimehifadhiwa'); kifaaKimoja(id);
  });
  const fu = s.querySelector('#kifaaFuta');
  if (fu) fu.addEventListener('click', async () => {
    if (S.events.some(e => (e.mistari || []).some(m => m.kifaaId === v.id))) return toast('Kifaa hiki kipo kwenye event; hakiwezi kufutwa.');
    if (!confirm('Futa ' + v.jina + ' na serial zake zote?')) return;
    for (const sr of S.serials.filter(x => x.kifaaId === v.id)) await salama(() => S.db.futa('ukSerial', sr.id));
    await salama(() => S.db.futa('ukVifaa', v.id)); fungaSheet();
  });
}

async function ongezaSerial(kifaaId, kianzo, n, stooId) {
  const zilizopo = S.serials.filter(s => (s.namba || '').startsWith(kianzo + '-')).map(s => Number(s.namba.slice(kianzo.length + 1)) || 0);
  let i = zilizopo.length ? Math.max(...zilizopo) : 0;
  for (let c = 0; c < n; c++) {
    i++;
    await salama(() => S.db.ongeza('ukSerial', { kifaaId, namba: `${kianzo}-${String(i).padStart(2, '0')}`, stooId, hali: 'kizima', tarehe: leo() }));
  }
}

function kifaaKimoja(id) {
  const v = S.vifaa.find(x => x.id === id);
  if (!v) { setTimeout(() => kifaaKimoja(id), 300); return; }
  const sers = S.serials.filter(s => s.kifaaId === id);
  const opt = (list, val) => list.map(([k, l]) => `<option value="${esc(k)}" ${k === val ? 'selected' : ''}>${esc(l)}</option>`).join('');
  const stooOpts = S.stoo.map(s => [s.id, s.jina]);
  const evs = S.events.filter(e => e.hali !== 'imefutwa' && (e.mistari || []).some(m => m.kifaaId === id));
  const s = sheet(`<h2>${esc(v.jina)}</h2>
    <p class="sub">${esc(v.kundi || '')}${v.kundiDogo ? ' · ' + esc(v.kundiDogo) : ''} · ${tsh(v.beiSiku)}/siku${mwenye() && v.beiNunua ? ' · ununuzi ' + tsh(v.beiNunua) : ''}</p>
    <div class="stat">${S.stoo.map(st => `<div><b>${jumlaStoo(v, st.id, S.serials)}</b><span>${esc(st.jina)}</span></div>`).join('')}</div>
    ${(() => {
      if (!mwenye()) return '';
      const r = mapatoYaKifaa(v, { ...ctx(), hadi: leo() });
      if (!v.beiNunua) return '<p class="hint">Weka bei ya kununua (Badilisha) ili uone kama kifaa hiki kimerudisha pesa yake.</p>';
      return `<div class="box roiBox"><h3>Kimerudisha pesa yake?</h3>
        <div class="roi big"><i style="width:${Math.min(100, r.asilimia)}%"></i></div>
        <div class="kv"><span>Gharama ya kununua (${r.vipande} × ${tsh(v.beiNunua)})</span><b>${tsh(r.gharama)}</b></div>
        <div class="kv"><span>Mapato kutoka event ${r.idadiEvents} zilizokamilika (siku ${r.siku})</span><b>${tsh(r.mapato)}</b></div>
        <div class="kv"><span>${r.salio > 0 ? 'Bado kurudisha' : 'Faida juu ya gharama'}</span><b class="${r.salio > 0 ? '' : 'oktxt'}">${tsh(Math.abs(r.salio))}</b></div>
        <p class="hint">${r.asilimia >= 100 ? 'Kimeshalipa gharama yake.' : `Kimerudisha ${r.asilimia}%.`} Hesabu inatumia event zilizothibitishwa na kumalizika tu; gharama za usafiri na vijana ziko kwenye faida ya kila event.</p></div>`;
    })()}
    <div class="actions left"><button class="ghost" id="kfBadilisha">Badilisha</button></div>
    ${v.aina === 'serial' ? `<h3>Serial (${sers.length})</h3>
      <div class="serList">${sers.map(sr => `<div class="ser"><b>${esc(sr.namba)}</b>
        <select data-ser-hali="${esc(sr.id)}">${opt([['kizima', 'Kizima'], ['kibovu', 'Kibovu'], ['kimepotea', 'Kimepotea']], sr.hali || 'kizima')}</select>
        <select data-ser-stoo="${esc(sr.id)}">${opt(stooOpts, sr.stooId)}</select></div>`).join('') || '<p class="empty">Hakuna serial bado.</p>'}</div>
      <form class="inline" id="serForm"><input type="number" min="1" max="200" name="n" placeholder="Idadi" required><input name="k" placeholder="Herufi, mfano MH" maxlength="8" value="${esc((sers[0] && sers[0].namba || '').split('-')[0])}"><select name="st">${opt(stooOpts, (S.stoo[0] || {}).id)}</select><button class="btn sm">+ Ongeza</button></form>` : ''}
    <h3>Historia ya event</h3>
    <div class="list">${evs.map(e => { const m = (e.mistari || []).filter(x => x.kifaaId === id).reduce((a, x) => a + (Number(x.idadi) || 0), 0); return `<div class="card flat"><div class="row1"><b>#${esc(e.namba || '')} ${esc(e.jina)}</b><span>× ${m}</span></div><div class="row2">${esc(tarehe(e.matumiziAnza))} · ${esc(HALI[e.hali])}</div></div>`; }).join('') || '<p class="empty">Bado hakijaenda event.</p>'}</div>`);
  s.querySelector('#kfBadilisha').addEventListener('click', () => fomuKifaa(v));
  s.querySelectorAll('[data-ser-hali]').forEach(el => el.addEventListener('change', () => salama(() => S.db.weka('ukSerial', el.dataset.serHali, { hali: el.value }))));
  s.querySelectorAll('[data-ser-stoo]').forEach(el => el.addEventListener('change', () => salama(() => S.db.weka('ukSerial', el.dataset.serStoo, { stooId: el.value }))));
  const sf = s.querySelector('#serForm');
  if (sf) sf.addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(sf);
    const k = String(fd.get('k') || '').trim().toUpperCase() || 'K';
    await ongezaSerial(id, k, Math.min(200, Number(fd.get('n')) || 0), fd.get('st'));
    toast('Serial zimeongezwa'); setTimeout(() => kifaaKimoja(id), 200);
  });
}

// ---------- event ----------
function fomuEvent(e) {
  const E = e ? JSON.parse(JSON.stringify(e)) : {
    jina: '', mtejaId: '', mahali: '', stooId: (S.stoo[0] || {}).id || '', hali: 'ulizo',
    matumiziAnza: '', matumiziMwisho: '', kupangaAnza: '', kupangaMwisho: '', mistari: [], maelezo: '',
  };
  E.mistari = E.mistari || [];
  const optHali = Object.entries(HALI).map(([k, l]) => `<option value="${k}" ${k === E.hali ? 'selected' : ''}>${l}</option>`).join('');
  const optWateja = () => `<option value="">Chagua mteja…</option>` + S.wateja.map(w => `<option value="${esc(w.id)}" ${w.id === E.mtejaId ? 'selected' : ''}>${esc(w.jina)}</option>`).join('') + '<option value="__mpya">+ Mteja mpya…</option>';
  const optStoo = S.stoo.map(s => `<option value="${esc(s.id)}" ${s.id === E.stooId ? 'selected' : ''}>${esc(s.jina)}</option>`).join('');
  const quotes = e && e.id ? S.quotes.filter(q => q.eventId === e.id).sort((a, b) => b.toleo - a.toleo) : [];
  const s = sheet(`<h2>${e && e.id ? `Event #${esc(e.namba || '')}` : 'Event mpya'}</h2>
    <form class="box" id="evForm" novalidate>
      <label class="full">Jina la event<input name="jina" required value="${esc(E.jina)}" placeholder="mfano: Harusi ya Juma - Lushoto"></label>
      <div class="f2">
        <label>Mteja<select name="mtejaId" id="evMteja">${optWateja()}</select></label>
        <label>Hali<select name="hali">${optHali}</select></label>
        <label>Mahali pa event<input name="mahali" value="${esc(E.mahali)}"></label>
        <label ${S.stoo.length < 2 ? 'hidden' : ''}>Vifaa vinatoka stoo<select name="stooId">${optStoo}</select></label>
      </div>
      <h3>Tarehe</h3>
      <div class="f2">
        <label>Event inaanza<input type="date" name="matumiziAnza" value="${esc(E.matumiziAnza)}"></label>
        <label>Event inaisha<input type="date" name="matumiziMwisho" value="${esc(E.matumiziMwisho)}"></label>
        <label>Vifaa vinatoka stoo<input type="date" name="kupangaAnza" value="${esc(E.kupangaAnza)}"></label>
        <label>Vifaa vinarudi stoo<input type="date" name="kupangaMwisho" value="${esc(E.kupangaMwisho)}"></label>
      </div>
      <p class="hint" id="evSiku"></p>
      <h3>Vifaa</h3>
      <div id="mistari"></div>
      <div class="addLine"><select id="ongezaKifaa"><option value="">+ Ongeza kifaa…</option>${S.vifaa.map(v => `<option value="${esc(v.id)}">${esc(v.jina)} · ${tsh(v.beiSiku)}/siku</option>`).join('')}</select></div>
      <div class="totals" id="evJumla"></div>
      <label class="full">Maelezo ya ndani (mteja hayaoni)<textarea name="maelezo" rows="2">${esc(E.maelezo)}</textarea></label>
      <div class="actions">${e && e.id ? '<button type="button" class="ghost danger" id="evFuta">Futa</button>' : ''}<button type="button" class="ghost" id="evQuote">Tengeneza quotation</button><button class="btn" type="submit">Hifadhi</button></div>
    </form>
    ${e && e.id ? '<div id="fedhaBox"></div>' : ''}
    ${quotes.length ? `<h3>Quotation zilizotolewa</h3><div class="list">${quotes.map(q => `<button class="card" data-quote="${esc(q.id)}"><div class="row1"><b>Q-${String(q.namba).padStart(4, '0')} · toleo ${q.toleo}</b><span>${tsh(q.jumla)}</span></div><div class="row2">${esc(tarehe(q.tarehe))} · inadumu hadi ${esc(tarehe(q.validHadi))}</div></button>`).join('')}</div>` : ''}`);
  const f = s.querySelector('#evForm');

  const soma = () => {
    const fd = new FormData(f);
    ['jina', 'mahali', 'hali', 'matumiziAnza', 'matumiziMwisho', 'kupangaAnza', 'kupangaMwisho', 'maelezo'].forEach(k => { E[k] = String(fd.get(k) || '').trim(); });
    const m = fd.get('mtejaId'); if (m !== '__mpya') E.mtejaId = m || '';
    E.stooId = fd.get('stooId') || E.stooId;
  };
  const pangaTarehe = (el) => {
    // tarehe za stoo zinafuata za event mpaka mtumiaji azibadilishe
    if (el.name === 'matumiziAnza' && (!E._kpA)) f.kupangaAnza.value = el.value;
    if (el.name === 'matumiziMwisho' && (!E._kpM)) f.kupangaMwisho.value = el.value;
    if (el.name === 'matumiziAnza' && !f.matumiziMwisho.value) { f.matumiziMwisho.value = el.value; if (!E._kpM) f.kupangaMwisho.value = el.value; }
    if (el.name === 'kupangaAnza') E._kpA = true;
    if (el.name === 'kupangaMwisho') E._kpM = true;
  };
  E._kpA = !!(e && e.kupangaAnza && e.kupangaAnza !== e.matumiziAnza);
  E._kpM = !!(e && e.kupangaMwisho && e.kupangaMwisho !== e.matumiziMwisho);

  const chiniLines = () => {
    soma();
    const box = s.querySelector('#mistari');
    box.innerHTML = E.mistari.map((m, i) => {
      const v = S.vifaa.find(x => x.id === m.kifaaId) || { jina: 'Kifaa kimefutwa' };
      return `<div class="line" data-i="${i}">
        <div class="lt"><b>${esc(v.jina)}</b><button type="button" class="x" data-del="${i}" aria-label="Ondoa">×</button></div>
        <div class="lf"><label>Idadi<input type="number" min="0" inputmode="numeric" data-f="idadi" value="${esc(m.idadi)}"></label>
        <label>Bei/siku<input type="number" min="0" inputmode="numeric" data-f="beiSiku" value="${esc(m.beiSiku)}"></label>
        <label>Punguzo %<input type="number" min="0" max="100" inputmode="numeric" data-f="punguzo" value="${esc(m.punguzo || 0)}"></label></div>
        <div class="lb"><span class="av" id="av${i}"></span><b id="lj${i}"></b></div></div>`;
    }).join('') || '<p class="empty">Hakuna kifaa bado. Chagua kifaa hapa chini.</p>';
    box.querySelectorAll('input[data-f]').forEach(inp => inp.addEventListener('input', () => {
      E.mistari[inp.closest('.line').dataset.i][inp.dataset.f] = Number(inp.value) || 0; hesabu();
    }));
    box.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => { E.mistari.splice(Number(b.dataset.del), 1); chiniLines(); }));
    hesabu();
  };

  const hesabu = () => {
    soma();
    const siku = sikuKati(E.matumiziAnza, E.matumiziMwisho);
    const k = kizidisho(siku, mip().vizidisho);
    s.querySelector('#evSiku').textContent = siku ? `Siku ${siku} za event · bei inazidishwa mara ${k}` + (E.kupangaAnza && E.kupangaMwisho ? ` · vifaa nje ya stoo siku ${sikuKati(E.kupangaAnza, E.kupangaMwisho)}` : '') : 'Weka tarehe za event ili kuona bei na upatikanaji.';
    const tayari = E.stooId && E.kupangaAnza && E.kupangaMwisho;
    const kwaKifaa = {};
    E.mistari.forEach(m => { kwaKifaa[m.kifaaId] = (kwaKifaa[m.kifaaId] || 0) + (Number(m.idadi) || 0); });
    E.mistari.forEach((m, i) => {
      const lj = s.querySelector('#lj' + i), av = s.querySelector('#av' + i);
      if (lj) lj.textContent = tsh(jumlaMstari(m, k));
      if (!av) return;
      const v = S.vifaa.find(x => x.id === m.kifaaId);
      if (!v || !tayari) { av.textContent = ''; av.className = 'av'; return; }
      const r = upatikanaji({ kifaa: v, stooId: E.stooId, anza: E.kupangaAnza, mwisho: E.kupangaMwisho, isipokuwa: e && e.id, ...ctx() });
      const baki = r.vipo - kwaKifaa[m.kifaaId];
      const shika = E.hali !== 'imefutwa';
      if (baki < 0 && shika) {
        av.className = 'av bad';
        av.textContent = `Upungufu ${baki}: stoo ${r.total}, vimechukuliwa ${r.vimechukuliwa}` + (r.migongano.length ? ' na ' + r.migongano.map(c => `#${c.namba || ''} ${c.jina} (${c.idadi})`).join(', ') : '');
      } else {
        av.className = 'av ok';
        av.textContent = `Vinapatikana: vitabaki ${baki} kati ya ${r.total}`;
      }
    });
    const q = hesabuQuote(E, ctx());
    s.querySelector('#evJumla').innerHTML = `${q.vatAsilimia ? `<div><span>Kabla ya VAT</span><b>${tsh(q.kabla)}</b></div><div><span>VAT ${q.vatAsilimia}%</span><b>${tsh(q.vat)}</b></div>` : ''}<div class="big"><span>Jumla</span><b>${tsh(q.jumla)}</b></div>`;
  };

  f.addEventListener('input', ev => { if (ev.target.type === 'date') pangaTarehe(ev.target); if (!ev.target.dataset.f) hesabu(); });
  f.addEventListener('change', ev => { if (ev.target.type === 'date') { pangaTarehe(ev.target); hesabu(); } });
  s.querySelector('#evMteja').addEventListener('change', ev => {
    if (ev.target.value !== '__mpya') return;
    soma(); const rudi = E;
    fomuMteja(null, id => { rudi.mtejaId = id; setTimeout(() => fomuEvent({ ...(e || {}), ...rudi, id: e && e.id }), 250); });
  });
  s.querySelector('#ongezaKifaa').addEventListener('change', ev => {
    const v = S.vifaa.find(x => x.id === ev.target.value); ev.target.value = '';
    if (!v) return;
    E.mistari.push({ kifaaId: v.id, idadi: 1, beiSiku: Number(v.beiSiku) || 0, punguzo: 0 });
    chiniLines();
  });

  const hifadhi = async () => {
    soma();
    if (!E.jina) { toast('Andika jina la event'); f.jina.focus(); return null; }
    if (!E.matumiziAnza) { toast('Weka tarehe ya event'); return null; }
    if (!E.matumiziMwisho || E.matumiziMwisho < E.matumiziAnza) E.matumiziMwisho = E.matumiziAnza;
    if (!E.kupangaAnza || E.kupangaAnza > E.matumiziAnza) E.kupangaAnza = E.matumiziAnza;
    if (!E.kupangaMwisho || E.kupangaMwisho < E.matumiziMwisho) E.kupangaMwisho = E.matumiziMwisho;
    if (!E.stooId) E.stooId = (S.stoo[0] || {}).id || '';
    const data = {
      jina: E.jina, mtejaId: E.mtejaId, mahali: E.mahali, stooId: E.stooId, hali: E.hali,
      matumiziAnza: E.matumiziAnza, matumiziMwisho: E.matumiziMwisho, kupangaAnza: E.kupangaAnza, kupangaMwisho: E.kupangaMwisho,
      mistari: E.mistari.filter(m => m.idadi > 0).map(m => ({ kifaaId: m.kifaaId, idadi: Number(m.idadi) || 0, beiSiku: Number(m.beiSiku) || 0, punguzo: Number(m.punguzo) || 0 })),
      maelezo: E.maelezo, imebadilishwa: Date.now(),
    };
    if (e && e.id) {
      const ok = await salama(() => S.db.weka('ukEvents', e.id, data));
      return ok === null ? null : { ...e, ...data };
    }
    const namba = await salama(() => S.db.nambaIjayo('event'));
    if (namba === null) return null;
    const id = S.db.idMpya('ukEvents');
    const ok = await salama(() => S.db.weka('ukEvents', id, { ...data, namba, imeundwa: Date.now(), na: S.db.user.email }));
    if (ok === null) return null;
    e = { id, ...data, namba }; // ukibonyeza tena, inasasisha hii hii badala ya kuunda nyingine
    return e;
  };

  f.addEventListener('submit', async ev => {
    ev.preventDefault();
    const r = await hifadhi(); if (!r) return;
    const pungu = upungufuWaEvent(r, ctx());
    fungaSheet();
    toast(pungu.length ? `Imehifadhiwa, lakini kuna upungufu wa ${pungu.map(p => `${p.jina} (${p.baki})`).join(', ')}` : 'Event imehifadhiwa', pungu.length ? 5000 : 2600);
  });
  s.querySelector('#evQuote').addEventListener('click', async () => {
    const r = await hifadhi(); if (!r) return;
    if (!r.mistari.length) return toast('Ongeza vifaa kwanza');
    await tengenezaQuote(r);
  });
  const fu = s.querySelector('#evFuta');
  if (fu) fu.addEventListener('click', async () => {
    if (!confirm('Futa event hii kabisa? Ukitaka kuiweka kwenye kumbukumbu, badilisha hali kuwa "Imefutwa" badala yake.')) return;
    await salama(() => S.db.futa('ukEvents', e.id)); fungaSheet();
  });
  s.querySelectorAll('[data-quote]').forEach(b => b.addEventListener('click', () => onyeshaQuote(S.quotes.find(q => q.id === b.dataset.quote))));
  chiniLines();
  if (e && e.id) choraFedha(e.id, hifadhi);
}

// ---------- invoice, malipo, gharama, faida ----------
function choraFedha(eventId, hifadhiEvent) {
  const box = document.getElementById('fedhaBox');
  if (!box) return;
  const e = S.events.find(x => x.id === eventId);
  if (!e) return;
  const f = fedhaZaEvent(e, fctx());
  const malipo = S.malipo.filter(m => m.eventId === eventId);
  const gharama = S.gharama.filter(g => g.eventId === eventId);
  const nambaI = f.invoice ? `INV-${String(f.invoice.namba).padStart(4, '0')}` : '';
  box.innerHTML = `<h3>Malipo${mwenye() ? ' na faida' : ''}</h3>
    <div class="box">
      <div class="roi big"><i style="width:${Math.min(100, Math.max(0, f.asilimia))}%"></i></div>
      <div class="kv"><span>${f.invoice ? 'Invoice ' + nambaI : 'Thamani ya event'}</span><b>${tsh(f.jumla)}</b></div>
      <div class="kv"><span>Imelipwa (${f.asilimia}%)</span><b class="oktxt">${tsh(f.imelipwa)}</b></div>
      <div class="kv"><span>Salio</span><b class="${f.salio > 0 ? 'badtxt' : ''}">${tsh(f.salio)}</b></div>
      <div class="actions left">${f.invoice ? `<button type="button" class="ghost" id="fInvFungua">Fungua ${nambaI}</button><button type="button" class="ghost" id="fInvSasisha">Sasisha invoice</button>` : '<button type="button" class="btn" id="fInvMpya">Tengeneza invoice</button>'}</div>
      <h3>Malipo yaliyopokelewa</h3>
      ${malipo.map(m => `<div class="kv pay"><span>${esc(tarehe(m.tarehe))} · ${esc(m.njia)}${m.efd ? ' · EFD ' + esc(m.efd) : ''}${m.maelezo ? ' · ' + esc(m.maelezo) : ''}</span><b>${tsh(m.kiasi)}</b>${mwenye() ? `<button type="button" class="x" data-malipo-futa="${esc(m.id)}" aria-label="Futa">×</button>` : ''}</div>`).join('') || '<p class="hint">Bado hakuna malipo.</p>'}
      <form class="mini" id="malipoForm">
        <input type="number" name="kiasi" min="1" inputmode="numeric" placeholder="Kiasi (TSh)" required value="${f.salio > 0 ? f.salio : ''}">
        <select name="njia">${NJIA_MALIPO.map(n => `<option>${esc(n)}</option>`).join('')}</select>
        <input type="date" name="tarehe" value="${leo()}">
        <input name="efd" placeholder="Namba ya risiti ya EFD">
        <button class="btn sm">+ Pokea malipo</button>
      </form>
      ${mwenye() ? `<h3>Gharama za event</h3>
      ${gharama.map(g => `<div class="kv pay"><span>${esc(g.aina)}${g.maelezo ? ' · ' + esc(g.maelezo) : ''}</span><b>${tsh(g.kiasi)}</b><button type="button" class="x" data-gharama-futa="${esc(g.id)}" aria-label="Futa">×</button></div>`).join('') || '<p class="hint">Bado hakuna gharama. Weka usafiri, vijana, mafuta n.k.</p>'}
      <form class="mini" id="gharamaForm">
        <select name="aina">${AINA_GHARAMA.map(n => `<option>${esc(n)}</option>`).join('')}</select>
        <input type="number" name="kiasi" min="1" inputmode="numeric" placeholder="Kiasi (TSh)" required>
        <input name="maelezo" placeholder="Maelezo (si lazima)">
        <button class="btn sm">+ Gharama</button>
      </form>
      <div class="faida"><div class="kv"><span>Mapato (bila VAT)</span><b>${tsh(f.faida + f.gharama)}</b></div>
        <div class="kv"><span>Gharama</span><b>− ${tsh(f.gharama)}</b></div>
        <div class="kv big"><span>Faida ya event</span><b class="${f.faida >= 0 ? 'oktxt' : 'badtxt'}">${tsh(f.faida)} (${f.faidaAsilimia}%)</b></div></div>` : ''}
    </div>`;
  const baadaye = () => setTimeout(() => choraFedha(eventId, hifadhiEvent), 250);
  const mf = box.querySelector('#malipoForm');
  mf.addEventListener('submit', async ev => {
    ev.preventDefault();
    const fd = new FormData(mf);
    const data = { eventId, kiasi: Number(fd.get('kiasi')) || 0, njia: fd.get('njia'), tarehe: fd.get('tarehe') || leo(), efd: String(fd.get('efd') || '').trim(), imeundwa: Date.now(), na: S.db.user.email };
    if (data.kiasi <= 0) return;
    const ok = await salama(() => S.db.ongeza('ukMalipo', data));
    if (ok !== null) { toast('Malipo ya ' + tsh(data.kiasi) + ' yamepokelewa'); baadaye(); }
  });
  const gf = box.querySelector('#gharamaForm');
  if (gf) gf.addEventListener('submit', async ev => {
    ev.preventDefault();
    const fd = new FormData(gf);
    const data = { eventId, aina: fd.get('aina'), kiasi: Number(fd.get('kiasi')) || 0, maelezo: String(fd.get('maelezo') || '').trim(), tarehe: leo(), imeundwa: Date.now(), na: S.db.user.email };
    if (data.kiasi <= 0) return;
    const ok = await salama(() => S.db.ongeza('ukGharama', data));
    if (ok !== null) { toast('Gharama imeongezwa'); baadaye(); }
  });
  box.querySelectorAll('[data-malipo-futa]').forEach(b => b.addEventListener('click', async () => { if (confirm('Futa malipo haya?')) { await salama(() => S.db.futa('ukMalipo', b.dataset.malipoFuta)); baadaye(); } }));
  box.querySelectorAll('[data-gharama-futa]').forEach(b => b.addEventListener('click', async () => { if (confirm('Futa gharama hii?')) { await salama(() => S.db.futa('ukGharama', b.dataset.gharamaFuta)); baadaye(); } }));
  const tengeneza = async () => {
    const r = await hifadhiEvent(); if (!r) return;
    if (!r.mistari.length) return toast('Ongeza vifaa kwanza');
    await tengenezaInvoice(r);
  };
  const im = box.querySelector('#fInvMpya'); if (im) im.addEventListener('click', tengeneza);
  const is = box.querySelector('#fInvSasisha'); if (is) is.addEventListener('click', () => { if (confirm('Sasisha invoice kwa vifaa na bei za sasa za event?')) tengeneza(); });
  const io = box.querySelector('#fInvFungua'); if (io) io.addEventListener('click', () => onyeshaHati(f.invoice, 'invoice'));
}

async function tengenezaInvoice(e) {
  const m = mip();
  const q = hesabuQuote(e, ctx());
  const zamani = S.invoices.find(x => x.eventId === e.id);
  const w = S.wateja.find(x => x.id === e.mtejaId) || {};
  const doc = {
    eventId: e.id, tarehe: leo(), ilipweKabla: e.matumiziAnza || leo(),
    mteja: { jina: w.jina || '', simu: w.simu || '', mahali: w.mahali || '', tin: w.tin || '' },
    event: { jina: e.jina, namba: e.namba, mahali: e.mahali, matumiziAnza: e.matumiziAnza, matumiziMwisho: e.matumiziMwisho },
    ...q, maelekezo: m.maelekezo || '', imebadilishwa: Date.now(), na: S.db.user.email,
  };
  let id, namba;
  if (zamani) {
    id = zamani.id; namba = zamani.namba;
    if (await salama(() => S.db.weka('ukInvoices', id, doc)) === null) return;
  } else {
    namba = await salama(() => S.db.nambaIjayo('invoice')); if (namba === null) return;
    id = await salama(() => S.db.ongeza('ukInvoices', { ...doc, namba, imeundwa: Date.now() }));
    if (id === null) return;
  }
  onyeshaHati({ ...(zamani || {}), ...doc, id, namba }, 'invoice');
}

// ---------- quotation ----------
async function tengenezaQuote(e) {
  const m = mip();
  const q = hesabuQuote(e, ctx());
  const zamani = S.quotes.filter(x => x.eventId === e.id);
  const toleo = zamani.reduce((a, x) => Math.max(a, x.toleo || 0), 0) + 1;
  let namba = (zamani[0] && zamani[0].namba) || null;
  if (!namba) { namba = await salama(() => S.db.nambaIjayo('quote')); if (namba === null) return; }
  const w = S.wateja.find(x => x.id === e.mtejaId) || {};
  const doc = {
    eventId: e.id, namba, toleo, tarehe: leo(), validHadi: addDays(leo(), m.validSiku || 14),
    mteja: { jina: w.jina || '', simu: w.simu || '', mahali: w.mahali || '', tin: w.tin || '' },
    event: { jina: e.jina, namba: e.namba, mahali: e.mahali, matumiziAnza: e.matumiziAnza, matumiziMwisho: e.matumiziMwisho },
    ...q, masharti: m.masharti || '', ujumbe: m.ujumbe || '', imeundwa: Date.now(), na: S.db.user.email,
  };
  const id = await salama(() => S.db.ongeza('ukQuotes', doc));
  if (id === null) return;
  if (e.hali === 'ulizo') await salama(() => S.db.weka('ukEvents', e.id, { hali: 'inasubiri' }));
  onyeshaQuote({ id, ...doc });
}

function letterheadHtml() {
  const lh = mip().letterhead || {}, d = S.duka || {};
  const jina = lh.jina || d.jina || '', simu = lh.simu || d.simu || '', anwani = lh.anwani || d.mahali || '';
  const rangi = lh.rangi || '#111111', pambo = lh.pambo || '#cc9f42';
  const info = [lh.mhusika, anwani, simu && 'Simu: ' + simu, lh.email, lh.tin && 'TIN: ' + lh.tin].filter(Boolean).map(x => `<div>${esc(x)}</div>`).join('');
  return { html: `<div class="lh" style="background:${esc(rangi)};border-bottom:5px solid ${esc(pambo)}">${lh.logo ? `<img src="${lh.logo}" alt="">` : `<div class="lhName" style="color:${esc(pambo)}">${esc(jina)}</div>`}<div class="lhInfo">${lh.logo ? `<div class="lhTitle" style="color:${esc(pambo)}">${esc(jina.toUpperCase())}</div>` : ''}${info}</div></div>`, pambo, jina, simu, lh };
}

function onyeshaQuote(q) { onyeshaHati(q, 'quote'); }

function onyeshaHati(q, aina) {
  if (!q) return;
  const ni = aina === 'invoice';
  const L = letterheadHtml();
  const nambaQ = `${ni ? 'INV' : 'Q'}-${String(q.namba).padStart(4, '0')}`;
  const malipo = ni ? S.malipo.filter(m => m.eventId === q.eventId) : [];
  const imelipwa = malipo.reduce((a, m) => a + (Number(m.kiasi) || 0), 0);
  const salio = (Number(q.jumla) || 0) - imelipwa;
  const ev = q.event || {};
  const rows = (q.mistari || []).map((m, i) => `<tr><td>${i + 1}</td><td>${esc(m.jina)}</td><td class="n">${m.idadi}</td><td class="n">${tsh(m.beiSiku).replace('TSh ', '')}</td><td class="n">${q.siku === m.kizidisho ? q.siku : `${q.siku} (×${m.kizidisho})`}</td><td class="n">${m.punguzo ? m.punguzo + '%' : '-'}</td><td class="n">${tsh(m.jumla).replace('TSh ', '')}</td></tr>`).join('');
  const s = sheet(`<div class="qActions"><button class="btn" id="qPrint">Chapisha / PDF</button><button class="ghost" id="qWa">Tuma WhatsApp</button></div>
  <div class="quote" id="quoteDoc">
    ${L.html}
    <div class="qBody">
      <div class="qHead"><div><h1 style="color:${esc(L.pambo)}">${ni ? 'INVOICE' : 'QUOTATION'}</h1><div class="qNo">${nambaQ}${ni ? '' : ' · toleo ' + q.toleo}</div></div>
        <table class="meta"><tr><td>Tarehe</td><td>${esc(tarehe(q.tarehe))}</td></tr>${ni ? `<tr><td>Ilipwe kabla ya</td><td>${esc(tarehe(q.ilipweKabla))}</td></tr>` : `<tr><td>Inadumu hadi</td><td>${esc(tarehe(q.validHadi))}</td></tr>`}<tr><td>Event</td><td>#${esc(ev.namba || '')}</td></tr></table></div>
      <div class="qParty"><div><small>KWA</small><b>${esc(q.mteja && q.mteja.jina || '-')}</b>${q.mteja && q.mteja.simu ? `<div>${esc(q.mteja.simu)}</div>` : ''}${q.mteja && q.mteja.mahali ? `<div>${esc(q.mteja.mahali)}</div>` : ''}${q.mteja && q.mteja.tin ? `<div>TIN: ${esc(q.mteja.tin)}</div>` : ''}</div>
        <div><small>EVENT</small><b>${esc(ev.jina || '')}</b>${ev.mahali ? `<div>${esc(ev.mahali)}</div>` : ''}<div>${esc(tarehe(ev.matumiziAnza))}${ev.matumiziMwisho && ev.matumiziMwisho !== ev.matumiziAnza ? ' hadi ' + esc(tarehe(ev.matumiziMwisho)) : ''} (siku ${q.siku})</div></div></div>
      ${!ni && q.ujumbe ? `<p class="qMsg">${esc(q.ujumbe)}</p>` : ''}
      <table class="qTable"><thead><tr><th>#</th><th>Kifaa</th><th class="n">Idadi</th><th class="n">Bei/siku</th><th class="n">Siku</th><th class="n">Punguzo</th><th class="n">Jumla (TSh)</th></tr></thead><tbody>${rows}</tbody></table>
      <table class="qTot">${q.vatAsilimia ? `<tr><td>Jumla kabla ya VAT</td><td>${tsh(q.kabla)}</td></tr><tr><td>VAT ${q.vatAsilimia}%</td><td>${tsh(q.vat)}</td></tr>` : `<tr><td>VAT</td><td>0%</td></tr>`}<tr class="grand"><td>JUMLA KUU</td><td>${tsh(q.jumla)}</td></tr>${ni ? `${malipo.map(m => `<tr><td>Imelipwa ${esc(tarehe(m.tarehe))} (${esc(m.njia)}${m.efd ? ', EFD ' + esc(m.efd) : ''})</td><td>− ${tsh(m.kiasi)}</td></tr>`).join('')}<tr class="grand"><td>${salio > 0 ? 'SALIO LA KULIPA' : 'IMELIPWA YOTE'}</td><td>${tsh(Math.max(0, salio))}</td></tr>` : ''}</table>
      ${ni && q.maelekezo ? `<div class="qTerms"><small>JINSI YA KULIPA</small><p>${esc(q.maelekezo).replace(/\n/g, '<br>')}</p></div>` : ''}
      ${!ni && q.masharti ? `<div class="qTerms"><small>MASHARTI YA MALIPO</small><p>${esc(q.masharti)}</p></div>` : ''}
      <div class="qSign"><div>Imeandaliwa na: ${esc(L.jina)}<span></span></div><div>${ni ? 'Imepokelewa na mteja (sahihi na tarehe)' : 'Mteja amekubali (sahihi na tarehe)'}<span></span></div></div>
    </div>
  </div>`);
  s.querySelector('#qPrint').addEventListener('click', () => { document.body.classList.add('printQuote'); window.print(); setTimeout(() => document.body.classList.remove('printQuote'), 500); });
  s.querySelector('#qWa').addEventListener('click', () => {
    const text = `${L.jina}\n${ni ? 'Invoice ' + nambaQ : `Quotation ${nambaQ} (toleo ${q.toleo})`}\nEvent: ${ev.jina || ''}, ${tarehe(ev.matumiziAnza)}${ev.matumiziMwisho !== ev.matumiziAnza ? ' hadi ' + tarehe(ev.matumiziMwisho) : ''}\n\n` +
      (q.mistari || []).map(m => `• ${m.jina} × ${m.idadi}: ${tsh(m.jumla)}`).join('\n') +
      `\n\nJUMLA: ${tsh(q.jumla)}` + (ni ? `${imelipwa ? '\nImelipwa: ' + tsh(imelipwa) : ''}\nSALIO: ${tsh(Math.max(0, salio))}\nIlipwe kabla ya ${tarehe(q.ilipweKabla)}.${q.maelekezo ? '\n\n' + q.maelekezo : ''}` : `\nInadumu hadi ${tarehe(q.validHadi)}.${q.masharti ? '\n' + q.masharti : ''}`) + `${L.simu ? '\n\nSimu: ' + L.simu : ''}`;
    const no = simuWa(q.mteja && q.mteja.simu);
    window.open(`https://wa.me/${no}?text=${encodeURIComponent(text)}`, '_blank');
  });
}

anza();
