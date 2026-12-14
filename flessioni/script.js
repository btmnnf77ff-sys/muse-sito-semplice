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
  $('time').textContent = fmt(elapsed());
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

function render() {
  const done = !!state.days[key(new Date())], r = state.run;
  const day = new Date().toLocaleDateString('it-IT', { weekday: 'long' });
  $('today').textContent = day[0].toUpperCase() + day.slice(1) + (done ? ': fatto ✓' : ': da fare');
  $('today').classList.toggle('done', done);
  $('main').textContent = r ? 'FINISH' : 'START';
  $('main').classList.toggle('run', !!r);
  $('extra').hidden = !r;
  $('pause').textContent = r && !r.since ? 'Riprendi' : 'Pausa';
  $('streak').textContent = streak();
  $('total').textContent = Object.keys(state.days).length;
  $('best').textContent = state.sessions.length || state.best ? fmt(Math.min(state.best || Infinity, ...state.sessions.map(s => s.ms))) : '–';
  calendar();
  log();
  cancelAnimationFrame(frame);
  tick();
}

const commit = () => { save(); render(); };

$('main').onclick = () => {
  if (!state.run) state.run = { since: Date.now(), acc: 0 };
  else {
    const ms = elapsed();
    state.sessions.unshift({ at: Date.now(), ms });
    state.days[key(new Date())] = true;
    state.best = Math.min(state.best || Infinity, ms);
    state.run = null;
    commit();
    $('time').textContent = fmt(ms);
    celebrate();
    return;
  }
  commit();
};
// Dopo FINISH: riquadro con gli ultimi 7 giorni, oggi si aggancia alla serie
let partyTimer = 0;
function celebrate() {
  const n = streak(), box = $('party'), d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - 6);
  let dots = '';
  for (let i = 0; i < 7; i++) {
    dots += `<i class="${state.days[key(d)] ? 'on' : ''}${i === 6 ? ' last' : ''}">${d.getDate()}</i>`;
    d.setDate(d.getDate() + 1);
  }
  box.innerHTML = `<b>${n} ${n === 1 ? 'giorno' : 'giorni'} di fila</b><div>${dots}</div>`;
  box.hidden = false;
  clearTimeout(partyTimer);
  partyTimer = setTimeout(() => { box.hidden = true; }, 3800);
}
$('party').onclick = () => { $('party').hidden = true; };

$('pause').onclick = () => {
  const r = state.run;
  if (r.since) { r.acc = elapsed(); r.since = null; } else r.since = Date.now();
  commit();
};
$('cancel').onclick = () => { state.run = null; commit(); };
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
document.querySelector('nav').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  for (const n of document.querySelectorAll('nav button')) {
    const on = n === b;
    on ? n.setAttribute('aria-current', 'page') : n.removeAttribute('aria-current');
    $('v-' + n.dataset.v).hidden = !on;
  }
  scrollTo(0, 0);
};
document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
render();
