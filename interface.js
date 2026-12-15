/* Assistenza alla compilazione, senza modificare le regole del configuratore. */
(function(){
 'use strict';
 const $=id=>document.getElementById(id),form=$('sizing-form'),M=window.ANTSizingMath;
 const edited=new Set();
 const ids=['sizing-client','sizing-committed','sizing-transformer','sizing-breaker','sizing-pv-power','sizing-factor','sizing-active','sizing-reactive'];
 const labels={'sizing-client':'Ragione sociale del cliente','sizing-committed':'Potenza impegnata','sizing-transformer':'Potenza del trasformatore','sizing-breaker':'Interruttore generale','sizing-pv-power':'Potenza fotovoltaica','sizing-factor':'Fattore di potenza','sizing-active':'Energia attiva annua','sizing-reactive':'Energia reattiva annua'};
 function describe(el,id){const values=new Set((el.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean));values.add(id);el.setAttribute('aria-describedby',[...values].join(' '));}
 document.querySelectorAll('input,select').forEach(el=>{if(!el.name)el.name=el.id;});
 document.querySelectorAll('label:not([for])').forEach(label=>{const el=label.querySelector('input,select');if(el?.id)label.htmlFor=el.id;});
 document.querySelectorAll('.sizing-field').forEach((field,i)=>{const el=field.querySelector('input,select'),help=field.querySelector('.help');if(el&&help){help.id=help.id||'sizing-help-'+i;describe(el,help.id);}});
 function active(el){return !el.disabled&&!el.readOnly&&!el.closest('[hidden]');}
 function error(el){
  if(el.id==='sizing-breaker'&&!el.value.trim())return '';
  if(el.id==='sizing-client')return el.value.trim()?'':'Inserisci la ragione sociale del cliente.';
  const zeroAllowed=el.id==='sizing-reactive';
  if(el.value.trim().startsWith('-'))return zeroAllowed?'Inserisci un valore maggiore o uguale a zero.':'Inserisci un valore maggiore di zero.';
  const n=M.parse(el.value);
  if(n===null||!Number.isFinite(n))return 'Inserisci un numero senza separatori delle migliaia, con virgola o punto decimale.';
  if(n<0||(!zeroAllowed&&n===0))return zeroAllowed?'Inserisci un valore maggiore o uguale a zero.':'Inserisci un valore maggiore di zero.';
  if(el.id==='sizing-factor'&&n>1)return 'Inserisci un fattore di potenza maggiore di 0 e fino a 1.';
  return '';
 }
 function clear(el){if($('sizing-validation-status').dataset.field===el.id){$('sizing-validation-status').textContent='';delete $('sizing-validation-status').dataset.field;}el.removeAttribute('aria-invalid');el.setCustomValidity('');const node=$(el.id+'-error');if(node)node.hidden=true;}
 function show(el,message){
  let node=$(el.id+'-error');if(!node){node=document.createElement('p');node.id=el.id+'-error';node.className='field-error';el.closest('.sizing-field').append(node);describe(el,node.id);}
  node.textContent=message;node.hidden=false;el.setAttribute('aria-invalid','true');el.setCustomValidity(message);
 }
 function pending(){
  const missing=[];
  for(const id of ids){const el=$(id);el.required=active(el)&&id!=='sizing-breaker';if(!active(el)){clear(el);continue;}const message=error(el);if(!message)clear(el);if(message)missing.push(labels[id]);}
  const text=missing.length?'Da completare: '+missing.join(' · ')+'.':'';
  if($('sizing-pending').textContent!==text)$('sizing-pending').textContent=text;
 }
 form.addEventListener('focusout',event=>{const el=event.target;if(!ids.includes(el.id)||!active(el)||!edited.has(el.id))return;const message=error(el);if(message){show(el,message);$('sizing-validation-status').dataset.field=el.id;$('sizing-validation-status').textContent=labels[el.id]+': '+message;}else clear(el);});
 form.addEventListener('input',event=>{if(ids.includes(event.target.id))edited.add(event.target.id);pending();});form.addEventListener('change',pending);
 document.addEventListener('ant:configuration',event=>{if(!event.detail)return;const text=`ANT ${event.detail.line} ${event.detail.power} kVA. ${$('total-label').textContent}: ${$('total').textContent}. IVA esclusa.`;if($('price-announcement').textContent!==text)$('price-announcement').textContent=text;});
 pending();
})();
