# Configuratore ANT 2026

Webapp statica responsive, senza persistenza, compilazione o dipendenze da installare. La libreria PDF è inclusa nel pacchetto. Aprire `index.html` in un browser moderno oppure caricare HTML, CSS, JavaScript e `assets/` nella stessa cartella su un hosting statico.

## Potenze e dati

Il menu propone esclusivamente i 25 tagli dei PDF, ordinati e raggruppati per linea:

- Lite: 15, 22, 30, 45, 60, 75, 100, 120 kVA.
- Industry e PRO: 150, 200, 300, 400, 500, 600, 700, 800, 1.000, 1.200, 1.500, 1.700, 2.000, 2.500, 3.000, 3.500, 4.000 kVA.

Selezione iniziale e ripristino: 400 kVA, PRO attivo (caso cliente richiesto), meter spento, IP21, un anno cloud.

`catalogue.js` contiene 42 righe prodotto (8 Lite, 17 Industry, 17 PRO) e 17 tariffe di trasporto. Prezzi espressi in centesimi interi, IVA esclusa. Le quattro fonti sono tutte Rev. 1, pagina 1; nomi e impronte SHA-256 sono registrati in `sources`:

- Ant 2.0 Listino 2026 Lite-Rev.1.pdf
- Ant 2.0 Listino Industry 26-Rev.1.pdf
- Ant PRO Listino 2026- Rev.1.pdf
- Listino trasporti 2026-Rev.1 copia.pdf

Tutti gli importi sono stati confrontati automaticamente con il testo estratto dai PDF e le cinque pagine sono state esaminate visivamente. I PDF originali non sono inclusi nel pacchetto per il deploy.

## Regole

- PRO selezionabile soltanto da 150 kVA, per i 17 tagli presenti nel listino PRO. Il prezzo PRO sostituisce quello Industry.
- Meter MID: non disponibile per Lite 15/22/30/45; disponibile e prezzato per gli altri Lite e tutti gli Industry; compreso in PRO, con opzione aggiuntiva disabilitata e deselezionata.
- IP21 incluso per richiesta dell'utente. IP54/IP65 prezzati per singolo taglio Industry/PRO; non quotati per Lite.
- Cloud 1–5 anni: primo anno incluso e 1.500 euro per ogni anno ulteriore, secondo la regola dell'utente.
- Trasporto assicurato: tariffa del taglio fino a 1.000 kVA; oltre, da quotare. La tabella trasporti distingue Lite/Industry; per PRO viene applicata la tariffa della medesima potenza secondo l'impostazione richiesta del configuratore, senza un sovrapprezzo PRO non documentato.
- Se manca una quotazione, il risultato è esplicitamente un importo parziale, con elenco delle voci da quotare. Nessuna interpolazione e nessun prezzo mancante sostituito con zero.
- Ripristino opzioni e stampa tramite il browser. Nessun dato salvato, nessun account o servizio esterno.

## Particolarità documentali mantenute

- Nel listino trasporti la riga da 1.000 kVA riporta «kW 200»: il menu e il calcolo usano il dato kVA 1.000 e il prezzo 3.500 euro della stessa riga, senza correggere il PDF.
- Il prezzo Industry 700 kVA è 121.427 euro, trascritto esattamente.
- Il marchio nell’intestazione deriva dal logo in alto a sinistra del PDF Lite, con il suffisso «2.0» e la ® rimossi su richiesta. Le icone usano la formica originale dello stesso marchio, senza ridisegni. Il menu e la struttura grafica del prototipo sono mantenuti.

## Verifiche

Con Node.js:

```sh
node --test tests/*.test.cjs
```

25 test superati: 13 sul motore con dati sintetici isolati, 5 sul catalogo reale e 7 sul calcolo Valutazioni. Coprono tagli, vincoli PRO/meter, prezzi, cloud, costi ignoti, precisione, limiti e scala del grafico.

Confronto indipendente con i PDF: corrispondenza di tutte le 42 righe prodotto (prezzo, meter e cabinet) e di tutte le 17 tariffe trasporto.

Browser integrato: verificati menu con 25 opzioni in due gruppi, Lite 15 kVA totale 9.700 euro, PRO disabilitato sotto 150 kVA, passaggio a 150 PRO con meter disabilitato e totale 43.300 euro, trasporto da quotare a 4.000 kVA, ripristino a 150 kVA. Nessun errore applicativo in console. Verifica responsive del selettore a 390 px.

