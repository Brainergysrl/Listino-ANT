(function(){
 'use strict';
 const $=id=>document.getElementById(id),M=window.ANTSizingMath,form=$('sizing-form');
 const num=v=>new Intl.NumberFormat('it-IT',{maximumFractionDigits:2,useGrouping:true}).format(v);
 let energyMode=false,calculatedFactor=null,applying=false,lastResult=null;
 function protection(power){
  const node=$('sizing-protection');
  const breaker=lastResult?.input.breaker;
  node.hidden=breaker==null;
  if(node.hidden){node.textContent='';return;}
  const current=power*1.7,limit=M.breakerSizes.findLast(v=>v<=current);
  node.textContent=`Portata ANT secondo il criterio 1,7: ${num(current)} A. Interruttore generale dichiarato: ${num(breaker)} A.${breaker>current?` Verificare ridimensionamento: taglia orientativa ${num(limit)} A, non superiore alla portata ANT; coordinamento a cura del tecnico.`:''}`;
 }
 function inputData(){const breaker=$('sizing-breaker').value.trim();return {client:$('sizing-client').value.trim(),supply:$('sizing-supply').value,environment:$('sizing-environment').value,committed:M.parse($('sizing-committed').value),transformer:M.parse($('sizing-transformer').value),pv:$('sizing-pv').checked,pvPower:M.parse($('sizing-pv-power').value),breaker:breaker?(M.parse(breaker)??NaN):null,factor:energyMode?calculatedFactor:M.parse($('sizing-factor').value)};}
 function update(){
  const transformer=$('sizing-supply').value!=='BT',pv=$('sizing-pv').checked;
  $('sizing-transformer-wrap').hidden=!transformer;$('sizing-transformer').disabled=!transformer;$('sizing-transformer').required=transformer;
  $('sizing-pv-wrap').hidden=!pv;$('sizing-pv-power').disabled=!pv;$('sizing-pv-power').required=pv;
  $('sizing-energy').hidden=!energyMode;$('sizing-factor').readOnly=energyMode;
  $('sizing-factor-toggle').setAttribute('aria-expanded',String(energyMode));$('sizing-factor-toggle').textContent=energyMode?'Inserisci':'Calcola';
  calculatedFactor=null;
  if(energyMode){
   const active=M.parse($('sizing-active').value),reactive=M.parse($('sizing-reactive').value);
   try{calculatedFactor=M.factorFromEnergy(active,reactive);$('sizing-factor').value=String(Number(calculatedFactor.toPrecision(10))).replace('.',',');$('sizing-energy-note').textContent=`Cosphi stimato: ${num(calculatedFactor)}. Calcolo: attiva / √(attiva² + reattiva²), nel caso semplice FP = cosphi senza THD. Dati annui dello stesso perimetro di prelievo; il valore aggregato richiede verifica sui carichi.`;}
   catch(_){$('sizing-factor').value='';$('sizing-energy-note').textContent='Inserisci energia attiva annua maggiore di zero e reattiva annua maggiore o uguale a zero, riferite allo stesso perimetro di prelievo.';}
  }
  let valid=false;
  try{M.calculate(inputData(),window.ANT_CATALOGUE);valid=true;}catch(_){}
  $('sizing-submit').disabled=!valid;
  const status=valid?(lastResult?'Dati aggiornati: premi “Dimensiona” per applicarli al configuratore.':'Dati completi. Premi “Dimensiona” per scegliere il modello ANT.'):'Completa i dati per attivare il dimensionamento.';
  if($('sizing-status').textContent!==status)$('sizing-status').textContent=status;
  $('sizing-result').hidden=true;
 }
 $('sizing-factor-toggle').addEventListener('click',()=>{energyMode=!energyMode;update();(energyMode?$('sizing-active'):$('sizing-factor')).focus();});
 form.addEventListener('input',update);form.addEventListener('change',event=>{if(event.target.id==='sizing-environment'){$('cabinet').value=M.environmentChoice(event.target.value).cabinet;$('cabinet').dispatchEvent(new Event('change',{bubbles:true}));}update();});
 function paragraph(text,className){const p=document.createElement('p');p.textContent=text;if(className)p.className=className;$('sizing-result').append(p);}
 form.addEventListener('submit',event=>{
  event.preventDefault();if($('sizing-submit').disabled)return;
  let result;try{result=M.calculate(inputData(),window.ANT_CATALOGUE);}catch(_){update();return;}
  const box=$('sizing-result');box.replaceChildren();box.hidden=false;
  if(result.outOfRange){paragraph(`Potenza richiesta: ${num(result.requiredKva)} kVA. Nessun taglio di catalogo sufficiente: dimensionamento da concordare con il tecnico. La configurazione corrente non è stata modificata.`,'sizing-warning');$('sizing-status').textContent='Richiesta oltre i tagli disponibili.';return;}
  lastResult=result;
  const title=document.createElement('h3');title.textContent=`ANT ${result.product.line} · ${num(result.product.power)} kVA`;title.tabIndex=-1;box.append(title);
  paragraph(`(${num(result.input.committed)} kW impegnati + ${num(result.input.pv?result.input.pvPower:0)} kWp FTV) / 0,8 = ${num(result.requiredKva)} kVA. Taglio selezionato per eccesso.`);
  paragraph(`Ambiente: ${result.input.environmentLabel}. Cabinet proposto: ${result.cabinet}, modificabile nel configuratore. ${result.input.environment==='fire'?'Il grado IP non attesta da solo l’idoneità a un ambiente a rischio incendio.':''}`);
  paragraph(`FP / cosphi ${num(result.input.factor)}: ${result.requirePro?'linea PRO perché inferiore a 0,85.':'linea '+result.product.line+'.'}${result.antCurrent===null?'':` Portata ANT secondo il criterio indicato: ${num(result.product.power)} × 1,7 = ${num(result.antCurrent)} A.`}`);
  if(result.proMinimum)paragraph('Sotto 150 kVA la linea PRO non è disponibile: proposto il primo PRO da 150 kVA per rispettare il criterio sul cosphi.','sizing-warning');
  if(result.breakerWarning)paragraph(`Si consiglia verifica del ridimensionamento dell’interruttore generale, oggi ${num(result.input.breaker)} A: riferimento ${num(result.breakerLimit)} A, taglia orientativa più vicina per difetto alla portata ANT di ${num(result.antCurrent)} A. La protezione va coordinata dal tecnico con correnti, cavi, tarature e dispositivo installato.`,'sizing-warning');
  if(result.transformerWarning)paragraph(`La richiesta calcolata di ${num(result.requiredKva)} kVA supera la potenza del trasformatore dichiarata (${num(result.input.transformer)} kVA): verificare schema e flussi con il tecnico.`,'sizing-warning');
  paragraph(`Predimensionamento secondo il criterio commerciale indicato: kWp FTV assimilati a kW ai fini della somma. Il cosphi sceglie la linea; il divisore per il taglio resta 0,8. Verificare posizione di ANT, simultaneità dei flussi${result.antCurrent===null?'':' e protezioni'} con il tecnico.`);
  const link=document.createElement('a');link.href='#configuratore';link.textContent='Rivedi o modifica la configurazione ↓';box.append(link);
  const manual=document.createElement('p');manual.id='sizing-manual-note';manual.hidden=true;manual.textContent='Configurazione modificata manualmente: il riepilogo e il business plan usano il modello attualmente selezionato.';box.append(manual);
  applying=true;
  $('power').value=String(result.product.power);$('pro').checked=result.product.line==='PRO';$('cabinet').value=result.cabinet;$('power').dispatchEvent(new Event('change',{bubbles:true}));
  applying=false;protection(result.product.power);
  document.dispatchEvent(new CustomEvent('ant:sizing',{detail:{...result.input,activeEnergy:energyMode?M.parse($('sizing-active').value):null,reactiveEnergy:energyMode?M.parse($('sizing-reactive').value):null,proposedPower:result.product.power,proposedLine:result.product.line}}));
  title.focus({preventScroll:true});title.scrollIntoView({block:'nearest'});
  $('sizing-status').textContent='Modello applicato. Cliente e cosphi trasferiti al business plan; consumo annuo trasferito se calcolato dalla bolletta.';
 });
 document.addEventListener('ant:configuration',event=>{if(applying||!lastResult)return;if(event.detail)protection(event.detail.power);const note=$('sizing-manual-note');if(note)note.hidden=event.detail?.power===lastResult.product.power&&event.detail?.line===lastResult.product.line;});
 update();
})();
