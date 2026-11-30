/* PDF del riepilogo: usa la stessa configurazione e gli stessi importi della pagina. */
(function(root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const content = node ? require('./technical-content.js') : root.ANTTechnicalContent;
  const branding = node ? require('./pdf-branding.js') : root.ANTPDFBranding;
  const lib = node ? require('./vendor/pdf-lib.min.js') : root.PDFLib;
  const fmt = v => new Intl.NumberFormat('it-IT', {maximumFractionDigits:2,useGrouping:true}).format(v);
  const money = cents => new Intl.NumberFormat('it-IT', {style:'currency',currency:'EUR',useGrouping:true}).format(cents / 100);
  const clean = v => String(v ?? '').replace(/\u202f|\u00a0/g, ' ');
  async function create(result, options = {}, assets) {
    if (!result?.product || !result.rows?.length) throw new Error('Configurazione richiesta');
    assets = assets || (node ? require('./report-assets.js') : root.ANT_REPORT_ASSETS);
    const {PDFDocument, StandardFonts, rgb} = lib;
    const doc = await PDFDocument.create();
    doc.setTitle(`Riepilogo ANT ${result.line} ${result.power} kVA`);
    doc.setAuthor('Brainergy'); doc.setCreator('Configuratore ANT / Brainergy');
    const regular = await doc.embedFont(StandardFonts.Helvetica), bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const ant = await doc.embedPng(assets.ant), brain = await doc.embedPng(assets.brainergy);
    const page = doc.addPage([595.28,841.89]);
    const C = {ink:rgb(.09,.14,.18), muted:rgb(.39,.44,.48), blue:rgb(0,.38,.65), line:rgb(.85,.89,.91), pale:rgb(.92,.96,.99)};
    const H=841.89,L=40,R=555.28;
    function text(value,x,top,size=10,options={}) {
      const font=options.bold?bold:regular, str=clean(value);
      page.drawText(str,{x:options.right?x-font.widthOfTextAtSize(str,size):x,y:H-top-size,size,font,color:options.muted?C.muted:options.blue?C.blue:C.ink});
    }
    function wrap(value,x,top,width,size=9,options={}) {
      const font=options.bold?bold:regular;let row='',y=top;
      for(const word of clean(value).split(/\s+/)) {
        const next=row?row+' '+word:word;
        if(font.widthOfTextAtSize(next,size)>width && row){text(row,x,y,size,options);y+=size*1.5;row=word;}else row=next;
      }
      if(row){text(row,x,y,size,options);y+=size*1.5;}return y;
    }
    function line(top){page.drawLine({start:{x:L,y:H-top},end:{x:R,y:H-top},color:C.line,thickness:.7});}
    function image(img,x,top,w,h){const k=Math.min(w/img.width,h/img.height);page.drawImage(img,{x,y:H-top-img.height*k,width:img.width*k,height:img.height*k});}
    branding.header(page,{regular,ant,brain});line(96);
    text('RIEPILOGO DELLA CONFIGURAZIONE',L,109,9,{bold:true,blue:true});
    text(`ANT ${result.line} - ${fmt(result.power)} kVA`,L,137,23,{bold:true});
    text(`Data: ${options.date || new Date().toLocaleDateString('it-IT')}`,L,172,9,{muted:true});
    const specs=[['Dimensioni',result.product.dimensionsCm?result.product.dimensionsCm.join(' × ')+' cm':'Non disponibili'],['Peso',Number.isFinite(result.product.weightKg)?fmt(result.product.weightKg)+' kg':'Non disponibile'],['Cabinet',options.cabinet || result.rows.find(r=>r.key==='cabinet')?.label || 'IP21'],['Cloud',`${options.years || 1} ${options.years>1?'anni':'anno'} / primo anno incluso`]];
    specs.forEach(([label,value],i)=>{const x=L+(i%2)*265,y=195+Math.floor(i/2)*35;text(label,x,y,8,{muted:true});text(value,x,y+13,10,{bold:true});});
    let y=276;
    text('Voce della configurazione',L,y,9,{bold:true});text('Importo IVA esclusa',R,y,9,{bold:true,right:true});line(y+22);y+=32;
    for(const row of result.rows){
      const value=row.cents===null?'Da quotare':row.cents===0&&row.note?row.note:money(row.cents);
      const end=wrap(row.label,L,y,335,10);
      text(value,R,y,10,{right:true,bold:true});
      y=Math.max(y+25,end+8);line(y-7);
    }
    y+=14;
    page.drawRectangle({x:L,y:H-y-64,width:R-L,height:64,color:C.pale});
    text(result.total===null?'IMPORTO PARZIALE':'TOTALE CONFIGURAZIONE',L+14,y+12,9,{bold:true,blue:true});
    text(money(result.subtotal),R-14,y+25,23,{bold:true,right:true,blue:true});
    y+=80;
    text('Listini 2026 · Rev. 1 · IVA esclusa',L,y,9,{muted:true});
    if(result.total===null) y=wrap(`Somma delle sole voci con prezzo noto. Da quotare: ${result.missing.join('; ')}. Il totale definitivo richiede la quotazione delle voci mancanti.`,L,y+23,R-L,10,{bold:true});
    y+=22;
    text(content.definition[0],L,y,12,{bold:true,blue:true});
    y=wrap(content.definition[1],L,y+20,R-L,8.8,{muted:true})+8;
    for(const [title,body] of content.definitionDetails){text(title,L,y,9,{bold:true,blue:true});y=wrap(body,L,y+15,R-L,8.3,{muted:true})+8;}
    wrap('Installazione e manutenzione escluse. Configurazione commerciale indicativa.',L,769,R-L,8,{muted:true});
    if(y>766)throw new Error('Riepilogo troppo lungo per il formato previsto');
    line(793);text('ANT / Brainergy · Riepilogo configurazione',L,803,8,{muted:true});text('1 / 1',R,803,8,{right:true,muted:true});
    return doc.save();
  }
  if(node)module.exports={create};else root.ANTSummaryReport={create};
})(typeof globalThis!=='undefined'?globalThis:this);
