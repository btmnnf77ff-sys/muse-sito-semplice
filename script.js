const STORAGE_KEY='muse-20-flessioni-v2';
const REPS_PER_DAY=20;
const defaultState={completedDays:{'2026-12-12':true},sessions:[]}; // 12 dic 2026: già confermate dall'utente
let state=loadState();
let elapsedBeforePause=0,startedAt=null,timerId=null;
const now=new Date();
let viewYear=now.getFullYear(),viewMonth=now.getMonth();
const el={};
['today-date','today-pill','today-text','timer','start-finish','pause-resume','cancel-session','message','streak','completed-days','best-time','month-name','calendar','prev-month','next-month','history','history-empty','year'].forEach(id=>{el[id]=document.getElementById(id);});

function loadState(){
  try{
    const saved=JSON.parse(localStorage.getItem(STORAGE_KEY));
    if(!saved||typeof saved!=='object')return structuredClone(defaultState);
    return{
      completedDays:saved.completedDays&&typeof saved.completedDays==='object'?saved.completedDays:{},
      sessions:Array.isArray(saved.sessions)?saved.sessions:[]
    };
  }catch{return structuredClone(defaultState);}
}
function saveState(){localStorage.setItem(STORAGE_KEY,JSON.stringify(state));}
function dateKey(date=new Date()){
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
function addDays(date,amount){const copy=new Date(date);copy.setDate(copy.getDate()+amount);return copy;}
function isCompleted(key){return Boolean(state.completedDays[key]);}
function formatDuration(ms){
  const tenthsTotal=Math.floor(ms/100),tenths=tenthsTotal%10;
  const secondsTotal=Math.floor(tenthsTotal/10),seconds=secondsTotal%60,minutes=Math.floor(secondsTotal/60);
  return `${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}.${tenths}`;
}
function formatSavedDuration(ms){
  const totalSeconds=Math.round(ms/1000),minutes=Math.floor(totalSeconds/60),seconds=totalSeconds%60;
  return minutes===0?`${seconds} secondi`:`${minutes} min ${String(seconds).padStart(2,'0')} sec`;
}
function currentElapsed(){return elapsedBeforePause+(startedAt?Date.now()-startedAt:0);}
function isSessionStarted(){return startedAt!==null||elapsedBeforePause>0;}
function renderTimer(){el.timer.textContent=formatDuration(currentElapsed());}
function renderSessionControls(){
  const running=startedAt!==null,started=isSessionStarted();
  el['start-finish'].textContent=started?'FINISH':'START';
  el['start-finish'].classList.toggle('running',running);
  el['pause-resume'].hidden=!started;
  el['pause-resume'].textContent=running?'Pausa':'Riprendi';
  el['cancel-session'].hidden=!started;
  renderTimer();
}
function calculateStreak(){
  let cursor=new Date();
  if(!isCompleted(dateKey(cursor)))cursor=addDays(cursor,-1);
  let streak=0;
  while(isCompleted(dateKey(cursor))){streak++;cursor=addDays(cursor,-1);}
  return streak;
}
function renderCalendar(){
  const firstDay=new Date(viewYear,viewMonth,1);
  const daysInMonth=new Date(viewYear,viewMonth+1,0).getDate();
  const mondayOffset=(firstDay.getDay()+6)%7;
  const todayKey=dateKey();
  const today=new Date();today.setHours(0,0,0,0);
  el['month-name'].textContent=new Intl.DateTimeFormat('it-IT',{month:'long',year:'numeric'}).format(firstDay);
  el['next-month'].disabled=viewYear===today.getFullYear()&&viewMonth===today.getMonth();

  let html='';
  for(let i=0;i<mondayOffset;i++)html+='<span class="calendar-day blank" aria-hidden="true"></span>';
  for(let day=1;day<=daysInMonth;day++){
    const date=new Date(viewYear,viewMonth,day);
    const key=dateKey(date);
    const completed=isCompleted(key);
    const isToday=key===todayKey;
    const isFuture=date>today;
    const label=new Intl.DateTimeFormat('it-IT',{day:'numeric',month:'long',year:'numeric'}).format(date);
    html+=`<button type="button" class="calendar-day ${completed?'completed':''} ${isToday?'today':''}" data-day="${key}" ${isFuture?'disabled':''} aria-pressed="${completed}" aria-label="${label}: ${completed?'flessioni fatte':'flessioni non segnate'}">${day}</button>`;
  }
  el.calendar.innerHTML=html;
}
function renderHistory(){
  const sessions=[...state.sessions].sort((a,b)=>b.endedAt.localeCompare(a.endedAt)).slice(0,20);
  el['history-empty'].hidden=sessions.length>0;
  el.history.innerHTML=sessions.map(session=>{
    const when=new Intl.DateTimeFormat('it-IT',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}).format(new Date(session.endedAt));
    return `<li><div><strong>${REPS_PER_DAY} flessioni in ${formatSavedDuration(session.durationMs)}</strong><span>${when}</span></div><button type="button" class="delete-button" data-delete="${session.id}" aria-label="Elimina questa sessione">Elimina</button></li>`;
  }).join('');
}
function render(){
  const doneToday=isCompleted(dateKey());
  el['today-date'].textContent=new Intl.DateTimeFormat('it-IT',{weekday:'long',day:'numeric',month:'long'}).format(new Date());
  el['today-pill'].textContent=doneToday?'Fatto ✓':'Da fare';
  el['today-pill'].classList.toggle('done',doneToday);
  el['today-text'].textContent=doneToday
    ?'Promessa mantenuta per oggi. Ci vediamo domani.'
    :'Premi Start, fai le tue 20 flessioni, poi premi Finish.';
  el.streak.textContent=calculateStreak();
  el['completed-days'].textContent=Object.values(state.completedDays).filter(Boolean).length;
  el['best-time'].textContent=state.sessions.length
    ?formatDuration(Math.min(...state.sessions.map(s=>s.durationMs))).replace(/\.\d$/,'')
    :'—';
  el.year.textContent=new Date().getFullYear();
  renderCalendar();renderHistory();renderSessionControls();
}
function startTimer(){
  if(startedAt!==null)return;
  startedAt=Date.now();
  timerId=window.setInterval(renderTimer,100);
  el.message.textContent='Via! Fai le tue 20 flessioni: ci rivediamo a Finish.';
  renderSessionControls();
}
function pauseTimer(){
  if(startedAt===null)return;
  elapsedBeforePause=currentElapsed();startedAt=null;
  window.clearInterval(timerId);timerId=null;
  renderSessionControls();
}
function resetSession(){pauseTimer();elapsedBeforePause=0;renderSessionControls();}
function finishSession(){
  const durationMs=currentElapsed();
  const endedAt=new Date();
  const alreadyDone=isCompleted(dateKey(endedAt));
  state.sessions.push({
    id:`${endedAt.getTime()}-${Math.random().toString(16).slice(2)}`,
    dateKey:dateKey(endedAt),
    endedAt:endedAt.toISOString(),
    durationMs
  });
  state.completedDays[dateKey(endedAt)]=true;
  saveState();resetSession();render();
  el.message.textContent=alreadyDone
    ?`Finish! Altra sessione salvata in ${formatSavedDuration(durationMs)}.`
    :`Finish! 20 flessioni fatte in ${formatSavedDuration(durationMs)}. Oggi è segnato sul calendario ⚡`;
}
el['start-finish'].addEventListener('click',()=>{
  if(isSessionStarted())finishSession();else startTimer();
});
el['pause-resume'].addEventListener('click',()=>{
  if(startedAt!==null){pauseTimer();el.message.textContent='Timer in pausa. Premi Riprendi quando riparti, oppure Finish se hai finito.';}
  else startTimer();
});
el['cancel-session'].addEventListener('click',()=>{
  if(!window.confirm('Annullare questa sessione senza segnarla come fatta?'))return;
  resetSession();el.message.textContent='Sessione annullata: oggi non è stato segnato.';
});
function toggleDay(key){
  if(state.completedDays[key])delete state.completedDays[key];
  else state.completedDays[key]=true;
  saveState();render();
}
el.calendar.addEventListener('click',event=>{
  const button=event.target.closest('[data-day]');
  if(!button||button.disabled)return;
  toggleDay(button.dataset.day);
});
el['prev-month'].addEventListener('click',()=>{
  viewMonth--;if(viewMonth<0){viewMonth=11;viewYear--;}
  renderCalendar();
});
el['next-month'].addEventListener('click',()=>{
  const today=new Date();
  if(viewYear===today.getFullYear()&&viewMonth===today.getMonth())return;
  viewMonth++;if(viewMonth>11){viewMonth=0;viewYear++;}
  renderCalendar();
});
el.history.addEventListener('click',event=>{
  const button=event.target.closest('[data-delete]');
  if(!button||!window.confirm('Eliminare questa sessione dal registro timer? Il giorno resterà segnato sul calendario.'))return;
  state.sessions=state.sessions.filter(s=>s.id!==button.dataset.delete);
  saveState();render();
});

function showView(name){
  document.querySelectorAll('.view').forEach(view=>{
    const active=view.id===`view-${name}`;
    view.hidden=!active;
    view.classList.toggle('active',active);
  });
  document.querySelectorAll('.toolbar-button').forEach(button=>{
    const active=button.dataset.view===name;
    button.classList.toggle('active',active);
    button.setAttribute('aria-selected',active);
  });
  window.scrollTo({top:0,behavior:'smooth'});
}
document.querySelectorAll('.toolbar-button').forEach(button=>{
  button.addEventListener('click',()=>showView(button.dataset.view));
});
render();
