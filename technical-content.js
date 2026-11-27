(function(root){"use strict";const content={
  "phenomena": [
    [
      "Sfasamento e potenza reattiva",
      "Motori e trasformatori possono richiedere corrente reattiva: a parità di potenza attiva, un cosphi basso aumenta la corrente e le perdite resistive nei conduttori. Il rifasamento riduce la componente reattiva richiesta a monte; il beneficio in kWh dipende dalle perdite effettive dell’impianto."
    ],
    [
      "Armoniche e distorsione (THD)",
      "Inverter, azionamenti e alimentatori elettronici possono assorbire correnti non sinusoidali. Le armoniche sono componenti a frequenze multiple dei 50 Hz; possono aumentare correnti efficaci, riscaldamento e sollecitazioni. THDi e THDv descrivono la distorsione di corrente e tensione. In loro presenza FP e cosphi possono differire."
    ],
    [
      "Variazioni della tensione",
      "Sovratensioni e sottotensioni prolungate modificano le condizioni di lavoro dei carichi. La regolazione della tensione mira a mantenerla nell’intervallo previsto per le utenze; l’effetto sui consumi dipende dal tipo di carico. Buchi e rialzi brevi sono eventi distinti, da caratterizzare per ampiezza e durata."
    ],
    [
      "Sovratensioni impulsive e disturbi elettromagnetici",
      "Fulmini e manovre possono produrre impulsi molto rapidi; le commutazioni possono introdurre disturbi ad alta frequenza. Scaricatori coordinati e filtri adeguati limitano le sollecitazioni sulle apparecchiature. La protezione richiede un corretto impianto di terra e un dimensionamento appropriato."
    ],
    [
      "Microinterruzioni e continuità di esercizio",
      "Una breve perdita di alimentazione può causare arresti o riavvii. La possibilità di attraversare un evento dipende dalla sua durata e dal carico. La continuità durante un’assenza di rete richiede energia disponibile: autonomia e prestazioni devono essere documentate per il sistema scelto."
    ],
    [
      "Monitoraggio e diagnosi",
      "Misure di tensioni, correnti, potenze e consumi aiutano a riconoscere anomalie, individuare sprechi e confrontare periodi equivalenti. Il monitoraggio rende verificabili gli interventi; la certificazione MID riguarda le funzioni metrologiche del misuratore, mentre la diagnosi dei disturbi richiede parametri e strumenti adeguati."
    ]
  ],
  "source": "Dotazioni e prestazioni vanno confermate per linea, taglio e revisione.",
  "interventions": [
    "ANT agisce sul fattore di potenza per ridurre la componente reattiva richiesta a monte. La linea PRO dispone di rifasamento multistadio automatico e dinamico (4–8 stadi), che adegua la compensazione al carico. Il risparmio in kWh dipende dalle perdite effettive nei tratti interessati.",
    "ANT integra il trattamento dei disturbi mediante filtraggio; PRO aggiunge un reattore trifase dedicato alle armoniche. L’attenuazione ottenibile dipende dallo spettro dei carichi e dalla configurazione: va verificata con misure di THDi e THDv prima e dopo l’intervento.",
    "ANT monitora e gestisce la tensione di alimentazione; PRO prevede una gestione migliorata. L’intervento va valutato rispetto all’intervallo di regolazione del modello e alla sensibilità dei carichi. Per buchi e rialzi brevi occorre verificare anche la durata dell’evento e i tempi di risposta.",
    "ANT integra filtri MLC per il trattamento dei disturbi e protezioni dalle sovratensioni, da coordinare con le protezioni dell’impianto e la messa a terra. Dotazioni e livello di protezione vanno confermati per la configurazione offerta.",
    "ANT prevede la gestione delle microinterruzioni, migliorata nella linea PRO. Durata degli eventi gestibili e condizioni del carico devono essere confermate dal tecnico. Soft Start e Soft Bypass accompagnano l’inserimento e il disinserimento del dispositivo; l’autonomia in assenza di rete richiede una verifica specifica.",
    "ANT monitora i carichi e i parametri elettrici, con dati consultabili per l’analisi dei consumi e delle anomalie. Il misuratore MID è incluso in PRO e disponibile come accessorio nei tagli compatibili delle altre linee. Il confronto prima/dopo va normalizzato per produzione e condizioni d’uso."
  ],
  "definition": [
    "Cos’è ANT",
    "ANT è un sistema di controllo power quality all in one integrato e installato al punto di prelievo, con monitoraggio dei carichi, gestione della tensione e filtraggio dei disturbi. Integra filtri MLC e protezioni dalle sovratensioni, oltre a Soft Start e Soft Bypass per inserimento e disinserimento graduali."
  ],
  "definitionDetails": [
    [
      "Cosa aggiunge la linea PRO",
      "La linea PRO prevede un rifasamento multistadio automatico e dinamico (4–8 stadi), un reattore trifase dedicato al trattamento delle armoniche, una gestione migliorata di tensione e microinterruzioni e il misuratore MID incluso."
    ],
    [
      "Dal principio al risultato misurabile",
      "ANT mira a ridurre le componenti di corrente e i disturbi, migliorando le condizioni di alimentazione."
    ]
  ]
};if(typeof module!=="undefined"&&module.exports)module.exports=content;else root.ANTTechnicalContent=content;})(typeof globalThis!=="undefined"?globalThis:this);
