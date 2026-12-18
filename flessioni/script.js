const KEY = 'flessioni-enk-v1';
const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2, '0');
const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

let state = { days: { '2026-12-12': true }, sessions: [], run: null };
try { state = Object.assign(state, JSON.parse(localStorage.getItem(KEY))); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { alert('Impossibile salvare i dati su questo browser.'); } };
save();

// state.run = { since: avvio ms (null se in pausa), acc: ms già contati }
const elapsed = () => state.run ? state.run.acc + (state.run.since ? Date.now() - state.run.since : 0) : 0;
const fmt = ms => { const t = Math.floor(ms / 100); return `${pad(Math.floor(t / 600))}:${pad(Math.floor(t / 10) % 60)}.${t % 10}`; };

let frame = 0;
function tick() {
  $('ftime').textContent = fmt(elapsed());
  if (state.run && state.run.since) frame = requestAnimationFrame(tick);
}

function streak() {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  if (!state.days[key(d)]) d.setDate(d.getDate() - 1); // oggi non ancora fatto: la serie resta valida
  let n = 0;
  while (state.days[key(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

let shown = new Date();
function calendar() {
  const now = new Date(), y = shown.getFullYear(), m = shown.getMonth(), today = key(now);
  $('mname').textContent = shown.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });
  $('next').disabled = y > now.getFullYear() || (y === now.getFullYear() && m >= now.getMonth());
  const box = $('days');
  box.textContent = '';
  for (let i = (new Date(y, m, 1).getDay() + 6) % 7; i > 0; i--) box.append(document.createElement('span'));
  for (let n = 1, last = new Date(y, m + 1, 0).getDate(); n <= last; n++) {
    const b = document.createElement('button'), k = key(new Date(y, m, n));
    b.textContent = n;
    b.dataset.k = k;
    b.disabled = k > today;
    // l / r: il giorno prima / dopo è fatto, quindi la fascia della serie continua da quel lato
    const near = j => state.days[key(new Date(y, m, n + j))];
    b.className = [state.days[k] && 'done', state.days[k] && near(-1) && 'l', state.days[k] && near(1) && 'r', k === today && 'now'].filter(Boolean).join(' ');
    b.setAttribute('aria-pressed', !!state.days[k]);
    box.append(b);
  }
}

function log() {
  const ul = $('log');
  ul.textContent = '';
  if (!state.sessions.length) ul.innerHTML = '<li class="empty">Nessuna sessione. Premi START per la prima.</li>';
  state.sessions.slice(0, 30).forEach((s, i) => {
    const d = new Date(s.at), li = document.createElement('li');
    li.innerHTML = `<span>${d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' })} · ${pad(d.getHours())}:${pad(d.getMinutes())}</span><b>${fmt(s.ms)}</b><button aria-label="Elimina sessione" data-i="${i}">✕</button>`;
    ul.append(li);
  });
}

const bestMs = () => { const all = state.sessions.map(x => x.ms); if (state.best) all.push(state.best); return all.length ? Math.min(...all) : 0; };

// ultimi 7 giorni, oggi per ultimo
function weekDots() {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - 6);
  let h = '';
  for (let i = 0; i < 7; i++) {
    h += `<i class="${state.days[key(d)] ? 'on' : ''}${i === 6 ? ' last' : ''}">${d.getDate()}</i>`;
    d.setDate(d.getDate() + 1);
  }
  return h;
}

// il service worker non legge localStorage: gli lascio i giorni fatti per il testo della notifica
async function share() {
  try { (await caches.open('flessioni-stato')).put('stato', new Response(JSON.stringify(Object.keys(state.days)))); } catch (e) {}
}

function render() {
  const done = !!state.days[key(new Date())], n = streak();
  const day = new Date().toLocaleDateString('it-IT', { weekday: 'long' });
  $('today').textContent = day[0].toUpperCase() + day.slice(1) + (done ? ': fatto ✓' : ': da fare');
  $('today').classList.toggle('done', done);
  $('streak').textContent = n;
  $('slabel').innerHTML = (n === 1 ? 'giorno' : 'giorni') + '<br>di fila';
  $('week').innerHTML = weekDots();
  const ph = phrase();
  $('phrase').firstChild.textContent = ph[0];
  $('phrase').lastChild.textContent = ph[1] ? '— ' + ph[1] : '';
  const t = weekTarget(), wb = weekBest();
  $('chal').textContent = !t ? '' : wb && wb < t ? `Sfida della settimana battuta ✓ ${fmt(wb)}` : `Sfida della settimana: batti ${fmt(t)}`;
  $('total').textContent = Object.keys(state.days).length;
  $('best').textContent = bestMs() ? fmt(bestMs()) : '–';
  calendar();
  log();
  share();
}

const commit = () => { save(); render(); };

// suoni del conto alla rovescia (l'audio si sblocca dentro il tocco su START)
let ac = null, lock = null, cd = 0, sureMs = 0;
function beep(f, len) {
  try {
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.frequency.value = f; g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
  } catch (e) {}
}
async function awake(on) {
  try {
    if (on) lock = await navigator.wakeLock.request('screen');
    else if (lock) { await lock.release(); lock = null; }
  } catch (e) {}
}

// schermata del timer a tutto schermo
function showLive() {
  $('focus').hidden = false;
  $('count').hidden = $('stop').hidden = $('sure').hidden = true;
  $('live').hidden = false;
  $('rec').textContent = weekTarget() ? 'Sfida: batti ' + fmt(weekTarget()) : bestMs() ? 'Da battere: ' + fmt(bestMs()) : '';
  $('pause').textContent = state.run.since ? 'Pausa' : 'Riprendi';
  cancelAnimationFrame(frame);
  tick();
}
function leave() { clearTimeout(cd); cancelAnimationFrame(frame); $('focus').hidden = true; awake(false); }

$('main').onclick = () => {
  if (state.run) return showLive();
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {}
  let n = 3;
  $('focus').hidden = false;
  $('live').hidden = $('sure').hidden = true;
  $('count').hidden = $('stop').hidden = false;
  awake(true);
  const step = () => {
    if (!n) { beep(990, .45); state.run = { since: Date.now(), acc: 0 }; save(); showLive(); return; }
    beep(660, .15);
    const c = $('count');
    c.textContent = n--;
    c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop');
    cd = setTimeout(step, 900);
  };
  step();
};
$('stop').onclick = leave;
$('cancel').onclick = () => { state.run = null; leave(); commit(); };
$('pause').onclick = () => {
  const r = state.run;
  if (r.since) { r.acc = elapsed(); r.since = null; } else r.since = Date.now();
  save();
  showLive();
};
$('finish').onclick = () => {
  const ms = elapsed();
  if (ms >= 10000) return finish(ms);
  sureMs = ms;
  $('sure').querySelector('b').textContent = `Solo ${Math.max(1, Math.round(ms / 1000))} s. Salvo davvero?`;
  $('sure').hidden = false;
};
$('yes').onclick = () => finish(sureMs);
$('no').onclick = () => { $('sure').hidden = true; };

function finish(ms) {
  const old = bestMs(), tgt = weekTarget(), wk = !!tgt && ms < tgt && !(weekBest() && weekBest() < tgt);
  state.sessions.unshift({ at: Date.now(), ms });
  state.days[key(new Date())] = true;
  state.best = old ? Math.min(old, ms) : ms;
  state.run = null;
  leave();
  commit();
  celebrate(ms, !!old && ms < old, wk);
}

let partyTimer = 0;
function celebrate(ms, record, wk) {
  const n = streak(), box = $('party');
  box.innerHTML = `${record ? '<span class="new">Nuovo record</span> ' : ''}${wk ? '<span class="new">Record della settimana</span>' : ''}<b>${n} ${n === 1 ? 'giorno' : 'giorni'} di fila</b><div class="dots">${weekDots()}</div><p class="t">Tempo di oggi: ${fmt(ms)}</p>`;
  box.hidden = false;
  clearTimeout(partyTimer);
  partyTimer = setTimeout(closeParty, 4500);
}
// dopo la festa: se l'ultima copia (o il primo giorno) ha più di 7 giorni, la propongo
function closeParty() {
  clearTimeout(partyTimer);
  $('party').hidden = true;
  const since = state.bk || Date.parse(Object.keys(state.days).sort()[0] + 'T00:00:00');
  if (Date.now() - since >= 7 * 864e5) $('weekly').hidden = false;
}
$('party').onclick = closeParty;

let toastTimer = 0;
function toast(m) {
  $('toast').textContent = m;
  $('toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('on'), 3200);
}

// copia di sicurezza: solo giorni, sessioni e record (mai il codice delle notifiche)
async function backup() {
  const name = `flessioni-${key(new Date())}.json`;
  const json = JSON.stringify({ app: 'flessioni', days: state.days, sessions: state.sessions, best: state.best || null });
  const file = new File([json], name, { type: 'application/json' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file] });
    else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file); a.download = name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }
  } catch (e) {
    if (e.name !== 'AbortError') toast('Non sono riuscito a salvare la copia.');
    return;
  }
  state.bk = Date.now();
  save();
  $('weekly').hidden = true;
  toast('Copia pronta.');
}
$('bk').onclick = backup;
$('wsave').onclick = backup;
$('wlater').onclick = () => { $('weekly').hidden = true; };
$('rs').onclick = () => $('file').click();
$('file').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (d.app !== 'flessioni' || !d.days || !Array.isArray(d.sessions) || !d.sessions.every(x => Number.isFinite(x.at) && Number.isFinite(x.ms))) throw new Error();
    if (!confirm('Sostituire i dati di questo telefono con quelli della copia?')) return;
    state = { days: d.days, sessions: d.sessions, best: Number.isFinite(d.best) ? d.best : null, run: null, bk: Date.now() };
    commit();
    toast('Dati ripristinati.');
  } catch (err) { toast('Questo file non è una copia valida.'); }
};
$('days').onclick = e => {
  const k = e.target.dataset.k;
  if (!k || e.target.disabled) return;
  if (state.days[k]) delete state.days[k]; else state.days[k] = true;
  commit();
};
$('log').onclick = e => {
  const i = e.target.dataset.i;
  if (i === undefined || !confirm('Eliminare la sessione? Il giorno resta segnato sul calendario.')) return;
  const [gone] = state.sessions.splice(+i, 1);
  // il miglior tempo si ricalcola dalle sessioni rimaste
  if (gone.ms === state.best) state.best = state.sessions.length ? Math.min(...state.sessions.map(s => s.ms)) : null;
  commit();
};
$('prev').onclick = () => { shown = new Date(shown.getFullYear(), shown.getMonth() - 1, 1); calendar(); };
$('next').onclick = () => { shown = new Date(shown.getFullYear(), shown.getMonth() + 1, 1); calendar(); };
const bar = document.querySelector('nav'), slide = $('slide'), tabs = [...bar.querySelectorAll('button')];
const current = () => tabs.findIndex(b => b.hasAttribute('aria-current'));
function show(b) {
  if (b.hasAttribute('aria-current')) return;
  for (const n of tabs) {
    const on = n === b;
    on ? n.setAttribute('aria-current', 'page') : n.removeAttribute('aria-current');
    $('v-' + n.dataset.v).hidden = !on;
  }
  scrollTo(0, 0);
}
// barra in basso: tocco, oppure dito trascinato da una sezione all'altra
let drag = false;
function follow(e) {
  const r = bar.getBoundingClientRect(), w = (r.width - 14) / 3;
  const x = Math.min(2 * w, Math.max(0, e.clientX - r.left - 7 - w / 2));
  slide.style.transform = `translateX(${x}px)`;
  show(tabs[Math.round(x / w)]);
}
const drop = () => { drag = false; bar.classList.remove('drag'); slide.style.transform = `translateX(${current() * 100}%)`; };
bar.addEventListener('pointerdown', e => { drag = true; bar.setPointerCapture(e.pointerId); bar.classList.add('drag'); follow(e); });
bar.addEventListener('pointermove', e => { if (drag) follow(e); });
bar.addEventListener('pointerup', drop);
bar.addEventListener('pointercancel', drop);
bar.onclick = e => { const b = e.target.closest('button'); if (b) { show(b); drop(); } }; // tastiera
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  render();
  if (state.run) { awake(true); showLive(); }
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
render();
if (state.run) showLive(); // app riaperta a sessione in corso
