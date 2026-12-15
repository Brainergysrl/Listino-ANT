/* Presentazione PDF: stesso motore e stessi flussi mostrati nella webapp. */
(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const math = isNode ? require('./business-math.js') : root.ANTBusinessMath;
  const content = isNode ? require('./technical-content.js') : root.ANTTechnicalContent;
  const sheets = isNode ? require('./datasheets.js') : root.ANTDatasheets;
  const branding = isNode ? require('./pdf-branding.js') : root.ANTPDFBranding;
  const photos = isNode ? require('./product-photos.js') : root.ANTProductPhotos;
  const layout = isNode ? require('./pdf-layout.js') : root.ANTPDFLayout;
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
    const C = layout.palette(rgb);
    const W = 595.28, H = 841.89, L = 40, R = W - 40, CW = R - L;
    const r = data.report, main = data.model, reference = data.reference, tax = Boolean(main.tax), flowKey = tax ? 'withTax' : 'base';
    const datasheet = r.includeTechnical ? await sheets.load(r.line, r.power) : null;
    const a = math.profitability(main, tax), b = math.profitability(reference, tax);
    let page;
    function text(value, x, top, size=10, options={}) {
      const font = options.bold ? bold : regular;
      const str = clean(value); const width = font.widthOfTextAtSize(str, size);
      page.drawText(str, { x: options.right ? x-width : options.center ? x-width/2 : x, y: H-top-size, size, font, color: options.color || C.ink });
    }
    function lines(value, x, top, width, size=9, options={}) {
      return layout.paragraph(page,clean(value),{x,top,width,size,font:options.bold?bold:regular,color:options.color||C.ink,height:H,justify:options.justify??!options.bold});
    }
    function line(x1,top1,x2,top2,color=C.line,thickness=.7,dashArray) {page.drawLine({start:{x:x1,y:H-top1},end:{x:x2,y:H-top2},color,thickness,...(dashArray?{dashArray}: {})});}
    function box(x,top,width,height,color=C.paper) {page.drawRectangle({x,y:H-top-height,width,height,color});}
    function imageFit(img,x,top,w,h) {const scale=Math.min(w/img.width,h/img.height);page.drawImage(img,{x,y:H-top-img.height*scale,width:img.width*scale,height:img.height*scale});}
    function newPage(section) {
      page=pdf.addPage([W,H]); branding.header(page,{regular,ant,brain});line(L,96,R,96);
      text(section.toUpperCase(),L,109,9,{bold:true,color:C.blue});
    }
    function table(top, headers, rows, widths, opts={}) {
      const rowH = opts.rowH || 27, headerH = opts.headerH || 32;
      const primary = opts.primaryColumns || [1];
      let x = L;
      headers.forEach((heading, i) => {
        const highlight = primary.includes(i);
        const width = widths[i], color = highlight ? C.blue : C.ink;
        box(x, top, width, headerH, highlight ? C.pale : C.paper);
        const size = Math.min(9, (width - 14) / bold.widthOfTextAtSize(clean(heading), 1));
        text(heading, opts.centerHeaders ? x + width / 2 : x + 7, top + (headerH - size) / 2 - 1,
          size, {bold:true, color, center:opts.centerHeaders});
        x += width;
      });
      line(L,top+headerH,R,top+headerH,C.line,1);
      let y = top + headerH;
      rows.forEach((row, rowIndex) => {
        x = L;
        row.forEach((value, i) => {
          const highlight = primary.includes(i), width = widths[i];
          if (highlight || rowIndex % 2 === 0) box(x, y, width, rowH, highlight ? C.pale : C.paper);
          const font = highlight ? bold : regular;
          const size = Math.min(opts.size || 9.5, (width - 14) / font.widthOfTextAtSize(clean(value), 1));
          const numeric = opts.numeric && i > 0;
          const center = opts.numeric && i === 0;
          text(value, numeric ? x + width - 7 : center ? x + width / 2 : x + 7,
            y + (rowH - size) / 2 - 1, size, {right:numeric, center, bold:highlight, color:highlight ? C.blue : C.ink});
          x += width;
        });
        y += rowH;
        line(L,y,R,y);
      });
      return y;
    }
    // 1. Proposta e confronto economico.
    newPage('Business plan / efficienza energetica');
    const clientSize=Math.min(25,Math.max(12,CW*1.5/regular.widthOfTextAtSize(clean(r.client),1)));
    const clientBottom=lines(r.client,L,136,CW,clientSize,{bold:true});
    text(`ANT ${r.line} ${num(r.power)} kVA  /  ${r.horizon} anni`,L,clientBottom+6,13,{color:C.muted});
    const heroTop=clientBottom+40;
    layout.panel(page,{x:L,top:heroTop,width:CW,height:106,color:C.pale,border:C.line,accent:C.blue});text('STIMA PRINCIPALE DA FP / COSPHI',L+18,heroTop+14,9,{bold:true,color:C.blue});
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
      ['VAN / investimento iniziale (%)',percent(layout.npvRatio(a.npv,r.investment)),percent(layout.npvRatio(b.npv,r.investment))],
      [`Saldo cumulato a ${r.horizon} anni`,money(main.rows[r.horizon][flowKey]),money(reference.rows[r.horizon][flowKey])]
    ];
    const bottom=table(top,['Indicatore','Stima da FP / principale',`Media ${num(data.referencePercent)}% / confronto`],rows,[205,155,CW-360]);
    let y=bottom+18;text(a.title,L,y,13,{bold:true,color:a.code==='favourable'?C.green:C.ink});
    y=lines(`TIR ${percent(a.irr)} rispetto al tasso ${num(r.discountRate)}%. VAN ${money(a.npv)}, pari al ${percent(layout.npvRatio(a.npv,r.investment))} dell’investimento iniziale. ${tax?'Flussi comprensivi del beneficio fiscale ipotetico.':'Flussi dei soli risparmi energetici, senza agevolazione.'}`,L,y+23,CW,9,{color:C.muted});
    lines('Proiezione basata su ipotesi dichiarate. Installazione e manutenzione escluse dal perimetro; risultati da verificare con monitoraggio.',L,Math.max(y+13,736),CW,8,{color:C.muted});
    // 2. Configurazione, costo e grafico vettoriale.
    newPage('Riepilogo della configurazione');
    const summaryClientSize=Math.min(17,Math.max(10,CW/bold.widthOfTextAtSize(clean(r.client),1)));
    const summaryClientBottom=lines(r.client,L,135,CW,summaryClientSize,{bold:true,justify:false});
    const productPhoto=await pdf.embedPng(photos.forLine(r.line));
    imageFit(productPhoto,R-104,summaryClientBottom+6,104,155);
    text('Foto indicativa di linea',R-104,summaryClientBottom+164,6,{color:C.muted});
    text(`ANT ${r.line} - ${num(r.power)} kVA`,L,summaryClientBottom+6,19,{bold:true});
    const summaryShift=summaryClientBottom-130;
    const dims=r.dimensions?`${r.dimensions.join(' x ')} cm`:'Non disponibili';
    const specs=[['Cabinet / ambiente',`${r.cabinet}${r.sizing?.environmentLabel?' · '+r.sizing.environmentLabel:''}`],['Cloud acquistato',`${r.cloudYears} ${r.cloudYears===1?'anno':'anni'} / primo gratuito`],['Dimensioni',dims],['Peso',r.weight?`${num(r.weight)} kg`:'Non disponibile'],['Prelievo / FP',`${num(r.consumption)} kWh / ${num(data.factor)}`],['Prezzo iniziale',`${num(r.price)} €/kWh`]];
    let sy=175+summaryShift;for(let i=0;i<specs.length;i++){const col=i%2;const yy=sy+Math.floor(i/2)*35;text(specs[i][0],L+col*205,yy,8,{color:C.muted});text(specs[i][1],L+col*205,yy+12,10,{bold:true});}
    const costRows=r.rows.map(row=>[row.label,row.note&&row.euros===0?row.note:money(row.euros)]);
    costRows.push(['Totale investimento / IVA esclusa',money(r.investment)]);
    let costTop=Math.max(293+summaryShift,summaryClientBottom+180);
    if(r.sizing){
      const z=r.sizing,supply={BT:'Bassa tensione',MT:'Media tensione',AT:'Alta tensione'};
      const end=lines(`Fornitura: ${supply[z.supply]||z.supply}. Potenza impegnata: ${num(z.committed)} kW. Trasformatore: ${z.supply==='BT'?'non previsto (BT)':num(z.transformer)+' kVA'}. Fotovoltaico: ${z.pv?num(z.pvPower)+' kWp':'non presente'}.${z.breaker>0?` Interruttore generale: ${num(z.breaker)} A.`:''} Cosphi: ${num(z.factor)}.`,L,costTop-5,CW,8.4,{color:C.muted});costTop=end+10;
    }
    let dy=table(costTop,['Voce della configurazione','Importo'],costRows,[355,CW-355],{rowH:23,headerH:25,size:9})+22;
    text(content.definition[0],L,dy,13,{bold:true,color:C.blue});
    dy=lines(content.definition[1],L,dy+21,CW,8.5,{color:C.muted})+9;
    for(const [title,body] of content.definitionDetails){text(title,L,dy,10,{bold:true,color:C.blue});dy=lines(body,L,dy+16,CW,8.4,{color:C.muted})+9;}
    dy=lines('Caso semplice del piano: FP = cosphi. Il THD non viene considerato.',L,dy+3,CW,8.5,{bold:true});
    if(r.includeTechnical&&!datasheet)dy=lines(`Scheda tecnica ANT ${r.line} ${num(r.power)} kVA non disponibile tra i documenti forniti.`,L,dy+8,CW,8,{color:C.muted});
    if(dy>782)throw new Error('Riepilogo troppo lungo per il formato previsto');
    newPage('Business plan / grafico del rientro');
    text(`ANT ${r.line} - ${num(r.power)} kVA`,L,137,21,{bold:true});
    const gt=230, gl=L+72, gr=R-18, gb=610;
    layout.panel(page,{x:L,top:181,width:CW,height:493,color:C.paper,border:C.line});
    text('Saldo cumulato dell’investimento',L+16,195,14,{bold:true});
    const all=[...main.rows.map(z=>z[flowKey]),...reference.rows.map(z=>z[flowKey]),...(tax?main.rows.map(z=>z.base):[])];
    const min=Math.min(0,...all), max=Math.max(0,...all);
    const rawStep=(max-min || 1)/5, decade=10**Math.floor(Math.log10(rawStep));
    const step=[1,2,2.5,5,10].find(multiplier=>multiplier*decade>=rawStep)*decade;
    const low=Math.floor(min/step)*step, high=Math.ceil((max || (min===0?1:0))/step)*step;
    const gx=n=>gl+n/r.horizon*(gr-gl),gy=v=>gb-(v-low)/(high-low)*(gb-gt);
    const ticks=Math.round((high-low)/step);
    const scale=Math.abs(high)>=1000||Math.abs(low)>=1000?1000:1;
    text(scale===1000?'Migliaia di euro':'Euro',gl,gt-16,9,{color:C.muted});
    for(let i=0;i<=ticks;i++){
      const v=low+i*step, zero=Math.abs(v)<step/100;
      line(gl,gy(v),gr,gy(v),zero?C.grey:C.line,zero?1:.7);
      text(num(zero?0:v/scale),gl-8,gy(v)-5,9,{right:true,color:C.muted});
    }
    const yearStep=r.horizon===5?1:r.horizon===10?2:5;
    for(let n=0;n<=r.horizon;n+=yearStep){
      line(gx(n),gb,gx(n),gb+4,C.grey);
      text(num(n),gx(n),gb+9,9,{center:true,color:C.muted});
    }
    text('Anno',(gl+gr)/2,gb+30,9,{center:true,color:C.muted});
    for(const [scenario,color,dash] of [[reference,C.grey,[4,3]],[main,C.blue,null]]){
      for(let i=1;i<scenario.rows.length;i++)line(gx(i-1),gy(scenario.rows[i-1][flowKey]),gx(i),gy(scenario.rows[i][flowKey]),color,color===C.blue?2.6:1.7,dash);
      const pb=tax?scenario.paybackTax:scenario.paybackBase;
      if(pb!==null)page.drawCircle({x:gx(pb),y:H-gy(scenario.rows[pb][flowKey]),size:3,color});
    }
    if(tax)for(let i=1;i<main.rows.length;i++)line(gx(i-1),gy(main.rows[i-1].base),gx(i),gy(main.rows[i].base),C.orange,1.7,[2,3]);
    const legendTop = 690;
    line(L,legendTop,L+18,legendTop,C.blue,2);text(`Stima FP ${num(data.savingPercent)}%${tax?' / con iperamm.':''}`,L+24,legendTop-5,9,{color:C.blue});line(L+210,legendTop,L+228,legendTop,C.grey,1.7,[5,3]);text(`Media ${num(data.referencePercent)}%${tax?' / con iperamm.':''}`,L+235,legendTop-5,9,{color:C.muted});
    if(tax){
      line(L,710,L+18,710,C.orange,1.7,[2,3]);text('Stima FP / soli risparmi, senza iperammortamento',L+24,705,9,{color:C.orange});
      text('L’apporto dell’iperammortamento',L,735,11,{bold:true,color:C.blue});
      lines(`Beneficio fiscale nel periodo: ${money(main.tax.inHorizon)} (${r.investment?num(main.tax.inHorizon/r.investment*100):'0'}% dell’investimento). Rientro dai soli risparmi: ${year(main.paybackBase)}; con iperammortamento: ${year(main.paybackTax)}. VAN senza incentivo ${money(main.npvBase)}; con incentivo ${money(main.npvTax)}.`,L,753,CW,8.4,{color:C.muted});
    }
    // 3. Prospetto annuale dei due scenari.
    newPage('Flussi annuali / confronto');
    text(`Orizzonte ${r.horizon} anni`,L,137,21,{bold:true});
    lines(`${tax?'I flussi e i saldi includono il beneficio fiscale selezionato.':'Agevolazione fiscale esclusa.'} Prezzo energia: ${r.energyGrowth===0?'costante':`variazione nominale ${num(r.energyGrowth)}% / anno`}.`,L,169,CW,9,{color:C.muted});
    const ledger=main.rows.map((row,i)=>[String(i),i===0?'-':new Intl.NumberFormat('it-IT',{maximumFractionDigits:4}).format(row.price),money(row.net+(tax?row.tax:0)),money(reference.rows[i].net+(tax?reference.rows[i].tax:0)),money(row[flowKey]),money(reference.rows[i][flowKey])]);
    table(204,['Anno','Prezzo €/kWh','Flusso di cassa','Flusso media','Saldo annuale','Saldo media'],ledger,[32,68,100,100,108,CW-408],{rowH:23,headerH:35,size:9,numeric:true,centerHeaders:true,primaryColumns:[2,4]});
    lines('Anno 0: esborso iniziale. Il flusso di cassa riguarda l’esercizio; il saldo annuale è il cumulato a fine anno. Anni successivi: energia evitata valorizzata al prezzo ipotizzato. Il rientro è rilevato alla prima fine esercizio con saldo non negativo; il grafico non attribuisce precisione mensile.',L,Math.min(204+35+ledger.length*23+20,755),CW,8,{color:C.muted});
    // 4. Ipotesi esplicite e lettura degli indicatori.
    newPage('Ipotesi / metodo / perimetro');
    text('Come leggere il piano',L,137,21,{bold:true});
    const sections=[
      ['Dati e impostazioni',`Cliente: ${r.client}. Consumo ${num(r.consumption)} kWh/anno. FP/cosphi di bolletta ${num(data.factor)}; obiettivo 0,99. Prezzo iniziale ${num(r.price)} €/kWh; variazione nominale ${num(r.energyGrowth)}% annuo; tasso nominale di attualizzazione ${num(r.discountRate)}%. Orizzonte ${r.horizon} anni. Importi IVA esclusa, con IVA ipotizzata recuperabile.${r.sizing?` Predimensionamento: fornitura ${r.sizing.supply}, ${num(r.sizing.committed)} kW impegnati, FTV ${num(r.sizing.pv?r.sizing.pvPower:0)} kWp${r.sizing.supply!=='BT'?`, trasformatore ${num(r.sizing.transformer)} kVA`:''}${r.sizing.breaker>0?`, generale ${num(r.sizing.breaker)} A`:''}. Proposta iniziale ANT ${r.sizing.proposedLine} ${num(r.sizing.proposedPower)} kVA; il piano usa la configurazione finale.`:''}`],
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
