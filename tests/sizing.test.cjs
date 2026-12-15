const test=require('node:test'),assert=require('node:assert/strict');
const M=require('../sizing-math'),catalogue=require('../catalogue');
const base={client:'Cliente dimostrativo',supply:'BT',committed:200,transformer:null,pv:true,pvPower:150,breaker:1000,factor:.9};
const run=patch=>M.calculate({...base,...patch},catalogue);
test('Esempio 200 kW + 150 kWp: 437,5 kVA, Industry 500, portata 850 A',()=>{const r=run({});assert.equal(r.requiredKva,437.5);assert.equal(r.product.power,500);assert.equal(r.product.line,'Industry');assert.equal(r.antCurrent,850);assert.equal(r.breakerLimit,800);assert.equal(r.breakerWarning,true);});
test('FP sotto 0,85: PRO; soglia esatta 0,85: Industry',()=>{assert.equal(run({factor:.84999}).product.line,'PRO');assert.equal(run({factor:.85}).product.line,'Industry');});
test('PRO richiesto sotto 150 kVA: primo PRO compatibile, senza selezioni inesistenti',()=>{const r=run({committed:10,pv:false,factor:.7});assert.equal(r.product.power,150);assert.equal(r.product.line,'PRO');assert.equal(r.proMinimum,true);});
test('Se il FTV è spento, la potenza nascosta non viene sommata',()=>{assert.equal(run({pv:false,pvPower:99999}).requiredKva,250);assert.equal(run({pv:false}).product.power,300);});
test('Selezione esatta della soglia e arrotondamento solo per eccesso',()=>{assert.equal(run({committed:240,pv:false}).product.power,300);assert.equal(run({committed:240.01,pv:false}).product.power,400);});
test('Trasformatore MT/AT obbligatorio e indipendente dal criterio kW + FTV',()=>{for(const supply of ['MT','AT']){assert.throws(()=>run({supply,transformer:null}));const r=run({supply,transformer:400});assert.equal(r.product.power,500);assert.equal(r.transformerWarning,true);assert.equal(run({supply,transformer:630}).transformerWarning,false);}});
test('Potenza oltre catalogo: nessun modello insufficiente e nessun fallback',()=>{const r=run({committed:3201,pv:false});assert.equal(r.outOfRange,true);assert.equal(r.product,null);});
test('4000 kVA esatti restano dimensionabili',()=>{assert.equal(run({committed:3200,pv:false}).product.power,4000);});
test('Interruttore pari o inferiore alla portata ANT: nessuna riduzione proposta',()=>{assert.equal(run({breaker:850}).breakerWarning,false);assert.equal(run({breaker:800}).breakerWarning,false);});
test('CosPhi da energie annue: 80 / sqrt(80²+60²) = 0,8; reattiva zero = 1',()=>{assert.equal(M.factorFromEnergy(80,60),.8);assert.equal(M.factorFromEnergy(80,0),1);});
test('Energie vuote, nulle e negative rifiutate; nessun falso cosphi unitario',()=>{for(const [a,q] of [[null,null],[0,0],[-1,2],[1,-1],[Infinity,1],[1,NaN]])assert.throws(()=>M.factorFromEnergy(a,q));});
test('Il dimensionamento richiede tutti i dati visibili validi',()=>{for(const patch of [{client:''},{supply:'XX'},{committed:0},{committed:-1},{breaker:0},{factor:0},{factor:1.01},{pvPower:null},{pvPower:0}])assert.throws(()=>run(patch));});
test('Parser italiano: accetta virgola/punto decimale, rifiuta separatori ambigui',()=>{assert.equal(M.parse(' 0,85 '),.85);assert.equal(M.parse('437.5'),437.5);for(const s of ['', ' ', '1.000,0','10kW','-2','NaN'])assert.equal(M.parse(s),null);});
test('Il catalogo deve essere verificato',()=>{assert.throws(()=>M.calculate(base,{...catalogue,verified:false}));});

test('Ambiente: cabinet automatico e contesto trasferito al piano',()=>{for(const [environment,cabinet,label] of [['normal','IP21','Normali'],['fire','IP54','Rischio incendio'],['dust','IP65','Polvere e schizzi']]){const r=run({environment});assert.equal(r.cabinet,cabinet);assert.equal(r.input.environmentLabel,label);assert.equal(r.product.power,500);}});
test('Ambiente predefinito normale; scelta sconosciuta rifiutata',()=>{assert.equal(run({}).cabinet,'IP21');assert.throws(()=>run({environment:'IP61'}));});

test('Portata facoltativa: la taglia ANT viene scelta senza calcolare il confronto',()=>{
 for(const breaker of [null,undefined]){
  const result=run({breaker});
  assert.equal(result.product.power,500);
  assert.equal(result.input.breaker,null);
  assert.equal(result.antCurrent,null);
  assert.equal(result.breakerLimit,null);
  assert.equal(result.breakerWarning,false);
 }
});
