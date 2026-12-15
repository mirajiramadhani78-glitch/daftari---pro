// Hesabu za moduli ya vifaa vya event: hazigusi skrini wala Firebase, ili zijaribiwe peke yake.

export const HALI = {
  ulizo: 'Ulizo',
  inasubiri: 'Inasubiri',
  imethibitishwa: 'Imethibitishwa',
  imefutwa: 'Imefutwa',
};

const DAY = 864e5;
const t = d => Date.parse(d + 'T00:00:00Z');
export const iso = ms => new Date(ms).toISOString().slice(0, 10);
export const addDays = (d, n) => iso(t(d) + n * DAY);

// Siku za matumizi, pamoja na siku ya kwanza na ya mwisho (20 hadi 23 = siku 4)
export function sikuKati(anza, mwisho) {
  if (!anza || !mwisho) return 0;
  const n = Math.round((t(mwisho) - t(anza)) / DAY) + 1;
  return n > 0 ? n : 0;
}

export function sikuZote(anza, mwisho) {
  const out = [];
  const n = sikuKati(anza, mwisho);
  for (let i = 0; i < n; i++) out.push(addDays(anza, i));
  return out;
}

// Kizidisho: safu yenye "siku" kubwa zaidi isiyozidi siku za event
export function kizidisho(siku, jedwali) {
  const rows = (jedwali || []).filter(r => r && r.siku > 0).sort((a, b) => a.siku - b.siku);
  if (!rows.length || siku <= 0) return siku > 0 ? siku : 1;
  let k = rows[0].k;
  for (const r of rows) if (r.siku <= siku) k = r.k;
  return Number(k) || 1;
}

export function jumlaMstari(m, k) {
  const idadi = Number(m.idadi) || 0, bei = Number(m.beiSiku) || 0;
  const pungu = Math.min(Math.max(Number(m.punguzo) || 0, 0), 100);
  return Math.round(idadi * bei * k * (1 - pungu / 100));
}

// Hali zinazoshikilia vifaa
export function haliZinazoshikilia(mipangilio) {
  const h = ['inasubiri', 'imethibitishwa'];
  if (!mipangilio || mipangilio.ulizoInashikilia !== false) h.push('ulizo');
  return h;
}

// Idadi ya kifaa kilicho kizima kwenye stoo
export function jumlaStoo(kifaa, stooId, serials) {
  if (!kifaa) return 0;
  if (kifaa.aina === 'bulk') {
    const map = kifaa.idadi || {};
    return Number(map[stooId]) || 0;
  }
  return serials.filter(s => s.kifaaId === kifaa.id && s.stooId === stooId && (s.hali || 'kizima') === 'kizima').length;
}

function idadiKwenyeEvent(e, kifaaId) {
  return (e.mistari || []).reduce((a, m) => a + (m.kifaaId === kifaaId ? Number(m.idadi) || 0 : 0), 0);
}

// Vinavyopatikana kwa kipindi [anza, mwisho] bila kuhesabu event "isipokuwa".
// Inaangalia kila siku na kuchukua siku yenye matumizi makubwa zaidi.
export function upatikanaji({ kifaa, stooId, anza, mwisho, isipokuwa, events, serials, mipangilio }) {
  const total = jumlaStoo(kifaa, stooId, serials);
  const shika = haliZinazoshikilia(mipangilio);
  const wengine = events.filter(e => e.id !== isipokuwa && e.stooId === stooId && shika.includes(e.hali)
    && e.kupangaAnza && e.kupangaMwisho && e.kupangaAnza <= mwisho && e.kupangaMwisho >= anza
    && idadiKwenyeEvent(e, kifaa.id) > 0);
  let juu = 0;
  for (const d of sikuZote(anza, mwisho)) {
    let siku = 0;
    for (const e of wengine) if (e.kupangaAnza <= d && e.kupangaMwisho >= d) siku += idadiKwenyeEvent(e, kifaa.id);
    if (siku > juu) juu = siku;
  }
  return {
    total,
    vimechukuliwa: juu,
    vipo: total - juu,
    migongano: wengine.map(e => ({ id: e.id, jina: e.jina, namba: e.namba, idadi: idadiKwenyeEvent(e, kifaa.id) })),
  };
}

// Kwa siku moja: vilivyobaki (kwa ratiba)
export function vilivyobakiSiku({ kifaa, stooId, siku, events, serials, mipangilio }) {
  const r = upatikanaji({ kifaa, stooId, anza: siku, mwisho: siku, isipokuwa: null, events, serials, mipangilio });
  return r;
}

// Upungufu wa event nzima: kwa kila mstari, kiasi kinachokosekana
export function upungufuWaEvent(e, { vifaa, events, serials, mipangilio }) {
  const out = [];
  if (!e || e.hali === 'imefutwa' || !e.stooId || !e.kupangaAnza || !e.kupangaMwisho) return out;
  const kwaKifaa = {};
  for (const m of e.mistari || []) kwaKifaa[m.kifaaId] = (kwaKifaa[m.kifaaId] || 0) + (Number(m.idadi) || 0);
  for (const [kifaaId, idadi] of Object.entries(kwaKifaa)) {
    const kifaa = vifaa.find(v => v.id === kifaaId);
    if (!kifaa) continue;
    const r = upatikanaji({ kifaa, stooId: e.stooId, anza: e.kupangaAnza, mwisho: e.kupangaMwisho, isipokuwa: e.id, events, serials, mipangilio });
    const baki = r.vipo - idadi;
    if (baki < 0) out.push({ kifaaId, jina: kifaa.jina, baki, migongano: r.migongano });
  }
  return out;
}

