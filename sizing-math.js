/* Predimensionamento commerciale secondo il criterio indicato da Brainergy. */
(function(root){
 'use strict';
 const environments={normal:{label:'Normali',cabinet:'IP21'},fire:{label:'Rischio incendio',cabinet:'IP54'},dust:{label:'Polvere e schizzi',cabinet:'IP65'}};
 function environmentChoice(value='normal'){if(!Object.hasOwn(environments,value))throw new RangeError('Ambiente non valido');return environments[value];}
 const breakerSizes=[16,20,25,32,40,50,63,80,100,125,160,200,250,320,400,500,630,800,1000,1250,1600,2000,2500,3200,4000,5000,6300];
 const positive=v=>typeof v==='number'&&Number.isFinite(v)&&v>0;
 function parse(value){const s=String(value).trim();return /^(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(s)?Number(s.replace(',','.')):null;}
 function factorFromEnergy(active,reactive){
  if(!positive(active)||typeof reactive!=='number'||!Number.isFinite(reactive)||reactive<0)throw new RangeError('Energie non valide');
  return active/Math.hypot(active,reactive);
 }
 function calculate(input,catalogue){
  const {client,supply,committed,transformer,pv,pvPower,breaker=null,factor}=input;
  const hasBreaker=breaker!==null;
  const environment=input.environment||'normal',choice=environmentChoice(environment);
  const context={...input,breaker,client:typeof client==='string'?client.trim():client,environment,environmentLabel:choice.label};
  if(typeof client!=='string'||!client.trim()||!['BT','MT','AT'].includes(supply)||!positive(committed)||(hasBreaker&&!positive(breaker))||!positive(factor)||factor>1||((supply==='MT'||supply==='AT')&&!positive(transformer))||(pv&&!positive(pvPower)))throw new RangeError('Completa i dati del dimensionamento');
  if(!catalogue?.verified)throw new Error('Catalogo non verificato');
  const totalKw=committed+(pv?pvPower:0),requiredKva=totalKw/.8;
  if(!Number.isFinite(requiredKva))throw new RangeError('Potenza fuori intervallo');
  const requirePro=factor<.85;
  const available=catalogue.products.filter(p=>requirePro?p.line==='PRO':p.line!=='PRO').sort((a,b)=>a.power-b.power);
  const product=available.find(p=>p.power+1e-9>=requiredKva)||null;
  if(!product)return {input:context,totalKw,requiredKva,requirePro,cabinet:choice.cabinet,product:null,outOfRange:true};
  const antCurrent=hasBreaker?product.power*1.7:null;
  const breakerLimit=hasBreaker?(breakerSizes.findLast(a=>a<=antCurrent)??null):null;
  return {input:context,totalKw,requiredKva,requirePro,cabinet:choice.cabinet,product,outOfRange:false,antCurrent,breakerLimit,breakerWarning:hasBreaker&&breaker>antCurrent,proMinimum:requirePro&&requiredKva<available[0].power,transformerWarning:supply!=='BT'&&requiredKva>transformer};
 }
 const api={parse,factorFromEnergy,calculate,breakerSizes,environmentChoice};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ANTSizingMath=api;
})(typeof globalThis!=='undefined'?globalThis:this);
