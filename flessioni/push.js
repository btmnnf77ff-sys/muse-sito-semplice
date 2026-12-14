// Promemoria: le chiavi nascono sul telefono; il codice copiato va solo nel segreto PUSH_FLESSIONI di GitHub
(() => {
  const STORE = 'flessioni-push';
  const msg = document.getElementById('push-msg'), on = document.getElementById('push-on'), copy = document.getElementById('push-copy');
  const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const say = t => { msg.textContent = t; };
  const ready = code => {
    say('Notifiche attive su questo telefono. Se non l’hai ancora fatto, copia il codice e incollalo su GitHub.');
    on.hidden = true; copy.hidden = false;
    copy.onclick = async () => {
      try { await navigator.clipboard.writeText(code); say('Codice copiato. Non mandarlo a nessuno: va solo nel segreto PUSH_FLESSIONI.'); }
      catch (e) { say('Non sono riuscito a copiare. Tocca di nuovo.'); }
    };
  };
  if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) {
    say('Apri l’app dall’icona sulla schermata Home per attivarle.');
    on.hidden = true;
    return;
  }
  navigator.serviceWorker.register('sw.js');
  let saved = null;
  try { saved = localStorage.getItem(STORE); } catch (e) {}
  if (saved && Notification.permission === 'granted') return ready(saved);
  say('Un avviso al giorno, verso le 18.');
  on.onclick = async () => {
    try {
      if (await Notification.requestPermission() !== 'granted') return say('Permesso negato: riattivalo in Impostazioni › Notifiche.');
      const reg = await navigator.serviceWorker.ready;
      const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
      const pub = await crypto.subtle.exportKey('raw', pair.publicKey);
      const old = await reg.pushManager.getSubscription();
      if (old) await old.unsubscribe();
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pub });
      const code = btoa(JSON.stringify({ endpoint: sub.endpoint, pub: b64(pub), key: await crypto.subtle.exportKey('jwk', pair.privateKey) }));
      localStorage.setItem(STORE, code);
      ready(code);
    } catch (e) { say('Non è andata: ' + e.message); }
  };
})();