// Hesabu ya quotation
export function hesabuQuote(e, { vifaa, mipangilio }) {
  const siku = sikuKati(e.matumiziAnza, e.matumiziMwisho);
  const k = kizidisho(siku, mipangilio && mipangilio.vizidisho);
  const mistari = (e.mistari || []).map(m => {
    const kifaa = vifaa.find(v => v.id === m.kifaaId) || {};
    return {
      kifaaId: m.kifaaId,
      jina: kifaa.jina || m.jina || 'Kifaa',
      kundi: kifaa.kundi || '',
      idadi: Number(m.idadi) || 0,
      beiSiku: Number(m.beiSiku) || 0,
      punguzo: Number(m.punguzo) || 0,
      kizidisho: k,
      jumla: jumlaMstari(m, k),
    };
  });
  const kabla = mistari.reduce((a, m) => a + m.jumla, 0);
  const vatAsilimia = Number(mipangilio && mipangilio.vat) || 0;
  const vat = Math.round(kabla * vatAsilimia / 100);
  return { siku, kizidisho: k, mistari, kabla, vatAsilimia, vat, jumla: kabla + vat };
}

export const tsh = n => 'TSh ' + Math.round(Number(n) || 0).toLocaleString('en-US');

// 07XX… au +255… → 255XXXXXXXXX kwa WhatsApp
export function simuWa(simu) {
  let s = String(simu || '').replace(/\D/g, '');
  if (s.startsWith('0')) s = '255' + s.slice(1);
  if (s.length === 9) s = '255' + s;
  return s;
}

export const VIZIDISHO_MSINGI = [
  { siku: 1, k: 1 },
  { siku: 2, k: 1.5 },
  { siku: 3, k: 1.75 },
  { siku: 4, k: 2 },
];

// ---------- Awamu 4: invoice, malipo, gharama, faida ----------

export const NJIA_MALIPO = ['Taslimu', 'M-Pesa', 'Mixx by Yas', 'Airtel Money', 'HaloPesa', 'Benki'];
export const AINA_GHARAMA = ['Usafiri', 'Vijana / mafundi', 'Mafuta ya jenereta', 'Chakula', 'Malazi', 'Matengenezo', 'Nyingine'];

// Fedha za event moja: kiasi cha kulipwa ni cha invoice ikiwepo, la sivyo cha event yenyewe
export function fedhaZaEvent(e, { invoices = [], malipo = [], gharama = [], vifaa, mipangilio }) {
  const inv = invoices.filter(i => i.eventId === e.id).sort((a, b) => (b.imeundwa || 0) - (a.imeundwa || 0))[0] || null;
  const q = hesabuQuote(e, { vifaa, mipangilio });
  const jumla = inv ? Number(inv.jumla) || 0 : q.jumla;
  const mapatoBilaVat = inv ? Number(inv.kabla) || 0 : q.kabla;
  const imelipwa = malipo.filter(m => m.eventId === e.id).reduce((a, m) => a + (Number(m.kiasi) || 0), 0);
  const matumizi = gharama.filter(g => g.eventId === e.id).reduce((a, g) => a + (Number(g.kiasi) || 0), 0);
  return {
    invoice: inv,
    jumla,
    imelipwa,
    salio: jumla - imelipwa,
    asilimia: jumla > 0 ? Math.round(imelipwa / jumla * 100) : 0,
    gharama: matumizi,
    faida: mapatoBilaVat - matumizi,
    faidaAsilimia: mapatoBilaVat > 0 ? Math.round((mapatoBilaVat - matumizi) / mapatoBilaVat * 100) : 0,
  };
}

// Idadi ya vifaa halisi vya aina hii (vyote, hata vibovu): vilivyonunuliwa
export function vipandeVyote(kifaa, serials) {
  if (kifaa.aina === 'bulk') return Object.values(kifaa.idadi || {}).reduce((a, n) => a + (Number(n) || 0), 0);
  return serials.filter(s => s.kifaaId === kifaa.id).length;
}

// Kifaa kimerudisha kiasi gani: sehemu yake kwenye event zilizothibitishwa na kumalizika
export function mapatoYaKifaa(kifaa, { events, serials, mipangilio, vifaa, hadi }) {
  let mapato = 0, siku = 0, idadiEvents = 0;
  for (const e of events) {
    if (e.hali !== 'imethibitishwa' || !e.matumiziMwisho || e.matumiziMwisho > hadi) continue;
    const q = hesabuQuote(e, { vifaa, mipangilio });
    const mist = q.mistari.filter(m => m.kifaaId === kifaa.id);
    if (!mist.length) continue;
    idadiEvents++;
    siku += q.siku;
    mapato += mist.reduce((a, m) => a + m.jumla, 0);
  }
  const vipande = vipandeVyote(kifaa, serials);
  const gharama = (Number(kifaa.beiNunua) || 0) * vipande;
  return {
    mapato, siku, idadiEvents, vipande, gharama,
    asilimia: gharama > 0 ? Math.round(mapato / gharama * 100) : null,
    salio: gharama - mapato,
  };
}
