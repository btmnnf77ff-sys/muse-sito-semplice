// Manda la notifica (senza contenuto: il testo è in flessioni/sw.js). Non stampare mai il segreto: i log sono pubblici.
const crypto = require('crypto');

async function main() {
  const raw = (process.env.PUSH_FLESSIONI || '').replace(/\s/g, '');
  if (!raw) return console.log('Segreto PUSH_FLESSIONI non impostato: non mando niente.');
  let c;
  try { c = JSON.parse(Buffer.from(raw, 'base64').toString()); } catch (e) { throw new Error('PUSH_FLESSIONI non è un codice valido'); }
  const enc = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const data = enc({ typ: 'JWT', alg: 'ES256' }) + '.' + enc({
    aud: new URL(c.endpoint).origin,
    exp: Math.floor(Date.now() / 1000) + 3600,
    sub: 'https://github.com/btmnnf77ff-sys/muse-sito-semplice'
  });
  const sig = crypto.sign('sha256', Buffer.from(data), { key: crypto.createPrivateKey({ key: c.key, format: 'jwk' }), dsaEncoding: 'ieee-p1363' });
  const res = await fetch(c.endpoint, {
    method: 'POST',
    headers: { Authorization: `vapid t=${data}.${sig.toString('base64url')}, k=${c.pub}`, TTL: '14400', Urgency: 'high' }
  });
  console.log('Risposta del servizio di notifiche:', res.status);
  if (!res.ok) process.exit(1);
}

main().catch(e => { console.log('Errore:', e.message.startsWith('PUSH_') ? e.message : 'invio non riuscito'); process.exit(1); });
