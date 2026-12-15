/* PDF del riepilogo: usa la stessa configurazione e gli stessi importi della pagina. */
(function(root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const content = node ? require('./technical-content.js') : root.ANTTechnicalContent;
  const branding = node ? require('./pdf-branding.js') : root.ANTPDFBranding;
  const photos = node ? require('./product-photos.js') : root.ANTProductPhotos;
  const layout = node ? require('./pdf-layout.js') : root.ANTPDFLayout;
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
    const C = layout.palette(rgb);
    const H=841.89,L=40,R=555.28;
    function text(value,x,top,size=10,options={}) {
      const font=options.bold?bold:regular, str=clean(value);
      page.drawText(str,{x:options.right?x-font.widthOfTextAtSize(str,size):x,y:H-top-size,size,font,color:options.muted?C.muted:options.blue?C.blue:C.ink});
    }
    function wrap(value,x,top,width,size=9,options={}) {
      return layout.paragraph(page,clean(value),{x,top,width,size,font:options.bold?bold:regular,color:options.muted?C.muted:options.blue?C.blue:C.ink,height:H,justify:options.justify!==false});
    }
    function line(top){page.drawLine({start:{x:L,y:H-top},end:{x:R,y:H-top},color:C.line,thickness:.7});}
    function image(img,x,top,w,h){const k=Math.min(w/img.width,h/img.height);page.drawImage(img,{x,y:H-top-img.height*k,width:img.width*k,height:img.height*k});}
    branding.header(page,{regular,ant,brain});line(96);
    text('RIEPILOGO DELLA CONFIGURAZIONE',L,109,9,{bold:true,blue:true});
    let cursor=136;
    if(options.client){
      const clientSize=Math.min(17,Math.max(10, (R-L)/bold.widthOfTextAtSize(clean(options.client),1)));
      cursor=wrap(options.client,L,cursor,R-L,clientSize,{bold:true,justify:false})+5;
    }
    const productPhoto=await doc.embedPng(photos.forLine(result.line));
    image(productPhoto,R-104,cursor,104,145);
    text('Foto indicativa di linea',R-104,cursor+148,6,{muted:true});
    text(`ANT ${result.line} - ${fmt(result.power)} kVA`,L,cursor,19,{bold:true});
    cursor+=29;
    text(`Data: ${options.date || new Date().toLocaleDateString('it-IT')}`,L,cursor,8,{muted:true});cursor+=22;
    const specs=[['Dimensioni',result.product.dimensionsCm?result.product.dimensionsCm.join(' × ')+' cm':'Non disponibili'],['Peso',Number.isFinite(result.product.weightKg)?fmt(result.product.weightKg)+' kg':'Non disponibile'],['Cabinet / ambiente',`${options.cabinet || result.rows.find(r=>r.key==='cabinet')?.label || 'IP21'}${options.sizing?.environmentLabel?' · '+options.sizing.environmentLabel:''}`],['Cloud',`${options.years || 1} ${options.years>1?'anni':'anno'} / primo incluso`]];
    specs.forEach(([label,value],i)=>{const x=L+(i%2)*205,y=cursor+Math.floor(i/2)*27;text(label,x,y,7.5,{muted:true});text(value,x,y+11,9.5,{bold:true});});cursor+=60;
    const supply={BT:'Bassa tensione',MT:'Media tensione',AT:'Alta tensione'},z=options.sizing;
    const data=z?[
      ['Fornitura',supply[z.supply]||'Non disponibile'],['Potenza impegnata',`${fmt(z.committed)} kW`],['Trasformatore',z.supply==='BT'?'Non previsto (BT)':`${fmt(z.transformer)} kVA`],
      ['Fotovoltaico',z.pv?`${fmt(z.pvPower)} kWp`:'Non presente'],...(z.breaker>0?[['Interruttore generale',`${fmt(z.breaker)} A`]]:[]),['FP / cosphi',fmt(z.factor)]
    ]:[['Dati del dimensionamento','Non disponibili']];
    data.forEach(([label,value],i)=>{const x=L+(i%3)*(R-L)/3,y=cursor+Math.floor(i/3)*27;text(label,x,y,7.5,{muted:true});text(value,x,y+11,9.5,{bold:true});});
    cursor+=Math.ceil(data.length/3)*27+13;
    let y=cursor;
    layout.panel(page,{x:L,top:y-5,width:R-L,height:23,color:C.paper});
    text('Voce della configurazione',L+8,y,9.5,{bold:true});text('Importo IVA esclusa',R-8,y,9.5,{bold:true,right:true});line(y+18);y+=26;
    let rowIndex=0;
    for(const row of result.rows){
      const value=row.cents===null?'Da quotare':row.cents===0&&row.note?row.note:money(row.cents);
      if(rowIndex++ % 2 === 0) layout.panel(page,{x:L,top:y-5,width:R-L,height:20,color:C.paper});
      const end=wrap(row.label,L+8,y,327,9.5,{justify:false});
      text(value,R-8,y,9.5,{right:true,bold:true});
      y=Math.max(y+22,end+7);line(y-7);
    }
    y+=7;
    layout.panel(page,{x:L,top:y,width:R-L,height:50,color:C.pale,border:C.line,accent:C.blue});
    text(result.total===null?'IMPORTO PARZIALE':'TOTALE CONFIGURAZIONE',L+14,y+9,8,{bold:true,blue:true});
    text(money(result.subtotal),R-14,y+22,20,{bold:true,right:true,blue:true});
    y+=61;
    text('Listini 2026 · Rev. 1 · IVA esclusa',L,y,9,{muted:true});
    if(result.total===null) y=wrap(`Somma delle sole voci con prezzo noto. Da quotare: ${result.missing.join('; ')}. Il totale definitivo richiede la quotazione delle voci mancanti.`,L,y+17,R-L,8.5,{bold:true});
    y+=17;
    text(content.definition[0],L,y,12,{bold:true,blue:true});
    y=wrap(content.definition[1],L,y+18,R-L,8.4,{muted:true})+8;
    for(const [title,body] of content.definitionDetails){text(title,L,y,9,{bold:true,blue:true});y=wrap(body,L,y+14,R-L,8.1,{muted:true})+8;}
    wrap('Installazione e manutenzione escluse. Configurazione commerciale indicativa.',L,769,R-L,8,{muted:true});
    if(y>766)throw new Error('Riepilogo troppo lungo per il formato previsto');
    line(793);text('ANT / Brainergy · Riepilogo configurazione',L,803,8,{muted:true});text('1 / 1',R,803,8,{right:true,muted:true});
    return doc.save();
  }
  if(node)module.exports={create};else root.ANTSummaryReport={create};
})(typeof globalThis!=='undefined'?globalThis:this);
