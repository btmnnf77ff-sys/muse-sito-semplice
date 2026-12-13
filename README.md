# 20 flessioni al giorno

App web semplice e personale per mantenere la promessa di fare 20 flessioni al giorno.

## Come funziona

1. Premi **Start** per avviare il timer.
2. Fai le tue 20 flessioni, senza dover toccare il telefono.
3. Premi **Finish**: il timer si ferma, la sessione viene salvata con la sua durata e il giorno viene segnato come fatto nel calendario.

Non c'è un contatore delle ripetizioni: l'obiettivo è già noto, 20 flessioni. Il pulsante principale è azzurro lucido con la scritta START bianca ben visibile e diventa FINISH rosso durante la sessione. La pagina è compatta e organizzata con una toolbar in basso: Timer, Calendario e Registro. Non c’è un pulsante per segnare manualmente oggi: premendo Finish il giorno viene registrato automaticamente come fatto. Dal calendario puoi correggere un giorno passato, per esempio se avevi fatto le flessioni prima di usare l’app.

L'app mostra inoltre giorni consecutivi, totale dei giorni completati, miglior tempo e storico delle sessioni con timer.

## File

- `index.html` — struttura e testi dell'app
- `style.css` — stile glossy dashboard in blu notte, azzurro e ciano, layout per telefono e computer, modalità chiara e scura
- `script.js` — timer, calendario, statistiche e salvataggio
- `background.jpg` — foto dell'angolo palestra generata dall'utente con lo script di Muse (sacco rosso, neon “20”, finestra, panca, manubri, kettlebell), con lento zoom e polvere animata sopra

## Dati

Calendario e sessioni sono salvati nel `localStorage` del browser usato. Restano quindi sul dispositivo e non vengono inviati a GitHub: usando un altro browser o telefono, il registro partirà vuoto.

## Pubblicazione

Il repository è pensato per restare privato finché il proprietario non decide diversamente. Per usare l'app da un indirizzo web si può valutare GitHub Pages o un altro servizio di hosting statico.
