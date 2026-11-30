/* Presentazione PDF: stesso motore e stessi flussi mostrati nella webapp. */
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const math = isNode ? require('./business-math.js') : root.ANTBusinessMath;
  const content = isNode ? require('./technical-content.js') : root.ANTTechnicalContent;
  const sheets = isNode ? require('./datasheets.js') : root.ANTDatasheets;
  const branding = isNode ? require('./pdf-branding.js') : root.ANTPDFBranding;
  const lib = isNode ? require('./vendor/pdf-lib.min.js') : root.PDFLib;
  const num = v => new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2, useGrouping: true }).format(v);
  const money = v => `${num(v)} €`;
  const percent = v => v === null ? 'Non definibile' : `${num(v * 100)}%`;
  const year = v => v === null ? 'Oltre l’orizzonte' : `Anno ${v}`;
  const clean = value => String(value ?? '').replace(/→/g, ' -> ').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/−/g, '-').replace(/φ/g, 'phi').replace(/\u202f|\u00a0/g, ' ');
  async function create(data, assets) {
    assets = assets || (isNode ? require('./report-assets.js') : root.ANT_REPORT_ASSETS);
    if (!data?.report?.client || !data.model || !data.reference) throw new Error('Piano e cliente richiesti');
    const { PDFDocument, StandardFonts, rgb } = lib;
    const pdf = await PDFDocument.create();
    pdf.setTitle(`Business plan ANT - ${data.report.client}`); pdf.setAuthor('Brainergy'); pdf.setSubject('Confronto di scenari economici di efficientamento energetico'); pdf.setCreator('Configuratore ANT / Brainergy');
    const regular = await pdf.embedFont(StandardFonts.Helvetica), bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const ant = await pdf.embedPng(assets.ant), brain = await pdf.embedPng(assets.brainergy);
    const C = { ink: rgb(.09,.14,.18), muted: rgb(.39,.44,.48), blue: rgb(0,.38,.65), pale: rgb(.92,.96,.99), line: rgb(.85,.89,.91), grey: rgb(.55,.59,.62), orange: rgb(.85,.42,.07), green: rgb(.04,.43,.32), paper: rgb(.96,.97,.98) };
    const W = 595.28, H = 841.89, L = 40, R = W - 40, CW = R - L;
    const r = data.report, main = data.model, reference = data.reference, tax = Boolean(main.tax), flowKey = tax ? 'withTax' : 'base';
    const datasheet = r.includeTechnical ? await sheets.load(r.line, r.power) : null;
    const a = math.profitability(main, tax), b = math.profitability(reference, tax);
    let page;
    function text(value, x, top, size=10, options={}) {
      const font = options.bold ? bold : regular;
      const str = clean(value); const width = font.widthOfTextAtSize(str, size);
      page.drawText(str, { x: options.right ? x-width : x, y: H-top-size, size, font, color: options.color || C.ink });
    }
    function lines(value, x, top, width, size=9, options={}) {
      const font = options.bold ? bold : regular;
      let y=top;
      for (const para of clean(value).split('\n')) {
        let line='';
        for (const word of para.split(/\s+/)) {
          const next = line ? `${line} ${word}` : word;
          if (font.widthOfTextAtSize(next,size)>width && line) {text(line,x,y,size,options);y+=size*1.5;line=word;} else line=next;
        }
        if (line) {text(line,x,y,size,options);y+=size*1.5;}
      }
      return y;
    }
    function line(x1,top1,x2,top2,color=C.line,thickness=.7,dashArray) {page.drawLine({start:{x:x1,y:H-top1},end:{x:x2,y:H-top2},color,thickness,...(dashArray?{dashArray}: {})});}
    function box(x,top,width,height,color=C.paper) {page.drawRectangle({x,y:H-top-height,width,height,color});}
    function imageFit(img,x,top,w,h) {const scale=Math.min(w/img.width,h/img.height);page.drawImage(img,{x,y:H-top-img.height*scale,width:img.width*scale,height:img.height*scale});}
    function newPage(section) {
      page=pdf.addPage([W,H]); branding.header(page,{regular,ant,brain});line(L,96,R,96);
      text(section.toUpperCase(),L,109,9,{bold:true,color:C.blue});
    }
    function table(top, headers, rows, widths, opts={}) {
      const rowH=opts.rowH||27, headerH=opts.headerH||32, primary=opts.primaryColumns||[1];let x=L;
      headers.forEach((h,i)=>{box(x,top,widths[i],headerH,primary.includes(i)?C.pale:C.paper);lines(h,x+9,top+8,widths[i]-18,8,{bold:true,color:primary.includes(i)?C.blue:C.muted});x+=widths[i];});
      let y=top+headerH;
      for(const row of rows){x=L;
        row.forEach((value,i)=>{if(primary.includes(i))box(x,y,widths[i],rowH,C.pale);else if(opts.stripe&&Math.round((y-top-headerH)/rowH)%2===0)box(x,y,widths[i],rowH,C.paper);
          const fontSize=opts.size||9;const isRight=opts.numeric&&i>0;
          if(isRight) text(value,x+widths[i]-8,y+8,fontSize,{right:true,bold:primary.includes(i),color:primary.includes(i)?C.blue:C.ink});
          else lines(value,x+9,y+8,widths[i]-18,fontSize,{bold:primary.includes(i),color:primary.includes(i)?C.blue:C.ink});x+=widths[i];});
        line(L,y+rowH,R,y+rowH);y+=rowH;
      }return y;
    }
    // 1. Proposta e confronto economico.
    newPage('Business plan / efficienza energetica');
    const clientSize=Math.min(25,Math.max(12,CW*1.5/regular.widthOfTextAtSize(clean(r.client),1)));
    const clientBottom=lines(r.client,L,136,CW,clientSize,{bold:true});
    text(`ANT ${r.line} ${num(r.power)} kVA  /  ${r.horizon} anni`,L,clientBottom+6,13,{color:C.muted});
    const heroTop=clientBottom+40;
    box(L,heroTop,CW,106,C.pale);text('STIMA PRINCIPALE DA FP / COSPHI',L+18,heroTop+14,9,{bold:true,color:C.blue});
    text(`${num(data.savingPercent)}%`,L+18,heroTop+34,38,{bold:true,color:C.blue});
    text(`${num(main.energy)} kWh / anno`,L+245,heroTop+27,16,{bold:true,color:C.blue});
    text(`${money(main.gross)} / primo anno`,L+245,heroTop+53,15,{bold:true,color:C.blue});
    text(`FP ${num(data.factor)} -> ${num(data.target)} / perdite ipotizzate 20% a FP 1`,L+18,heroTop+85,8,{color:C.muted});
    const top=heroTop+128;
    const rows=[
      ['Risparmio energetico',`${num(data.savingPercent)}%`,`${num(data.referencePercent)}%`],
      ['Energia evitata / anno',`${num(main.energy)} kWh`,`${num(reference.energy)} kWh`],
      ['Valore lordo / primo anno',money(main.gross),money(reference.gross)],
      ['Investimento iniziale',money(r.investment),money(r.investment)],
      ['Rientro / soli risparmi energetici',year(main.paybackBase),year(reference.paybackBase)],
      ...(tax ? [['Rientro / con iperammortamento',year(main.paybackTax),year(reference.paybackTax)],['Beneficio fiscale nel periodo',money(main.tax.inHorizon),money(reference.tax.inHorizon)]] : []),
      ['TIR annuo',percent(a.irr),percent(b.irr)],
      [`VAN / tasso ${num(r.discountRate)}%`,money(a.npv),money(b.npv)],
      [`Saldo cumulato a ${r.horizon} anni`,money(main.rows[r.horizon][flowKey]),money(reference.rows[r.horizon][flowKey])]
    ];
    const bottom=table(top,['Indicatore','Stima da FP / principale',`Media ${num(data.referencePercent)}% / confronto`],rows,[205,155,CW-360]);
    let y=bottom+18;text(a.title,L,y,13,{bold:true,color:a.code==='favourable'?C.green:C.ink});
    y=lines(`TIR ${percent(a.irr)} rispetto al tasso ${num(r.discountRate)}%. VAN ${money(a.npv)}. ${tax?'Flussi comprensivi del beneficio fiscale ipotetico.':'Flussi dei soli risparmi energetici, senza agevolazione.'}`,L,y+23,CW,9,{color:C.muted});
    lines('Proiezione basata su ipotesi dichiarate. Installazione e manutenzione escluse dal perimetro; risultati da verificare con monitoraggio.',L,Math.max(y+13,736),CW,8,{color:C.muted});
    // 2. Configurazione, costo e grafico vettoriale.
    newPage('Riepilogo della configurazione');
    text(`ANT ${r.line} - ${num(r.power)} kVA`,L,137,21,{bold:true});
    const dims=r.dimensions?`${r.dimensions.join(' x ')} cm`:'Non disponibili';
    const specs=[['Cabinet',r.cabinet],['Cloud acquistato',`${r.cloudYears} ${r.cloudYears===1?'anno':'anni'} / primo gratuito`],['Dimensioni',dims],['Peso',r.weight?`${num(r.weight)} kg`:'Non disponibile'],['Prelievo / FP',`${num(r.consumption)} kWh / ${num(data.factor)}`],['Prezzo iniziale',`${num(r.price)} €/kWh`]];
    let sy=175;for(let i=0;i<specs.length;i++){const col=i%2;const yy=sy+Math.floor(i/2)*35;text(specs[i][0],L+col*265,yy,8,{color:C.muted});text(specs[i][1],L+col*265,yy+12,10,{bold:true});}
    const costRows=r.rows.map(row=>[row.label,row.note&&row.euros===0?row.note:money(row.euros)]);
    costRows.push(['Totale investimento / IVA esclusa',money(r.investment)]);
    table(293,['Voce della configurazione','Importo'],costRows,[355,CW-355],{rowH:23,headerH:25,size:9});
    let dy=486;
    text(content.definition[0],L,dy,13,{bold:true,color:C.blue});
    dy=lines(content.definition[1],L,dy+23,CW,9,{color:C.muted})+9;
    for(const [title,body] of content.definitionDetails){text(title,L,dy,10,{bold:true,color:C.blue});dy=lines(body,L,dy+17,CW,8.8,{color:C.muted})+9;}
    lines('Caso semplice del piano: FP = cosphi. Il THD non viene considerato.',L,dy+3,CW,9,{bold:true});
    if(r.includeTechnical&&!datasheet)lines(`Scheda tecnica ANT ${r.line} ${num(r.power)} kVA non disponibile tra i documenti forniti.`,L,754,CW,8,{color:C.muted});
    newPage('Business plan / grafico del rientro');
    text(`ANT ${r.line} - ${num(r.power)} kVA`,L,137,21,{bold:true});
    const gt=205, gl=L+53, gr=R-10, gb=650;
    text('Saldo cumulato dell’investimento',L,gt-23,14,{bold:true});
    const all=[...main.rows.map(z=>z[flowKey]),...reference.rows.map(z=>z[flowKey]),...(tax?main.rows.map(z=>z.base):[])];let low=Math.min(0,...all),high=Math.max(0,...all);if(high===low)high=low+1;const pad=(high-low)*.05;low-=pad;high+=pad;
    const gx=n=>gl+n/r.horizon*(gr-gl),gy=v=>gb-(v-low)/(high-low)*(gb-gt);
    for(let i=0;i<=4;i++){const v=low+(high-low)*i/4;line(gl,gy(v),gr,gy(v));text(`${num(v/1000)}k €`,gl-8,gy(v)-5,7,{right:true,color:C.muted});}
    line(gl,gy(0),gr,gy(0),C.grey,.8,[3,3]);
    for(const n of [0,r.horizon/4,r.horizon/2,r.horizon*3/4,r.horizon])text(num(n),gx(n)-4,gb+9,8,{color:C.muted});
    for(const [scenario,color,dash] of [[reference,C.grey,[4,3]],[main,C.blue,null]]){
      for(let i=1;i<scenario.rows.length;i++)line(gx(i-1),gy(scenario.rows[i-1][flowKey]),gx(i),gy(scenario.rows[i][flowKey]),color,color===C.blue?2.2:1.2,dash);
      const pb=tax?scenario.paybackTax:scenario.paybackBase;
      if(pb!==null)page.drawCircle({x:gx(pb),y:H-gy(scenario.rows[pb][flowKey]),size:3,color});
    }
    if(tax)for(let i=1;i<main.rows.length;i++)line(gx(i-1),gy(main.rows[i-1].base),gx(i),gy(main.rows[i].base),C.orange,1.4,[3,3]);
    const legendTop = 690;
    line(L,legendTop,L+18,legendTop,C.blue,2);text(`Stima FP ${num(data.savingPercent)}%${tax?' / con iperamm.':''}`,L+24,legendTop-5,8,{color:C.blue});line(L+210,legendTop,L+228,legendTop,C.grey,1.2,[4,3]);text(`Media ${num(data.referencePercent)}%${tax?' / con iperamm.':''}`,L+235,legendTop-5,8,{color:C.muted});
    if(tax){
      line(L,710,L+18,710,C.orange,1.4,[3,3]);text('Stima FP / soli risparmi, senza iperammortamento',L+24,705,8,{color:C.orange});
      text('L’apporto dell’iperammortamento',L,735,11,{bold:true,color:C.blue});
      lines(`Beneficio fiscale nel periodo: ${money(main.tax.inHorizon)} (${r.investment?num(main.tax.inHorizon/r.investment*100):'0'}% dell’investimento). Rientro dai soli risparmi: ${year(main.paybackBase)}; con iperammortamento: ${year(main.paybackTax)}. VAN senza incentivo ${money(main.npvBase)}; con incentivo ${money(main.npvTax)}.`,L,753,CW,8.4,{color:C.muted});
    }
    // 3. Prospetto annuale dei due scenari.
    newPage('Flussi annuali / confronto');
    text(`Orizzonte ${r.horizon} anni`,L,137,21,{bold:true});
    lines(`${tax?'I flussi e i saldi includono il beneficio fiscale selezionato.':'Agevolazione fiscale esclusa.'} Prezzo energia: ${r.energyGrowth===0?'costante':`variazione nominale ${num(r.energyGrowth)}% / anno`}.`,L,169,CW,9,{color:C.muted});
    const ledger=main.rows.map((row,i)=>[String(i),i===0?'-':new Intl.NumberFormat('it-IT',{maximumFractionDigits:4}).format(row.price),money(row.net+(tax?row.tax:0)),money(reference.rows[i].net+(tax?reference.rows[i].tax:0)),money(row[flowKey]),money(reference.rows[i][flowKey])]);
    table(204,['Anno','Prezzo €/kWh','Flusso FP','Flusso media','Saldo FP','Saldo media'],ledger,[32,68,100,100,108,CW-408],{rowH:23,headerH:35,size:7.8,numeric:true,stripe:true,primaryColumns:[2,4]});
    lines('Anno 0: esborso iniziale. Anni successivi: energia evitata valorizzata al prezzo ipotizzato. Il rientro è rilevato alla prima fine esercizio con saldo non negativo; il grafico non attribuisce precisione mensile.',L,Math.min(204+35+ledger.length*23+20,755),CW,8,{color:C.muted});
    // 4. Ipotesi esplicite e lettura degli indicatori.
    newPage('Ipotesi / metodo / perimetro');
    text('Come leggere il piano',L,137,21,{bold:true});
    const sections=[
      ['Dati e impostazioni',`Cliente: ${r.client}. Consumo ${num(r.consumption)} kWh/anno. FP/cosphi di bolletta ${num(data.factor)}; obiettivo 0,99. Prezzo iniziale ${num(r.price)} €/kWh; variazione nominale ${num(r.energyGrowth)}% annuo; tasso nominale di attualizzazione ${num(r.discountRate)}%. Orizzonte ${r.horizon} anni. Importi IVA esclusa, con IVA ipotizzata recuperabile.${r.sizing?` Predimensionamento: fornitura ${r.sizing.supply}, ${num(r.sizing.committed)} kW impegnati, FTV ${num(r.sizing.pv?r.sizing.pvPower:0)} kWp${r.sizing.supply!=='BT'?`, trasformatore ${num(r.sizing.transformer)} kVA`:''}, generale ${num(r.sizing.breaker)} A. Proposta iniziale ANT ${r.sizing.proposedLine} ${num(r.sizing.proposedPower)} kVA; il piano usa la configurazione finale.`:''}`],
      ['Stima da fattore di potenza', 'Si assume che a FP = 1 il prelievo ideale sia composto da 80% energia utile e 20% perdite, e che tutta questa quota vari come 1/FP². E(f) = 0,8 + 0,2/f²; risparmio = max(0, 1 - E(0,99)/E(f)). Si analizza il caso semplice FP = cosphi: il THD non viene considerato; il dato di bolletta rappresenta il FP. Il 20% è un’ipotesi tecnica comunicata dal commerciale, non una misura dell’impianto. Prestazioni, consumi propri del dispositivo e limiti reali di compensazione richiedono verifica.'],
      ['Riferimento del produttore', 'Lite/Industry 10%, PRO 14%: medie ponderate dichiarate dal produttore e comunicate dal commerciale. Campione, pesi e normalizzazione non sono verificati in questa app. Il riferimento resta separato dalla stima FP; i due piani usano gli stessi costi e criteri finanziari.'],
      ['Prezzo dell’energia e valore del denaro','Il prezzo futuro dipende da mercati, geopolitica, generazione, rete e contratto. La diffusione delle rinnovabili non garantisce una diminuzione della tariffa finale. L’inflazione e il prezzo specifico dell’energia sono fenomeni diversi. Il piano base mantiene il prezzo costante; l’eventuale variazione è una scelta di scenario, non una previsione. Si usano flussi nominali e un tasso nominale coerente, senza doppia correzione per inflazione. A 5 anni il VAN usa il tasso 0%.'],
      ['TIR, VAN e rientro','Il TIR annuo è il tasso che annulla il VAN dei flussi. Per flussi convenzionali, VAN > 0 e TIR > tasso richiesto indicano convenienza nello scenario. Un TIR non definibile è indicato esplicitamente. Il VAN misura euro di valore creato; il TIR una percentuale annua. Il confronto usa il beneficio fiscale solo se selezionato e lo distribuisce negli esercizi, senza sottrarlo al costo iniziale.'],
      ['Perimetro e fiscalità',`Il costo comprende macchina, accessori, trasporto e cloud acquistato; primo anno gratuito, nessun rinnovo ipotizzato. Installazione, manutenzione, sostituzioni, finanziamenti, imposte sui risparmi e ammortamento ordinario sono esclusi. L’orizzonte è una simulazione. ${tax?`Iperammortamento 5.0: maggiorazione del costo deducibile ai fini delle imposte sui redditi, ripartita negli esercizi. Scaglioni: 180% fino a 2,5 milioni, 100% oltre 2,5 e fino a 10 milioni, 50% oltre 10 e fino a 20 milioni. Sulla base ammissibile di ${money(r.tax.eligible)}, con gli altri investimenti dichiarati, la deduzione aggiuntiva è ${money(main.tax.deduction)}. Aliquota fiscale ${num(r.tax.taxRate)}%: beneficio teorico ${money(main.tax.benefit)}, di cui ${money(main.tax.inHorizon)} nei ${r.horizon} anni e ${money(main.tax.remaining)} successivamente. Coefficiente ${num(r.tax.coefficient)}%, prima quota dimezzata; decorrenza anno ${r.tax.startYear}. Il recupero avviene tramite minori imposte negli anni indicati. Il piano confronta il rientro con i soli risparmi e con il beneficio aggiuntivo, lasciando invariato l’esborso iniziale. Ammissibilità di ANT, trasporto e cloud, interconnessione, capienza e procedura GSE richiedono conferma del consulente.`:'Iperammortamento non selezionato: nessun beneficio fiscale incluso nei flussi.'}`]

    ];
    let yy=181;for(const [title,body] of sections){text(title,L,yy,10,{bold:true,color:C.blue});yy=lines(body,L,yy+17,CW,8.4,{color:C.muted})+15;}
    yy=lines('Riferimenti metodologici: Reserve Bank of Australia, Firms’ Investment Decisions and Interest Rates; NIST Handbook 135, Life-Cycle Costing Manual. Fiscalità: MIMIT, Nuovo Piano Transizione 5.0 - Iperammortamento 2026.',L,yy,CW,7.4,{color:C.muted});
    if(yy>770)throw new Error('Contenuto del report troppo lungo per il formato previsto');
    // Documento completo: riepilogo, scheda originale del modello, piano, riferimenti.
    const originalSheets = new Set();
    const summary=pdf.getPages()[1]; pdf.removePage(1); pdf.insertPage(0,summary);
    if (r.includeTechnical) {
      if (datasheet) {
        const source=await PDFDocument.load(await branding.datasheet(datasheet));
        if(source.getPageCount()!==datasheet.entry.pages)throw new Error('Scheda tecnica non coerente con il catalogo documenti');
        const embedded=await pdf.embedPages(source.getPages());
        embedded.forEach((sheet,i)=>{
          const target=pdf.insertPage(1+i,[W,H]);
          const scale=Math.min(W/sheet.width,(H-34)/sheet.height);
          target.drawPage(sheet,{x:(W-sheet.width*scale)/2,y:34,width:sheet.width*scale,height:sheet.height*scale});
          originalSheets.add(target);
        });
      }
    }
    const pages=pdf.getPages();
    if (r.includeTechnical) {
      const technical = isNode ? require('./technical-report.js') : root.ANTTechnicalReport;
      const appendix = await PDFDocument.load(await technical.create({client:r.client, factor:data.factor, date:r.date, pageOffset:pages.length}, assets));
      const copied = await pdf.copyPages(appendix, appendix.getPageIndices());
      copied.forEach(p => pdf.addPage(p));
    }
    const totalPages=pdf.getPageCount();for(let i=0;i<pages.length;i++){
      page=pages[i]; const footerTop=originalSheets.has(page)?H-23:793;
      line(L,footerTop,R,footerTop);text(`Brainergy / ANT - ${r.client.length>65?r.client.slice(0,62)+'...':r.client}`,L,footerTop+10,7,{color:C.muted});text(`${r.date}  |  ${i+1} / ${totalPages}`,R,footerTop+10,7,{right:true,color:C.muted});
    }
    return pdf.save();
  }
  const api={create};if(isNode)module.exports=api;else root.ANTBusinessReport=api;
})(typeof globalThis!=='undefined'?globalThis:this);
