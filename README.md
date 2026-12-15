# Daftari Pro

Hesabu za biashara kwenye simu: maduka (mauzo, stoo, madeni, ripoti) na mawakala wa pesa (floti, miamala, kamisheni, hesabu ya jioni).

- Mteja anajisajili mwenyewe, anapata siku 14 za majaribio, kisha analipa kwa mwezi.
- Kifurushi kikiisha, data inabaki salama lakini hawezi kurekodi mpaka alipie.
- Admin (barua pepe iliyo kwenye `config.js` na `firestore.rules`) anaona biashara zote, anathibitisha malipo, anawasha na kufunga.

## Mipangilio
1. `config.js`: weka bei, namba ya kulipia, WhatsApp yako na mipangilio ya Firebase.
2. Firebase → Firestore → Rules: bandika yaliyomo kwenye `firestore.rules`, kisha Publish.

## Vifaa vya event (`vifaa/`)
Moduli ya biashara za kukodisha vifaa vya event (taa, sauti n.k.): vifaa kwa serial au kwa idadi, stoo, wateja, events, onyo la upungufu wa vifaa, ratiba ya siku 14, bei kwa siku na kizidisho, na quotation yenye letterhead (PDF na WhatsApp).

- Inafunguliwa kutoka **Zaidi → Vifaa vya event**, au moja kwa moja `daftaripro.co.tz/vifaa/`.
- Inatumia akaunti na biashara ile ile ya Daftari Pro; data iko `maduka/{dukaId}/uk…` (ukStoo, ukVifaa, ukSerial, ukWateja, ukEvents, ukQuotes, ukInvoices, ukMalipo, ukGharama, ukMipangilio). Sheria za `firestore.rules` zilizopo zinatosha.
- Malipo na faida: invoice kutoka event (INV-0001), malipo kwa njia yoyote pamoja na namba ya risiti ya EFD, salio, gharama za event (usafiri, vijana, mafuta…), faida ya event, na kwa kila kifaa: kimerudisha asilimia ngapi ya bei yake ya kununua (mmiliki tu).
- Majaribio bila kugusa data halisi: `daftaripro.co.tz/vifaa/?demo` (data inabaki kwenye kivinjari tu).
- Hesabu ziko `vifaa/logic.js`; Firebase na hifadhi ya majaribio ziko `vifaa/store.js`; skrini ziko `vifaa/app.js`.
