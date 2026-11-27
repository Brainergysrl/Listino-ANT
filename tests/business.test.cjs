const test = require('node:test');
const assert = require('node:assert/strict');
const { netPresentValue, internalRate, profitability, estimateSaving, compareProjects, suggestedEligible, parseDecimal, extraDeduction, taxSchedule, project } = require('../business-math.js');
const calculator = require('../calculator.js');
const catalogue = require('../catalogue.js');
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-6, `${a} ≠ ${b}`);
const example = { investment: 78500, consumption: 610000, price: .30, savingPercent: 14, horizon: 20, discountRate: 0,
  tax: { eligible: 78500, prior: 0, taxRate: 24, coefficient: 20, startYear: 1 } };
test('input italiano: vuoti, separatori ambigui e testo non diventano zero', () => {
 assert.equal(parseDecimal(''), null); assert.equal(parseDecimal('0'),0);assert.equal(parseDecimal('0,30'),.3);
 for (const value of ['610.000,50','1e4','-1','Infinity','abc','0,']) assert.equal(parseDecimal(value),null);
});
test('caso reale PRO 400: prezzo, energia, incentivo e saldo ventennale', () => {
 const config = calculator.calculate({power:400,pro:true,meter:false,cabinet:'IP21',years:1},catalogue);
 assert.equal(config.total,7850000);assert.equal(config.product.base,7700000);
 const p = project(example); near(p.energy,85400);near(p.gross,25620);near(p.tax.benefit,33912);
 assert.equal(p.paybackBase,4);assert.equal(p.paybackTax,3);near(p.rows[20].base,433900);near(p.rows[20].withTax,467812);
});
test('la maggiorazione si applica a scaglioni, non al costo intero al tasso marginale', () => {
 near(extraDeduction(3000000),5000000);near(extraDeduction(100000,2450000),140000);
 near(extraDeduction(200000,9900000),150000);near(extraDeduction(200000,19900000),50000);
 near(extraDeduction(77000,20000000),0);
});
test('180% aggiuntivo con aliquota 24% dà 43,2%, senza deduzione ordinaria duplicata', () => {
 near(taxSchedule(example.tax).benefit,78500*.432);
});
test('coefficiente 20%: prima e ultima quota dimezzate, nessun anticipo anno zero', () => {
 const p=taxSchedule(example.tax);assert.equal(p.annual[0],0);near(p.annual[1],3391.2);
 near(p.annual[2],6782.4);near(p.annual[6],3391.2);near(p.annual[7],0);near(p.inHorizon,33912);near(p.remaining,0);
});
test('decorrenza posticipata e coefficienti lenti: beneficio oltre orizzonte separato', () => {
 const p=taxSchedule({...example.tax,coefficient:5,startYear:3});near(p.annual[1],0);near(p.annual[2],0);near(p.annual[3],847.8);
 assert.ok(p.remaining>0);near(p.remaining+p.inHorizon,p.benefit);
});
test('cloud solo anticipato: primo anno gratuito, nessun rinnovo e base ANT + cloud', () => {
 for(const years of [1,2,5]) {
  const config=calculator.calculate({power:400,pro:true,meter:false,cabinet:'IP21',years},catalogue);
  const cloud=(years-1)*1500;
  near(config.total/100,78500+cloud);near(suggestedEligible(config.rows),78500+cloud);
  const p=project({...example,investment:config.total/100,tax:{...example.tax,eligible:suggestedEligible(config.rows)}});
  for(const row of p.rows.slice(1)) near(row.costs,0);
  near(p.rows[20].base,433900-cloud);near(p.tax.benefit,(78500+cloud)*.432);
 }
});
test('base fiscale automatica include il trasporto e mantiene ignoti i costi non quotati',()=>{
 assert.equal(suggestedEligible([{key:'ant',cents:null},{key:'cloud',cents:0}]),null);
 near(suggestedEligible([{key:'ant',cents:7700000},{key:'cloud',cents:150000},{key:'transport',cents:150000}]),80000);
});
test('orizzonti 5, 10 e 20: righe, saldi e beneficio entro il periodo scelto',()=>{
 for(const horizon of [5,10,20]){
  const p=project({...example,horizon});assert.equal(p.rows.length,horizon+1);assert.equal(p.horizon,horizon);
  near(p.rows[horizon].base,25620*horizon-78500);
  near(p.tax.inHorizon+p.tax.remaining,p.tax.benefit);
 }
 const five=project({...example,horizon:5});near(five.tax.inHorizon,30520.8);near(five.tax.remaining,3391.2);
 const low=project({...example,horizon:5,savingPercent:1,tax:null});assert.equal(low.paybackBase,null);
});
test('costo macchina e VAN: nessun costo di installazione o gestione implicito', () => {
 const base=project(example);const p=project({...example,investment:88500,discountRate:5});
 near(p.rows[20].base,base.rows[20].base-10000);assert.ok(p.npvBase<p.rows[20].base);near(p.rows[0].base,-88500);
});
test('nessun incentivo: la colonna fiscale e il VAN incentivato sono assenti', () => {
 const p=project({...example,tax:null});assert.equal(p.tax,null);assert.equal(p.paybackTax,null);assert.equal(p.npvTax,null);
});
test('risparmio nullo, tariffa zero: nessun falso payback', () => {
 for(const change of [{savingPercent:0},{price:0}]){
  const p=project({...example,...change,tax:null});assert.equal(p.paybackBase,null);assert.ok(p.rows[20].base<0);
 }
});
test('rifiuta input non finiti, negativi, coefficienti nulli e basi oltre investimento', () => {
 for(const change of [{investment:-1},{price:NaN},{savingPercent:101},{horizon:7},{discountRate:Infinity},{tax:{...example.tax,eligible:80000}},{tax:{...example.tax,coefficient:0}}]) assert.throws(()=>project({...example,...change}),RangeError);
});
test('venti anni: 21 righe, saldo cumulato uguale alla somma esatta dei flussi', () => {
 const p=project(example);assert.equal(p.rows.length,21);
 near(p.rows.reduce((s,r)=>s+r.net,0),p.rows[20].base);
 near(p.rows.reduce((s,r)=>s+r.net+r.tax,0),p.rows[20].withTax);
});

