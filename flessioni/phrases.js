// Frase sotto il titolo (cambia ogni giorno, ~30 giorni prima di rivederne una) e sfida della settimana
const Q = [
  ['Soffri adesso e vivi il resto della vita da campione.', 'Muhammad Ali'],
  ['Non contare i giorni, fa che i giorni contino.', 'Muhammad Ali'],
  ['Il successo è la somma di piccoli sforzi, ripetuti giorno dopo giorno.', 'Robert Collier'],
  ['Siamo ciò che facciamo ripetutamente. L’eccellenza è un’abitudine.', 'Will Durant'],
  ['Un viaggio di mille miglia inizia con un singolo passo.', 'Lao Tzu'],
  ['Cadi sette volte, rialzati otto.', 'proverbio giapponese'],
  ['Non è la montagna che conquistiamo, ma noi stessi.', 'Edmund Hillary'],
  ['Ho fallito ancora e ancora nella vita. Ed è per questo che ho successo.', 'Michael Jordan'],
  ['Non è che abbiamo poco tempo, ma ne perdiamo molto.', 'Seneca'],
  ['Non osiamo non perché le cose siano difficili: sono difficili perché non osiamo.', 'Seneca'],
  ['Ciò che sta sulla strada diventa la strada.', 'Marco Aurelio'],
  ['Se al mattino ti pesa alzarti, ricordati: mi alzo per fare il mio lavoro di uomo.', 'Marco Aurelio'],
  ['Non temo chi ha provato diecimila calci una volta, ma chi ha provato un calcio diecimila volte.', 'Bruce Lee (attribuita)'],
  ['Ieri è storia, domani è mistero, ma oggi è un dono.', 'Kung Fu Panda'],
  ['Dai la cera, togli la cera.', 'Karate Kid'],
  ['Ciò che facciamo in vita riecheggia nell’eternità.', 'Il Gladiatore'],
  ['Non è finita finché non è finita.', 'Yogi Berra'],
  ['Tutto ciò che dobbiamo decidere è che cosa fare del tempo che ci è concesso.', 'Il Signore degli Anelli'],
  ['Perché cadiamo? Per imparare a rialzarci.', 'Batman Begins'],
  ['Oggi in cuffia: Eye of the Tiger.', 'Survivor'],
  ['Oggi in cuffia: Lose Yourself.', 'Eminem'],
  ['Oggi in cuffia: Don’t Stop Me Now.', 'Queen'],
];
// frasi che dipendono dai tuoi dati: se non valgono oggi, al loro posto va una citazione
const D = [
  () => { const n = streak(); return n ? `Giorno ${n} di fila.` : null; },
  () => { const n = streak(); return n && !state.days[key(new Date())] ? `${n} giorni di fila: oggi li tieni vivi.` : null; },
  () => { const y = new Date(); y.setDate(y.getDate() - 1); const k = key(y), s = state.sessions.filter(x => key(new Date(x.at)) === k); return s.length ? `Ieri ${fmt(Math.min(...s.map(x => x.ms)))}. Oggi?` : null; },
  () => bestMs() ? `Il tuo record è ${fmt(bestMs())}. Ci arrivi?` : null,
  () => { const t = weekTarget(); return t ? `Da battere questa settimana: ${fmt(t)}.` : null; },
  () => { const n = Object.keys(state.days).length; return n > 1 ? `${n} giorni fatti finora.` : null; },
  () => { const n = streak(), m = [7, 14, 30, 60, 100].find(x => x > n); return n && m ? `Ancora ${m - n} ${m - n === 1 ? 'giorno' : 'giorni'} ai ${m} di fila.` : null; },
  () => state.days[key(new Date())] ? 'Oggi è già tuo.' : 'Venti flessioni: meno di un minuto.'
];
// ordine diverso a ogni giro di 30 giorni (mescolamento con seme)
function rnd(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function phrase() {
  const now = new Date(), day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
  const size = Q.length + D.length, cycle = Math.floor(day / size), order = [...Array(size).keys()], r = rnd(cycle + 7);
  for (let i = size - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const pick = order[day % size];
  if (pick >= Q.length) { const t = D[pick - Q.length](); if (t) return t; }
  const q = Q[(pick >= Q.length ? day : pick) % Q.length];
  return `${q[0]} — ${q[1]}`;
}

// sfida: il miglior tempo della settimana scorsa (settimana da lunedì)
function weekStart() { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); }
function weekTarget() {
  const to = weekStart(), from = to - 7 * 864e5, t = state.sessions.filter(s => s.at >= from && s.at < to).map(s => s.ms);
  return t.length ? Math.min(...t) : 0;
}
function weekBest() { const t = state.sessions.filter(s => s.at >= weekStart()).map(s => s.ms); return t.length ? Math.min(...t) : 0; }
