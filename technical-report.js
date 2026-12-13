(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const branding = node ? require('./pdf-branding.js') : root.ANTPDFBranding;
  const layout = node ? require('./pdf-layout.js') : root.ANTPDFLayout;
  const lib = node ? require('./vendor/pdf-lib.min.js') : root.PDFLib;
  const content = node ? require('./technical-content.js') : root.ANTTechnicalContent;
  const clean = v => String(v ?? '').replace(/φ/g, 'phi').replace(/→/g, ' -> ').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/−/g, '-').replace(/\u202f|\u00a0/g, ' ');
  async function create(input, assets) {
    if (!Number.isFinite(input.factor) || input.factor < 0 || input.factor > 1) throw new Error('Cosphi non valido');
    assets = assets || (node ? require('./report-assets.js') : root.ANT_REPORT_ASSETS);
    const { PDFDocument, StandardFonts, rgb } = lib;
    const doc = await PDFDocument.create(); doc.setTitle('ANT - Riferimenti tecnici' + (input.client ? ' - ' + input.client : '')); doc.setAuthor('Brainergy');
    const regular = await doc.embedFont(StandardFonts.Helvetica), bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const ant = await doc.embedPng(assets.ant), brain = await doc.embedPng(assets.brainergy);
    const {blue,ink,muted:grey,orange,line:light,paper,pale} = layout.palette(rgb);
    const W=595.28,H=841.89,L=42,R=W-42; let page,y;
    function text(v,x,top,size=10,color=ink,font=regular) {page.drawText(clean(v),{x,y:H-top-size,size,color,font});}
    function line(x1,t1,x2,t2,color=light,width=.7) {page.drawLine({start:{x:x1,y:H-t1},end:{x:x2,y:H-t2},color,thickness:width});}
    function wrap(v,top,size=10,color=grey,justify=true) {return layout.paragraph(page,clean(v),{x:L,top,width:R-L,size,font:regular,color,height:H,justify});}
    function image(img,x,top,w,h){const scale=Math.min(w/img.width,h/img.height);page.drawImage(img,{x,y:H-top-img.height*scale,width:img.width*scale,height:img.height*scale});}
    function next(title){page=doc.addPage([W,H]);branding.header(page,{regular,ant,brain});line(L,96,R,96);text('RIFERIMENTI TECNICI / ANT',L,109,9,blue,bold);y=134;if(input.client)y=wrap(input.client,y,13,ink,false)+7;text(title,L,y,20,ink,bold);y+=40;}
    function section(title,body,compact=false){text(title,L,y,compact?10.5:12,blue,bold);y=wrap(body,y+(compact?18:23),compact?9:10)+(compact?10:17);if(y>777)throw new Error('Pagina tecnica troppo lunga');}
    next('Fenomeni di power quality');
    for(let i=0;i<3;i++) section(content.phenomena[i][0], `${content.phenomena[i][1]}\nIntervento ANT. ${content.interventions[i]}`);
    next('Power quality (continua)');
    for(let i=3;i<6;i++) section(content.phenomena[i][0], `${content.phenomena[i][1]}\nIntervento ANT. ${content.interventions[i]}`);
    next('CosPhi e Fattore di potenza');
    const f=input.factor,inc=f===0?null:(1/f**2-1)*100,n=v=>new Intl.NumberFormat('it-IT',{maximumFractionDigits:2}).format(v);
    section('Il valore di bolletta',`Cosphi ${n(f)}: ${inc===null?'aumento non finito nel modello':`aumento teorico delle perdite resistive +${n(inc)}% rispetto a cosphi 1`}. Il calcolo confronta le perdite nei conduttori a pari potenza utile, tensione, resistenza e durata. La percentuale riguarda queste perdite; il risparmio sul prelievo totale richiede anche la loro incidenza iniziale.`);
    section('FP e cosphi', 'Cosphi descrive lo sfasamento alla fondamentale; FP = P / S considera anche la distorsione. Sono entrambi adimensionali. Analizziamo il caso semplice FP = cosphi: il THD non viene considerato. Aumento (%) = (1/f² - 1) x 100. Il business plan usa separatamente l’ipotesi del 20% di perdite a FP 1 e un obiettivo FP 0,99.');
    const top=y+12,bottom=682,left=L+55,right=R-20,limit=inc===null?100:Math.max(100,Math.ceil(inc/100)*100);
    layout.panel(page,{x:L,top:y-6,width:R-L,height:bottom-y+44,color:paper,border:light});
    text('Aumento delle perdite (%) / cosphi da 1 a 0',L+12,y+4,11,ink,bold);
    for(let i=0;i<=4;i++){const x=left+(right-left)*i/4;line(x,top+25,x,bottom);text(n(limit*i/4)+'%', Math.min(x-7,R-10-regular.widthOfTextAtSize(n(limit*i/4)+'%',9)),bottom+10,9,grey);const t=top+25+(bottom-top-25)*i/4;line(left,t,right,t);text(n(1-i/4),L+19,t-4,9,grey);}
    let prev;for(let i=0;i<=250;i++){const xx=limit*i/250,ff=1/Math.sqrt(1+xx/100),p=[left+(right-left)*i/250,bottom-ff*(bottom-top-25)];if(prev)line(...prev,...p,blue,2.2);prev=p;}
    if(inc!==null)page.drawCircle({x:left+inc/limit*(right-left),y:H-(bottom-f*(bottom-top-25)),size:4,color:orange});
    line(L,730,L+17,730,blue,2.2);text('Curva senza THD',L+24,724,9,grey);
    page.drawCircle({x:L+157,y:H-730,size:4,color:orange});text('Valore inserito',L+169,724,9,grey);
    next('Sfasamento, potenze ed energia');
    section('Sfasamento tra tensione e corrente','Esempio didattico: cosphi 0,80, angolo di circa 36,9 gradi. Tensione in blu e corrente in arancione, con ampiezze normalizzate per visualizzare il ritardo.');
    let t=y+5;layout.panel(page,{x:L,top:t,width:R-L,height:80,color:paper});line(L,t+40,R,t+40);for(const [shift,color] of [[0,blue],[Math.acos(.8),orange]]){let prev;for(let i=0;i<=200;i++){const pt=[L+i/200*(R-L),t+40-30*Math.sin(i/200*Math.PI*4-shift)];if(prev)line(...prev,...pt,color,1.3);prev=pt;}}y=t+80;
    section('Triangolo delle potenze','Senza THD: S² = P² + Q² e cosphi = P / S. Esempio: P = 80 kW, Q = 60 kvar, S = 100 kVA. La potenza reattiva descrive uno scambio con campi elettrici e magnetici.');
    t=y;layout.panel(page,{x:L,top:t,width:R-L,height:127,color:pale});line(L+65,t+100,L+305,t+100,blue,2);line(L+305,t+100,L+305,t+10,orange,2);line(L+65,t+100,L+305,t+10,ink,2);text('P = 80 kW',L+130,t+108,10,blue);text('Q = 60 kvar',L+320,t+50,10,orange);text('S = 100 kVA',L+125,t+24,10,ink);y=t+132;
    section('kVA, kW, kvar e kWh','kVA: potenza apparente, usata per dimensionare ANT, trasformatori e UPS. kW: potenza attiva trasformata in lavoro e calore. kvar: potenza reattiva, usata nel dimensionamento del rifasamento. kWh: energia attiva accumulata nel tempo. A potenza costante, 80 kW per 5 ore corrispondono a 400 kWh.');
    section('La protezione del cabinet','Il codice IP descrive la protezione dell’involucro. IP21: corpi solidi da 12,5 mm e gocce verticali. IP54: polvere in quantità dannose e spruzzi da ogni direzione. IP65: protezione totale dalla polvere e getti d’acqua da ogni direzione. La scelta dipende dall’ambiente e dalle condizioni di installazione.');
    y=wrap(content.source,y,8.5)+10;
    wrap('Riferimenti didattici: Schneider Electric Electrical Installation Guide, Power factor e Harmonic distortion indicators; EIA, Measuring electricity. Risultati del modello da verificare con misure sull’impianto.',y,8.5);
    const pages=doc.getPages();pages.forEach((p,i)=>{page=p;line(L,792,R,792);text('ANT / Brainergy',L,803,8,grey);text(`${input.date || ''}   |   ${i+1+(input.pageOffset||0)} / ${pages.length+(input.pageOffset||0)}`,R-130,803,8,grey);});
    return doc.save();
  }
  if(node)module.exports={create};else root.ANTTechnicalReport={create};
})(typeof globalThis!=='undefined'?globalThis:this);