test('modello 20% a FP 1: FP 0,7 → 0,99 dà 16,8936%, con denominatore sul prelievo reale',()=>{
 near(estimateSaving(.7),16.89361537846387);
 assert.ok(Math.abs(estimateSaving(.7)-10)>6);
 const p=compareProjects({...example,tax:null},.7,'PRO');
 near(p.model.energy,103051.05380862961);near(p.model.gross,30915.316142588883);
 near(p.reference.energy,85400);near(p.reference.gross,25620);
 assert.equal(p.model.paybackBase,3);assert.equal(p.reference.paybackBase,4);
});
test('riferimenti fissi per linea, anche se la stima FP è più bassa',()=>{
 for(const line of ['Lite','Industry','PRO']){
  const p=compareProjects({...example,tax:null},.98,line);
  assert.equal(p.referencePercent,line==='PRO'?14:10);
  assert.ok(p.savingPercent<p.referencePercent);
 }
});
test('FP già all’obiettivo o superiore: zero risparmio attribuito, senza penalizzazione artificiale',()=>{
 for(const f of [.99,1])near(estimateSaving(f),0);
 const p=compareProjects({...example,tax:null},1,'PRO');assert.equal(p.model.paybackBase,null);assert.equal(p.model.gross,0);
});
test('FP non fisici o assenti sono rifiutati, valori molto bassi restano finiti e limitati',()=>{
 for(const f of [0,-.1,1.01,NaN,Infinity,null,undefined])assert.throws(()=>estimateSaving(f),RangeError);
 for(const f of [Number.MIN_VALUE,.0001,.1,.5,.7,.98])assert.ok(Number.isFinite(estimateSaving(f))&&estimateSaving(f)>=0&&estimateSaving(f)<=100);
 assert.throws(()=>compareProjects(example,.7,'Unknown'),RangeError);
});
test('i due piani condividono costi, durata e incentivo senza duplicare agevolazioni',()=>{
 for(const horizon of [5,10,20]){
  const p=compareProjects({...example,horizon},.7,'PRO');
  assert.equal(p.model.rows.length,horizon+1);assert.equal(p.reference.rows.length,horizon+1);
  near(p.model.rows[0].base,p.reference.rows[0].base);
  near(p.model.tax.inHorizon,p.reference.tax.inHorizon);
  for(let y=1;y<=horizon;y++)near(p.model.rows[y].costs,p.reference.rows[y].costs);
 }
 const off=compareProjects({...example,tax:null},.7,'PRO');
 assert.equal(off.model.tax,null);assert.equal(off.reference.tax,null);assert.equal(off.model.paybackTax,null);assert.equal(off.reference.npvTax,null);
});

test('TIR noto, VAN nullo al TIR e profittevolezza coerente con il tasso',()=>{
 near(internalRate([-100,110]),.1);near(netPresentValue([-100,110],.1),0);
 const p=project({...example,tax:null});near(netPresentValue(p.rows.map(r=>r.net),p.irrBase),0);
 assert.equal(profitability(p).code,'favourable');
 const expensive=project({...example,tax:null,discountRate:90});assert.equal(profitability(expensive).code,'unfavourable');
 const equality=project({...example,tax:null,discountRate:p.irrBase*100});assert.equal(profitability(equality).code,'balanced');
});
test('TIR negativo, assente e flussi non convenzionali gestiti esplicitamente',()=>{
 near(internalRate([-100,50]),-.5);
 assert.equal(internalRate([-100,0,0]),null);assert.equal(internalRate([0,100]),null);
 assert.equal(internalRate([-100,150,-20]),null);
 assert.throws(()=>internalRate([NaN,100]),RangeError);
});
test('variazione annua nominale: prezzo iniziale invariato e stesso andamento nei due scenari',()=>{
 const p=compareProjects({...example,energyGrowth:-5},.7,'PRO');
 near(p.model.rows[1].price,.3);near(p.model.rows[2].price,.285);
 near(p.model.rows[20].price,.3*.95**19);
 near(p.model.rows[2].gross/p.model.rows[1].gross,.95);
 near(p.reference.rows[2].gross/p.reference.rows[1].gross,.95);
 assert.ok(p.model.npvBase<compareProjects(example,.7,'PRO').model.npvBase);
 near(parseDecimal('-2,5',true),-2.5);assert.equal(parseDecimal('-2,5'),null);
 assert.throws(()=>project({...example,energyGrowth:-100}),RangeError);
});
test('trasporto da quotare incluso nella base solo con attribuzione non ambigua',()=>{
 const rows=[{key:'ant',cents:7700000},{key:'cloud',cents:0},{key:'transport',cents:null}];
 assert.equal(suggestedEligible(rows),null);near(suggestedEligible(rows,3000),80000);
 assert.equal(suggestedEligible([...rows,{key:'cabinet',cents:null}],3000),null);
});
