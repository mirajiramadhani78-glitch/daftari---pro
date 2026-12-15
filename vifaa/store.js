// Hifadhi ya data: Firebase ya Daftari Pro (maduka/{dukaId}/uk…), au hifadhi ya majaribio (?demo) kwenye kivinjari tu.

const FB = 'https://www.gstatic.com/firebasejs/11.6.0/';

export async function fungua() {
  if (new URLSearchParams(location.search).has('demo')) return demoStore();
  return firebaseStore();
}

async function firebaseStore() {
  const cfg = window.APP_CONFIG && window.APP_CONFIG.firebase;
  if (!cfg) throw new Error('config');
  const [{ initializeApp }, A, F] = await Promise.all([
    import(FB + 'firebase-app.js'),
    import(FB + 'firebase-auth.js'),
    import(FB + 'firebase-firestore.js'),
  ]);
  const app = initializeApp(cfg);
  const auth = A.getAuth(app);
  const user = await new Promise(res => {
    const off = A.onAuthStateChanged(auth, u => { off(); res(u); });
  });
  if (!user) return { hali: 'hajaingia' };
  const db = F.getFirestore(app);

  let dukaId = null;
  try {
    const a = await F.getDoc(F.doc(db, 'akaunti', user.uid));
    if (a.exists()) dukaId = a.data().dukaId || null;
  } catch { /* nje ya mtandao */ }
  if (!dukaId) { try { dukaId = localStorage.getItem('dp-duka-' + user.uid); } catch { } }
  if (!dukaId) return { hali: 'hakunaBiashara' };

  const ref = (col, id) => id ? F.doc(db, 'maduka', dukaId, col, id) : F.collection(db, 'maduka', dukaId, col);

  return {
    hali: 'tayari',
    demo: false,
    user: { uid: user.uid, email: user.email || '' },
    dukaId,
    sikilizaDuka(cb, kosa) {
      return F.onSnapshot(F.doc(db, 'maduka', dukaId), s => cb(s.exists() ? { id: s.id, ...s.data() } : null), kosa);
    },
    sikiliza(col, cb, kosa) {
      return F.onSnapshot(ref(col), s => cb(s.docs.map(d => ({ id: d.id, ...d.data() }))), kosa);
    },
    async weka(col, id, data) { await F.setDoc(ref(col, id), data, { merge: true }); return id; },
    async ongeza(col, data) { const r = await F.addDoc(ref(col), data); return r.id; },
    async futa(col, id) { await F.deleteDoc(ref(col, id)); },
    // Namba inayofuata (event, quotation) bila kurudiwa hata watu wawili wakiandika pamoja
    async nambaIjayo(jina) {
      const r = ref('ukMipangilio', 'namba');
      return F.runTransaction(db, async tx => {
        const s = await tx.get(r);
        const n = ((s.exists() && s.data()[jina]) || 0) + 1;
        tx.set(r, { [jina]: n }, { merge: true });
        return n;
      });
    },
    idMpya(col) { return F.doc(ref(col)).id; },
  };
}

// Hifadhi ya majaribio: localStorage, pamoja na mfano wa Chuga Lights
function demoStore() {
  const KEY = 'dp-vifaa-demo';
  let data;
  try { data = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { data = null; }
  if (!data) data = mfano();
  const wasikilizaji = {};
  const hifadhi = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { } };
  const tangaza = col => (wasikilizaji[col] || []).forEach(cb => cb(orodha(col)));
  const orodha = col => Object.entries(data[col] || {}).map(([id, v]) => ({ id, ...v }));
  let seq = Date.now();
  const id = () => 'd' + (seq++).toString(36);
  return {
    hali: 'tayari',
    demo: true,
    user: { uid: 'demo', email: 'demo@daftaripro.co.tz' },
    dukaId: 'demo',
    sikilizaDuka(cb) {
      cb({ id: 'demo', jina: 'Chuga Lights (majaribio)', simu: '0765 871 478', mahali: 'P.O. Box 58', mmiliki: 'demo', imethibitishwa: true });
      return () => { };
    },
    sikiliza(col, cb) {
      (wasikilizaji[col] = wasikilizaji[col] || []).push(cb);
      setTimeout(() => cb(orodha(col)), 0);
      return () => { wasikilizaji[col] = wasikilizaji[col].filter(x => x !== cb); };
    },
    async weka(col, i, v) { data[col] = data[col] || {}; data[col][i] = { ...(data[col][i] || {}), ...v }; hifadhi(); tangaza(col); return i; },
    async ongeza(col, v) { const i = id(); data[col] = data[col] || {}; data[col][i] = v; hifadhi(); tangaza(col); return i; },
    async futa(col, i) { if (data[col]) delete data[col][i]; hifadhi(); tangaza(col); },
    async nambaIjayo(jina) { data._namba = data._namba || {}; data._namba[jina] = (data._namba[jina] || 0) + 1; hifadhi(); return data._namba[jina]; },
    idMpya() { return id(); },
    anzaUpya() { localStorage.removeItem(KEY); location.reload(); },
  };
}

