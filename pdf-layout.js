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
 function npvRatio(npv,investment){return Number.isFinite(npv)&&Number.isFinite(investment)&&investment>0?npv/investment:null;}
 const api={paragraph,npvRatio};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ANTPDFLayout=api;
})(typeof globalThis!=='undefined'?globalThis:this);
