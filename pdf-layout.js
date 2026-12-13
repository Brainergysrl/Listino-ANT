/* Composizione condivisa dei paragrafi PDF. Ultima riga sempre allineata a sinistra. */
(function(root){
 'use strict';
 function paragraph(page,value,{x,top,width,size,font,color,height=841.89,justify=true,leading=size*1.5}){
  let y=top;
  for(const para of String(value??'').split('\n')){
   const words=para.trim().split(/\s+/).filter(Boolean);let row=[];
   function draw(last){
    if(!row.length)return;
    const natural=font.widthOfTextAtSize(row.join(' '),size);
    if(justify&&!last&&row.length>1){
     const space=font.widthOfTextAtSize(' ',size)+(width-natural)/(row.length-1);let px=x;
     row.forEach(word=>{page.drawText(word,{x:px,y:height-y-size,size,font,color});px+=font.widthOfTextAtSize(word,size)+space;});
    }else page.drawText(row.join(' '),{x,y:height-y-size,size,font,color});
    y+=leading;row=[];
   }
   for(const word of words){if(row.length&&font.widthOfTextAtSize([...row,word].join(' '),size)>width)draw(false);row.push(word);}
   draw(true);
  }
  return y;
 }
 // Colori condivisi con il configuratore. Le tinte chiare restano leggibili in stampa.
 function palette(rgb) {
  const hex = value => rgb(...value.match(/../g).map(channel => parseInt(channel, 16) / 255));
  return {
   ink: hex('172b38'), muted: hex('526574'), blue: hex('075b96'),
   paper: hex('f3f7fa'), pale: hex('edf5fb'), line: hex('d4dfe6'),
   grey: hex('546575'), orange: hex('a64e0a'), green: hex('087054'),
   white: hex('ffffff')
  };
 }
 function panel(page, {x,top,width,height,color,border,accent}) {
  const y = page.getHeight()-top-height;
  page.drawRectangle({x,y,width,height,color,borderColor:border,borderWidth:border ? .7 : 0});
  if(accent) page.drawRectangle({x,y,width:3,height,color:accent});
 }
 function npvRatio(npv,investment){return Number.isFinite(npv)&&Number.isFinite(investment)&&investment>0?npv/investment:null;}
 const api={paragraph,npvRatio,palette,panel};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ANTPDFLayout=api;
})(typeof globalThis!=='undefined'?globalThis:this);