L'apertura diretta file:// è supportata dalla struttura con script classici e nessun fetch, ma il browser integrato ammette soltanto l'anteprima HTTP locale. Non sono stati verificati dispositivo fisico, stampa fisica, Safari e Firefox.

Le descrizioni generali IP seguono la [guida tecnica KEYENCE](https://www.keyence.com.sg/ss/products/measure/measurement_library/basic/protection/).

## Icone smartphone e pubblicazione

Il logo `assets/ant-logo-clean.png` deriva dal PDF Lite originale; il suffisso «2.0» e la ® sono stati rimossi con Image Gen integrato (brief: mantenere formica, scritta ant, payoff e fondo bianco; rimuovere i due elementi e lo spazio vuoto superfluo). Il logo è visualizzato più grande nell’intestazione. Le icone sono renderizzazioni del simbolo originale del PDF. L’intestazione mostra «Listino 09/2026». Favicon PNG 32 px, Apple touch icon 180 px, icone Android 192/512 px e variante maskable 512 px. Il manifest usa percorsi relativi, adatti anche al sottopercorso GitHub Pages.

Su iPhone/iPad: aprire il sito in Safari, Condividi → Aggiungi alla schermata Home. Su Android: aprire in Chrome, menu → Aggiungi a schermata Home (la dicitura può variare). Nome: ANT 2026. Le icone sono predisposte e verificate come risorse; l’aggiunta alla Home non è stata provata su un dispositivo fisico. Non è stato aggiunto un service worker: nessuna disponibilità offline garantita dopo l'installazione. Nessuna persistenza dei preventivi.

Repository: `Brainergysrl/Listino-ANT`, sito GitHub Pages `https://brainergysrl.github.io/Listino-ANT/`. Pubblicazione GitHub Pages dal ramo `main`, cartella radice, con `.nojekyll`. I PDF originali e gli ZIP locali non sono pubblicati.

## Foto nel riepilogo

`assets/ant-standard.png` e `assets/ant-pro.png` sono le immagini originali incorporate rispettivamente nei PDF Lite e PRO, estratte tramite pypdf con la trasparenza presente nei file. Le immagini Lite e Industry sono state confrontate e risultano identiche pixel per pixel. Il riepilogo aggiorna foto e testo alternativo quando cambia la linea: Lite/Industry condividono la foto standard, PRO usa quella del cabinet nero. Sono immagini indicative di linea, non fotografie specifiche di ciascun taglio di potenza.

## Valutazioni

Pagina `valutazioni.html`, raggiungibile dal pulsante Valutazioni accanto al titolo del listino, con ritorno tramite Torna al listino. Percorso semplificato: un solo campo **cosphi** 0–1, al massimo due decimali, virgola o punto; nessun selettore FP/cos φ, nessun campo THDi e una sola curva blu con pallino del valore calcolato. Nessuna persistenza.

Metodo scelto dall'utente: **aumento delle perdite resistive rispetto al riferimento a fattore unitario**. Formula derivata: `(1 / f² - 1) × 100`, a potenza attiva, tensione, resistenza e durata costanti. Esempi: 0,80 → +56,25%; 0,50 → +300%; 1 → 0%. A zero il confronto non ha un risultato finito e il punto è nascosto. Non viene considerato il THD: cosphi e FP coincidono nel modello sinusoidale adottato. Il risultato non è una percentuale dei consumi totali né un risparmio garantito con ANT; questo limite è dichiarato nel paragrafo principale.

Asse Y: cosphi da 1 in alto a 0 in basso. Asse X: inizialmente 0–100%, con espansione automatica per i risultati oltre il 100%. La spiegazione FP/cos φ è condensata in un solo paragrafo e precisa che entrambe le grandezze sono adimensionali.

Due schemi SVG originali, didattici e fissi, completano la spiegazione:

- Tensione blu e corrente arancione sfasate di circa 36,9°, con ampiezze normalizzate; esempio cosphi 0,80. Non rappresentano misure del cliente.
- Triangolo P/Q/S con 80 kW attivi, 60 kvar reattivi, 100 kVA apparenti, `cosphi = P/S` e `S² = P² + Q²`, valido nel confronto senza THD. La reattiva non viene presentata come energia interamente dissipata.

La sezione sulle unità distingue kW (potenza attiva), kVA (potenza apparente), kvar (potenza reattiva) e kWh (energia nel tempo). Esempio illustrativo coerente con i due schemi: 100 kVA a cosphi 0,80 danno 80 kW; mantenuti costanti per 5 ore corrispondono a 400 kWh.

Fonti: Schneider Electric, [perdite nei cavi proporzionali al quadrato della corrente](https://www.electrical-installation.org/enwiki/Why_improve_the_power_factor%3F), [definizione di fattore di potenza](https://www.electrical-installation.org/enwiki/Definition_of_Power_Factor) e [FP rispetto a cos φ](https://www.electrical-installation.org/enwiki/Harmonic_distortion_indicators_-_Power_factor); EIA, [potenza ed energia](https://www.eia.gov/energyexplained/electricity/measuring-electricity.php).

QA: 25 test automatici superati. Browser integrato a 1440 × 1000, 390 × 844 e 320 × 740: una sola curva, nessun selettore di grandezza, calcolo 0,80 e 0,50, gestione zero e tre decimali, disegni e tabella leggibili; nessuna eccedenza orizzontale o errore applicativo in console. Schemi fissi indipendenti dal valore inserito, sempre etichettati come esempi. Risorse CSS/JS versionate per evitare versioni miste in cache. Smartphone verificato in emulazione, non su dispositivo fisico.

Precisazione sulle unità: kVA e kW non indicano rispettivamente input e output. Nello stesso punto FP = P/S, mentre il rendimento confronta potenze attive/utile a ingresso e uscita. Per il monofase S = Veff × Ieff; p(t) = v(t) × i(t) e P è la media di p(t) su un periodo. 100 kVA e 80 kW non implicano 20 kW dissipati. Fonte tecnica aggiuntiva: [Tektronix](https://www.tek.com/en/documents/application-note/fundamentals-ac-power-measurements).

### Dimensioni e peso nel riepilogo

Le dimensioni sono trascritte dai tre PDF originali, nello stesso ordine del listino e in centimetri (L × P × H esplicitato dal PDF PRO). Sono riferite al modello base descritto nel listino; i PDF non forniscono ingombri distinti per cabinet opzionali o meter. I valori N.D. restano `null`: Industry 3.500–4.000 kVA e PRO da 500 kVA mostrano “Dimensioni non disponibili” e “Peso non disponibile”.

Il peso in kg è trascritto dalla stessa riga DIM. - PESO di ciascun PDF e compare sotto le dimensioni. I 27 pesi disponibili sono stati confrontati con le 42 righe dei tre listini; i 15 valori N.D. restano `null`.


## Business plan su richiesta e presentazione PDF

“Genera business plan” apre i campi; “Calcola business plan” elabora i risultati. Orizzonti 5/10/20 anni; nessun calcolo automatico all’apertura o durante la compilazione. Ogni modifica invalida i risultati e disabilita il PDF fino al ricalcolo. Nome cliente richiesto, mantenuto soltanto in memoria del browser. Nessuna persistenza o trasmissione a servizi esterni. Il PDF è costruito e scaricato localmente tramite `business-report.js` e `pdf-lib` 1.17.1, distribuita in `vendor/` con licenza MIT, senza CDN a runtime. Impronta della libreria: SHA256 0f9a5cad07941f0826586c94e089d89b918c46e5c17cf2d5a3c6f666e3bc694f.

### Stima FP e riferimento produttore

Caso iniziale anonimo: PRO 400 kVA, IP21, un anno cloud gratuito, 610.000 kWh/anno, FP 0,70, prezzo iniziale 0,30 €/kWh; taglio indicato dal commerciale. La stima principale assume che a FP = 1 il prelievo ideale sia 80% energia utile e 20% perdite, e che tutta questa quota vari come 1/FP², a energia utile, tensione e resistenza costanti. E(f)=0,8+0,2/f²; risparmio %=max(0,1−E(0,99)/E(f))×100. Forma numericamente stabile in `estimateSaving`; richiesto 0<FP≤1, risparmio zero per FP≥0,99. Il FP di bolletta è assunto rappresentativo, senza distinguere THD/sfasamento. Il 20% è un’ipotesi tecnica comunicata dal commerciale; nessuna verifica sperimentale di perdite, consumi propri, prestazioni o limiti della compensazione. La stima non è un risultato misurato.

Riferimenti separati e fissi: Lite/Industry 10%, PRO 14%, medie ponderate dichiarate dal produttore e comunicate dal commerciale, senza verifica indipendente del campione o della normalizzazione. `compareProjects` produce entrambi i piani sugli stessi costi, durata, andamento energia e fiscalità. I valori FP possono risultare inferiori al riferimento; nessun minimo commerciale imposto. Principale blu in evidenza, riferimento grigio tratteggiato; tabella di confronto, due prospetti annuali e sensibilità illustrativa della stima FP.

### Costi, cloud e fiscalità

Installazione e manutenzione **escluse dal perimetro**: nessun campo e nessun costo implicito, da dichiarare anche nel report. Investimento = configurazione + eventuali quotazioni inserite. Voci mancanti richiedono una quotazione esplicita prima della generazione: nessun totale definitivo con costi ignoti e nessuna sostituzione implicita con zero. Rimosso il messaggio di provvisorietà legato all’installazione; status usato soltanto per istruzioni e dati non validi.

Cloud: primo anno gratuito; anni aggiuntivi selezionati 2–5 fatturati e pagati con ANT, 1.500 €/anno oltre il primo. Il costo è incluso una sola volta nell’investimento iniziale; nessun rinnovo futuro. Trasporto fatturato come costo macchina su indicazione commerciale: incluso sia nell’investimento sia nella base fiscale proposta. Base automatica = ANT + trasporto + cloud anticipato, modificabile; accessori/consulenze esclusi dalla proposta. Se il trasporto è ignoto, viene usata la quotazione solo quando il suo importo è attribuibile senza ambiguità; altrimenti la base va inserita manualmente. La fatturazione anticipata del cloud non certifica l’ammissibilità: contratto, natura e trattamento vanno confermati dal consulente.

Iperammortamento ultima opzione, disattivata inizialmente. Se escluso, nessun beneficio è calcolato e colonne/campi fiscali sono nascosti; se selezionato, medesima ipotesi per entrambi i piani. Fonte: [MIMIT](https://www.mimit.gov.it/it/incentivi/nuovo-piano-transizione-5-0-iperammortamento), decreto 7 maggio 2026, art. 102 TUIR. Maggiorazione progressiva 180% fino a 2,5 M€, 100% tra 2,5–10 M€, 50% tra 10–20 M€; campo altri investimenti per gli scaglioni. Aliquota 24% e coefficiente 20% sono ipotesi modificabili (menu 5/10/12,5/15/20/25/30% e personalizzato). Prima quota metà, saldo finale limitato al residuo; decorrenza modificabile, piena capienza ipotizzata, residuo oltre orizzonte separato. Nessuna sottrazione dell’incentivo al tempo zero. Ammissibilità, classificazione, interconnessione, perizia e GSE da confermare. Modello per acquisto diretto, senza leasing/cumuli.

### Prezzo energia, TIR e VAN

Base: prezzo nominale costante, senza automatismi su geopolitica, rinnovabili o inflazione. Variazione annua nominale facoltativa (−50%/+50%), positiva o negativa, applicata identicamente ai due piani: prezzo anno y = prezzo iniziale × (1+g)^(y−1). Il primo anno resta invariato. Nessuna selezione delle ipotesi per rendere favorevole l’esito. Il modello non offre una previsione del mercato e non confonde inflazione generale con variazione della tariffa; flussi e tasso sono nominali, senza doppia correzione. Fonti metodologiche: [NIST Handbook 135](https://nvlpubs.nist.gov/nistpubs/hb/2025/NIST.HB.135e2025.pdf), [RBA](https://www.rba.gov.au/publications/bulletin/2015/jun/1.html).

Il campo tasso compare solo a 10/20 anni, inizialmente 0%; a 5 anni è nascosto e il VAN usa sempre 0%, anche se il campo conserva un valore di una precedente durata. TIR annuo via bisezione per flussi convenzionali (esborso iniziale negativo, flussi futuri non negativi); negativo se appropriato, null quando non definibile. Coerenza verificata con VAN=0 al TIR. Giudizio “Profittevole nello scenario” soltanto con VAN>0 e TIR>tasso; equilibrio entro centesimo di VAN; casi non definibili espliciti. Indicatori prima delle imposte sui risparmi, con incentivo aggiuntivo soltanto se selezionato; escluse deduzione ordinaria, installazione, manutenzione, finanziamento, sostituzioni e valore residuo. Non è una misura del rendimento totale effettivo d’impresa.

### PDF e fonti grafiche

Pulsante “Genera PDF del piano”: 5 pagine A4 con loghi ANT/Brainergy, cliente, configurazione e costo, confronto principale/riferimento, TIR/VAN e giudizio, grafico vettoriale del rientro, tabella annuale comune e ipotesi. Stessi dati e stesso motore della UI. `report-assets.js` incorpora i loghi originali per permettere la generazione anche senza fetch/file server: ANT già presente; Brainergy: SVG originale fornito il 28/11/2026 in `assets/brainergy-logo.svg`, usato in entrambe le testate e nella stampa semplice. Per i PDF, conversione PNG 1024 px fedele al vettoriale incorporata in `report-assets.js`. Licenza della libreria in `vendor/pdf-lib.LICENSE`. Nessun PDF cliente o nome reale pubblicato con il sito: `output/` ignorato da Git. Le esportazioni locali sono conservate solo sul dispositivo scelto dall’utente.

Verifica caso iniziale senza incentivo, 20 anni, prezzo costante: investimento 78.500 €, stima FP 16,893615% / 103.051,0538 kWh / 30.915,3161 € primo anno / TIR 39,330764% / VAN a 0% 539.806,32 €; riferimento 14% / 85.400 kWh / 25.620 € / TIR 32,519970% / VAN 433.900 €. Rientro fine anno 3 vs 4. Se agevolazione selezionata sulla base 78.500 € comprensiva di trasporto, beneficio aggiuntivo teorico 33.912 € con aliquota 24% e maggiorazione 180%, distribuito negli esercizi.

Test aggiornati: 79 complessivi, inclusa costruzione del PDF e apertura di cinque pagine dal documento prodotto, oltre a TIR/VAN, variazioni nominali positive/negative, scaglioni e trasporto, residui fiscali, null/zero, durate, FP e confronto.


### Riferimenti tecnici e allegato PDF

“Valutazioni” rinominato “Riferimenti tecnici”, mantenendo l’indirizzo `valutazioni.html`. Ordine della pagina web (nel PDF “Cos’è ANT” è anticipato nel riepilogo): sei fenomeni (sfasamento, armoniche/THD, tensione, impulsi e disturbi, microinterruzioni, monitoraggio), ciascuno seguito dal relativo intervento ANT; definizione “Cos’è ANT”; calcolo del cosphi e schemi; unità di misura; protezione IP. Fonte: brochure ESE fornita, pp. 3, 6–7, 9–10, 14–18. Le dichiarazioni commerciali sono attribuite al produttore; la brochure descrive ANT 2.0/PRO e non attesta dotazioni Lite. Non vengono estesi automaticamente limiti di regolazione, autonomia o garanzie a tutte le linee. Il reattore è definito passivo a p. 6 e attivo a p. 7: riportata solo la funzione di trattamento armonico. Non riprodotte inesattezze della brochure su dispersione delle armoniche a terra o confusione tra rifasamento e regolazione della tensione.

Nel business plan due pulsanti sovrapposti consentono di esportare lo stesso piano: “Genera PDF del piano” senza allegato e “Genera PDF completo” con riferimenti tecnici. La didascalia del secondo descrive il documento unico intestato al cliente. Entrambi richiedono un piano calcolato e valido e sono disabilitati durante la generazione; modificare i dati li disabilita fino al nuovo calcolo. Il file completo ha il suffisso `-completo`. Aprendo il piano si nascondono sia “Genera business plan” sia “PDF Riepilogo”. Il pulsante “Torna al configuratore” chiude la sezione e ripristina entrambi, conservando i dati inseriti nei campi. Il flag di inclusione è rimosso. “PDF Riepilogo” si nasconde quando viene aperto il business plan. Il PDF base ha cinque pagine; il completo con scheda disponibile ha dieci pagine, con numerazione continua 1–10 (nove se la scheda del modello non è disponibile), stessi loghi e cliente e FP del piano esportato. Il PDF completo presenta prima il riepilogo della configurazione, poi la scheda tecnica del modello selezionato con testata Brainergy, quindi business plan, grafico su pagina dedicata, prospetti e metodo. Seguono i riferimenti tecnici: primi tre fenomeni, altri tre fenomeni, “CosPhi e Fattore di potenza”, schemi/unità/IP. `business-report.js` usa `technical-report.js` e unisce le pagine nello stesso documento senza richieste esterne. Test su entrambi gli stati e verifica dei PDF scaricati dal browser.

La pagina “Riferimenti tecnici” è un vademecum per il commerciale. Nessun sottotitolo introduttivo ripetuto, campo ragione sociale o pulsante PDF separato. I testi visibili nella pagina e nell’allegato non citano la brochure. Restano i limiti di applicazione e la verifica delle dotazioni per linea, taglio e revisione. La provenienza documentale è registrata sopra per tracciabilità interna.

Il collegamento dal listino apre una nuova scheda conservando la configurazione. `technical-context.js` trasferisce solo il FP dai campi business plan mediante messaggi fra finestre con verifica di origine e finestra mittente; nessun dato in URL, localStorage, sessionStorage o cookie. Il tasto di ritorno riporta alla scheda originaria quando disponibile. Accesso diretto: cosphi 0,80 modificabile. Schede aperte manualmente con tasti modificatori e file locali possono richiedere l’inserimento manuale; il passaggio automatico è verificato via HTTP. La percentuale della curva è l’aumento relativo delle perdite resistive, distinta dal risparmio sul prelievo totale del business plan.


### Pubblicazione Cloudflare Brainergy

Repository trasferito a `Brainergysrl/Listino-ANT`, con storico conservato. GitHub Pages resta disponibile come indirizzo transitorio. Account GitHub indicato dal titolare: BrainergyPQ. Cloudflare Pages pubblicato: https://listino-ant.pages.dev/. Collegamento GitHub installato nell’organizzazione Brainergysrl con accesso al solo repository Listino-ANT. Nessun dominio personalizzato configurato.

Configurazione attiva per Pages: repository `Brainergysrl/Listino-ANT`, ramo `main`, framework nessuno, comando `node scripts/build-static.cjs`, directory di output `dist`. Nome progetto: `listino-ant`; pubblicazioni automatiche dai commit su `main`. `wrangler.toml` dichiara la stessa directory. Lo script usa solo Node integrato e copia HTML, CSS, JavaScript, manifest, assets e vendor; esclude `output/`, test, documenti, backup e file Git. Non esporta PDF cliente. Prima del deploy verificare il contenuto di `dist/`.


### Schede tecniche dei modelli

`datasheets.js` associa esattamente linea e potenza alle 29 schede 2025 fornite: 8 Lite (15–120 kVA), 17 Industry (150–4000 kVA), 4 PRO (150/200/300/400 kVA). Gli asset in `assets/datasheets/` incorporano i byte originali dei PDF, verificati per potenza dichiarata, numero di pagine e SHA-256. Sono tutti documenti di una pagina, senza annotazioni interattive o azioni di pagina. Il registro conserva il nome originale, anno, potenza, linea, hash e percorso asset.

La scheda si carica quando si richiede il download tecnico o il PDF completo e resta riutilizzabile in memoria. Il caricamento usa uno script statico locale per funzionare anche aprendo i file direttamente, senza fetch del PDF o servizi esterni. Il generatore Node usa gli stessi byte. La pagina originale è incorporata come contenuto PDF vettoriale, ridimensionata per lasciare un piè di pagina con numerazione continua. La grafica del produttore è conservata. Il riepilogo resta basato sui listini 2026: le schede 2025 non aggiornano prezzi, pesi, dimensioni, cabinet o disponibilità del configuratore.

Per PRO oltre 400 kVA la scheda non è fra i documenti forniti: disponibilità segnalata sia nella sezione di esportazione sia nel riepilogo del PDF completo. Nessuna sostituzione con Industry o altri tagli; il documento prosegue con il piano e i riferimenti. Un errore di caricamento di una scheda disponibile interrompe l’esportazione e permette di riprovare. Il PDF del solo piano resta di cinque pagine e non carica alcuna scheda.

Verifica: tutti i 29 PDF decodificati corrispondono agli hash originali e sono leggibili; quattro prove di documento completo (Lite 15, Industry 400, PRO 400 e PRO 500 senza scheda), abbinamento, ordine e numerazione verificati. Nel browser provati chiusura/riapertura con campi conservati, scomparsa/ripristino dei pulsanti, avviso di scheda mancante, download reale del completo PRO 400 e layout da 390 px.

Il pulsante «PDF Riepilogo» genera e scarica direttamente un documento di una pagina con loghi, configurazione e dettaglio IVA esclusa, con importo parziale e voci da quotare se necessario. «Scarica scheda tecnica», sotto al prezzo, scarica il PDF del modello selezionato con intestazione Brainergy; è disabilitato per le schede mancanti. La spiegazione del metodo del business plan è collocata sotto al modello nella colonna sinistra; la didascalia del PDF completo riunisce le informazioni sugli allegati.

I PDF riportano i recapiti Brainergy dell’intestazione condivisa (`pdf-branding.js`). Anche le schede tecniche scaricate e allegate includono una testata bianca nella fascia di linea; i documenti originali incorporati nel catalogo restano invariati. «Cos’è ANT» e i relativi sottoparagrafi si trovano nel riepilogo iniziale, mentre l’allegato tecnico occupa quattro pagine. Il piano semplice occupa cinque pagine; quello completo dieci con scheda o nove senza scheda. Con l’iperammortamento selezionato, tabella e grafico confrontano recupero con e senza beneficio fiscale; «Perimetro e fiscalità» spiega maggiorazione, imposte risparmiate e fruizione nel tempo. Il caso di calcolo è esplicitamente FP = cosphi, senza THD. Fonte fiscale: pagina MIMIT Nuovo Piano Transizione 5.0, consultata il 30/11/2026.


### Predimensionamento ANT

La sezione iniziale raccoglie ragione sociale, fornitura BT/MT/AT, kW impegnati, trasformatore kVA per MT/AT, impianto FTV e kWp, portata del generale in A e FP/cosphi. Il pulsante «Calcola» accanto al fattore apre attiva e reattiva annue (kWh/kvarh): il valore è attiva / hypot(attiva, reattiva), nel caso semplificato senza THD, con dati riferiti allo stesso anno/perimetro. Il FP esatto derivato è conservato in memoria e trasferito al piano. Reattiva zero è valida; attiva zero, dati mancanti o negativi non producono risultati.

«Dimensiona» si abilita con i dati validi. Criterio richiesto: (potenza impegnata kW + potenza FTV kWp, se selezionata) / 0,8, quindi primo taglio di catalogo sufficiente per eccesso. Il FP decide solo la linea: sotto 0,85 PRO, altrimenti Lite/Industry. Se occorre PRO sotto 150 kVA si propone PRO 150 con nota, rispettando l’indisponibilità PRO dei tagli Lite. Il trasformatore è un dato di confronto, non modifica il criterio; richiesta oltre trasformatore segnalata. Oltre il massimo di catalogo nessun prodotto viene applicato e la configurazione corrente resta invariata.

La portata del generale è facoltativa. Il confronto delle portate e la relativa voce nei PDF sono presenti solo se il dato è compilato. Portata ANT commerciale ipotizzata = kVA × 1,7. Se il generale è superiore, il confronto propone la taglia orientativa più vicina per difetto nella serie esplicita in `sizing-math.js`, senza superare la portata ANT. Non si usa «almeno», che descriverebbe un limite inferiore. La scelta effettiva e la taratura richiedono verifica del tecnico con carichi, cavi e protezioni (criterio di coordinamento: Schneider Electric Electrical Installation Guide, Practical values for a protective scheme). Le taglie commerciali dipendono dal dispositivo; il coefficiente 1,7 e il criterio FTV sono assunzioni commerciali fornite, non specifiche trascritte dalle schede tecniche.

Il modello viene applicato al configuratore esistente; cabinet, cloud e altre opzioni restano modificabili. Un avviso distingue le modifiche manuali dalla proposta iniziale e aggiorna il confronto delle portate sul modello attuale. Cliente e FP passano al piano; il consumo annuo passa solo se acquisito con il calcolo da energie, altrimenti viene lasciato da compilare (nessun riuso del consumo del precedente esempio). I dati iniziali di fornitura sono riportati nel metodo del PDF, distinguendo proposta e configurazione finale. Nessuna persistenza o invio dati esterno.

Verifiche: 79 test complessivi, flusso browser BT/MT, FTV condizionale, dati mancanti, cosphi da energie, PRO minimo, fuori catalogo, modifica manuale, passaggio al piano e PDF reale. Desktop 1440 px e mobile 390 px senza overflow orizzontale.


### Dati cliente e composizione PDF

«PDF Riepilogo» riporta la ragione sociale e il contesto dell’ultimo dimensionamento applicato: fornitura, potenza impegnata, trasformatore (non previsto in BT), fotovoltaico, generale e cosphi. Se non è stato eseguito un dimensionamento, i dati mancanti sono indicati come non disponibili. Il riepilogo di configurazione del piano riporta anch’esso cliente e fornitura nella prima pagina. Dati della fornitura e configurazione finale restano distinti, per conservare le modifiche manuali al modello.

La testata delle schede ha il logo bianco ingrandito e il testo centrato verticalmente nella fascia scura. I paragrafi esplicativi dei PDF sono giustificati mediante `pdf-layout.js`, lasciando allineata a sinistra l’ultima riga. Titoli, etichette e valori tabellari mantengono il proprio allineamento.

Nella tabella economica il VAN è espresso come «VAN / investimento iniziale (%)»: VAN in euro diviso investimento iniziale × 100, senza confonderlo con il TIR. Con investimento nullo il rapporto è non definibile. Il VAN monetario resta esplicitato nella lettura del risultato e nel confronto sul grafico. Le intestazioni dei flussi annuali sono centrate; «Prezzo €/kWh» resta su una riga. Le colonne principali sono «Flusso di cassa» e «Saldo annuale»: la seconda mantiene il saldo cumulato a fine esercizio, chiarito nella nota.

Ambiente del dimensionamento: Normali → IP21, Rischio incendio → IP54, Polvere e schizzi → IP65 (confermato dal titolare). Cambiando ambiente si aggiorna subito il cabinet; «Dimensiona» applica la medesima associazione. Il cabinet rimane modificabile nel configuratore. Ambiente e cabinet finale figurano nei PDF. Il grado IP non certifica da solo l’idoneità a rischio incendio; restano da verificare le condizioni dell’installazione. Per Lite i cabinet aggiuntivi conservano la dicitura «da quotare».

La prima pagina del riepilogo e del piano presenta a destra la stessa foto di linea della webapp: standard per Lite/Industry, dedicata per PRO, con didascalia «Foto indicativa di linea». `product-photos.js` incorpora i PNG esistenti per il funzionamento offline. Le intestazioni delle colonne principali dei flussi sono solo «Flusso di cassa» e «Saldo annuale» per ogni orizzonte. Download browser verificati per entrambe le foto e per il piano completo predefinito a cinque anni.

Foto dei PDF ingrandite, mantenute a destra (riquadro 104×145 pt nel riepilogo e 104×155 pt nel piano), con spazio riservato prima dei testi a tutta larghezza. Favicon e icone Home derivate dal file fornito «150 Ant 2.0 Intustry  2025.png»: originale conservato in `assets/ant-symbol-source.png`, versioni quadrate 32/180/192/512 px e maskable con margine di sicurezza. Entrambe le pagine e il manifest usano i nuovi percorsi, per distinguere le icone dalle precedenti in cache.


### Revisione interfaccia — 13 dicembre 2026

Revisione basata sulle guide `forms`, `accessibility` e `responsive-design` del plugin Modern Web Guidance. Il dimensionamento è raggruppato in cliente/fornitura, potenze/protezioni e fattore di potenza; i collegamenti iniziali permettono di raggiungere dimensionamento e configurazione. Il livello CSS `interface.css` migliora contrasto, tipografia, spaziatura, pulsanti e campi con almeno 16 px di testo e 48 px di altezza, con adattamento a colonna singola su smartphone. Riepilogo e contenuti tecnici conservano i dati e l’ordine esistenti.

L’assistenza in `interface.js` collega ai campi descrizioni ed errori, segnala gli errori all’uscita dai campi modificati e li elimina quando corretti. Un elenco passivo indica i dati mancanti. Il pulsante Dimensiona resta abilitato solo con dati validi, rispettando la richiesta commerciale già concordata. Sono presenti collegamenti per saltare la testata, indicatori del focus da tastiera, focus sul risultato del dimensionamento e annunci sintetici del prezzo; gli stati ripetuti non vengono riscritti a ogni battuta. Nessuna modifica alle formule, al catalogo, alla persistenza o alla composizione dei PDF.

Validazione: 79 test automatici superati; browser desktop 1440 px, smartphone 390 e 320 px senza overflow della pagina; tastiera, campi condizionali BT/MT e FTV, errori numerici, cosphi da energie, trasferimento al piano, chiusura del piano e download PDF provati con cliente dimostrativo. La prova responsive avviene nel browser e non sostituisce test su dispositivi fisici o una certificazione di accessibilità.