function mfano() {
  const d = new Date();
  const leo = d.toISOString().slice(0, 10);
  const ongeza = n => new Date(Date.parse(leo) + n * 864e5).toISOString().slice(0, 10);
  const ukSerial = {};
  for (let i = 1; i <= 10; i++) ukSerial['mh' + i] = { kifaaId: 'mh380', namba: 'MH-' + String(i).padStart(2, '0'), stooId: 'stoo1', hali: i === 10 ? 'kibovu' : 'kizima' };
  return {
    _namba: { event: 3, quote: 0, invoice: 1 },
    ukStoo: { stoo1: { jina: 'Stoo kuu' } },
    ukVifaa: {
      mh380: { jina: 'Moving Head 380w', kundi: 'Taa', kundiDogo: 'Moving heads', aina: 'serial', beiSiku: 100000, beiNunua: 693900 },
      par18: { jina: 'Par LED 18x12', kundi: 'Taa', kundiDogo: 'Par', aina: 'bulk', beiSiku: 15000, beiNunua: 120000, idadi: { stoo1: 20 } },
      smoke: { jina: 'Smoke machine 1500w', kundi: 'Athari', kundiDogo: 'Moshi', aina: 'bulk', beiSiku: 50000, beiNunua: 350000, idadi: { stoo1: 2 } },
    },
    ukSerial,
    ukWateja: {
      m1: { jina: 'Bwana Harusi - Lushoto', simu: '0712 000 111', mahali: 'Lushoto' },
      m2: { jina: 'Kanisa la Soni', simu: '0754 000 222', mahali: 'Soni' },
    },
    ukEvents: {
      e1: { namba: 1, jina: 'Harusi ya Lushoto', mtejaId: 'm1', mahali: 'Lushoto', stooId: 'stoo1', hali: 'imethibitishwa', matumiziAnza: ongeza(6), matumiziMwisho: ongeza(9), kupangaAnza: ongeza(5), kupangaMwisho: ongeza(10), mistari: [{ kifaaId: 'mh380', idadi: 4, beiSiku: 100000, punguzo: 0 }, { kifaaId: 'par18', idadi: 8, beiSiku: 15000, punguzo: 0 }] },
      e0: { namba: 3, jina: 'Mahafali ya Shule ya Soni', mtejaId: 'm2', mahali: 'Soni', stooId: 'stoo1', hali: 'imethibitishwa', matumiziAnza: ongeza(-20), matumiziMwisho: ongeza(-19), kupangaAnza: ongeza(-21), kupangaMwisho: ongeza(-18), mistari: [{ kifaaId: 'mh380', idadi: 6, beiSiku: 100000, punguzo: 0 }, { kifaaId: 'par18', idadi: 12, beiSiku: 15000, punguzo: 0 }] },
      e2: { namba: 2, jina: 'Tamasha la Krismasi', mtejaId: 'm2', mahali: 'Soni', stooId: 'stoo1', hali: 'ulizo', matumiziAnza: ongeza(8), matumiziMwisho: ongeza(8), kupangaAnza: ongeza(8), kupangaMwisho: ongeza(9), mistari: [{ kifaaId: 'mh380', idadi: 6, beiSiku: 100000, punguzo: 10 }, { kifaaId: 'smoke', idadi: 1, beiSiku: 50000, punguzo: 0 }] },
    },
    ukQuotes: {},
    ukInvoices: { i0: { eventId: 'e0', namba: 1, tarehe: ongeza(-25), ilipweKabla: ongeza(-20), mteja: { jina: 'Kanisa la Soni', simu: '0754 000 222', mahali: 'Soni' }, event: { jina: 'Mahafali ya Shule ya Soni', namba: 3, mahali: 'Soni', matumiziAnza: ongeza(-20), matumiziMwisho: ongeza(-19) }, siku: 2, kizidisho: 1.5, mistari: [{ kifaaId: 'mh380', jina: 'Moving Head 380w', idadi: 6, beiSiku: 100000, punguzo: 0, kizidisho: 1.5, jumla: 900000 }, { kifaaId: 'par18', jina: 'Par LED 18x12', idadi: 12, beiSiku: 15000, punguzo: 0, kizidisho: 1.5, jumla: 270000 }], kabla: 1170000, vatAsilimia: 0, vat: 0, jumla: 1170000, imeundwa: 1 } },
    ukMalipo: { p1: { eventId: 'e0', kiasi: 600000, njia: 'M-Pesa', tarehe: ongeza(-24), efd: '' }, p2: { eventId: 'e0', kiasi: 400000, njia: 'Taslimu', tarehe: ongeza(-20), efd: '' }, p3: { eventId: 'e1', kiasi: 500000, njia: 'M-Pesa', tarehe: ongeza(-2), efd: '' } },
    ukGharama: { g1: { eventId: 'e0', aina: 'Usafiri', kiasi: 100000, maelezo: 'Gari la kukodi', tarehe: ongeza(-20) }, g2: { eventId: 'e0', aina: 'Vijana / mafundi', kiasi: 60000, maelezo: '3 × 20,000', tarehe: ongeza(-20) } },
    ukMipangilio: {},
  };
}
