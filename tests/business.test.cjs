const test = require('node:test');
const assert = require('node:assert/strict');
const { suggestedEligible, parseDecimal, extraDeduction, taxSchedule, project } = require('../business-math.js');
const calculator = require('../calculator.js');
const catalogue = require('../catalogue.js');
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-6, `${a} ≠ ${b}`);
const example = { investment: 78500, consumption: 610000, price: .30, savingPercent: 14, maintenance: 0, horizon: 20, discountRate: 0,
  tax: { eligible: 77000, prior: 0, taxRate: 24, coefficient: 20, startYear: 1 } };
test('input italiano: vuoti, separatori ambigui e testo non diventano zero', () => {
 assert.equal(parseDecimal(''), null); assert.equal(parseDecimal('0'),0);assert.equal(parseDecimal('0,30'),.3);
 for (const value of ['610.000,50','1e4','-1','Infinity','abc','0,']) assert.equal(parseDecimal(value),null);
});
test('caso reale PRO 400: prezzo, energia, incentivo e saldo ventennale', () => {
 const config = calculator.calculate({power:400,pro:true,meter:false,cabinet:'IP21',years:1},catalogue);
 assert.equal(config.total,7850000);assert.equal(config.product.base,7700000);
 const p = project(example); near(p.energy,85400);near(p.gross,25620);near(p.tax.benefit,33264);
 assert.equal(p.paybackBase,4);assert.equal(p.paybackTax,3);near(p.rows[20].base,433900);near(p.rows[20].withTax,467164);
});
test('la maggiorazione si applica a scaglioni, non al costo intero al tasso marginale', () => {
 near(extraDeduction(3000000),5000000);near(extraDeduction(100000,2450000),140000);
 near(extraDeduction(200000,9900000),150000);near(extraDeduction(200000,19900000),50000);
 near(extraDeduction(77000,20000000),0);
});
test('180% aggiuntivo con aliquota 24% dà 43,2%, senza deduzione ordinaria duplicata', () => {
 near(taxSchedule(example.tax).benefit,77000*.432);
});
test('coefficiente 20%: prima e ultima quota dimezzate, nessun anticipo anno zero', () => {
 const p=taxSchedule(example.tax);assert.equal(p.annual[0],0);near(p.annual[1],3326.4);
 near(p.annual[2],6652.8);near(p.annual[6],3326.4);near(p.annual[7],0);near(p.inHorizon,33264);near(p.remaining,0);
});
test('decorrenza posticipata e coefficienti lenti: beneficio oltre orizzonte separato', () => {
 const p=taxSchedule({...example.tax,coefficient:5,startYear:3});near(p.annual[1],0);near(p.annual[2],0);near(p.annual[3],831.6);
 assert.ok(p.remaining>0);near(p.remaining+p.inHorizon,p.benefit);
});
test('cloud solo anticipato: primo anno gratuito, nessun rinnovo e base ANT + cloud', () => {
 for(const years of [1,2,5]) {
  const config=calculator.calculate({power:400,pro:true,meter:false,cabinet:'IP21',years},catalogue);
  const cloud=(years-1)*1500;
  near(config.total/100,78500+cloud);near(suggestedEligible(config.rows),77000+cloud);
  const p=project({...example,investment:config.total/100,tax:{...example.tax,eligible:suggestedEligible(config.rows)}});
  for(const row of p.rows.slice(1)) near(row.costs,0);
  near(p.rows[20].base,433900-cloud);near(p.tax.benefit,(77000+cloud)*.432);
 }
});
test('base fiscale automatica esclude trasporto e costi ignoti, senza inventare ANT',()=>{
 assert.equal(suggestedEligible([{key:'ant',cents:null},{key:'cloud',cents:0}]),null);
 near(suggestedEligible([{key:'ant',cents:7700000},{key:'cloud',cents:150000},{key:'transport',cents:150000}]),78500);
});
test('orizzonti 5, 10 e 20: righe, saldi e beneficio entro il periodo scelto',()=>{
 for(const horizon of [5,10,20]){
  const p=project({...example,horizon});assert.equal(p.rows.length,horizon+1);assert.equal(p.horizon,horizon);
  near(p.rows[horizon].base,25620*horizon-78500);
  near(p.tax.inHorizon+p.tax.remaining,p.tax.benefit);
 }
 const five=project({...example,horizon:5});near(five.tax.inHorizon,29937.6);near(five.tax.remaining,3326.4);
 const low=project({...example,horizon:5,savingPercent:1,tax:null});assert.equal(low.paybackBase,null);
});
test('installazione, gestione e VAN peggiorano il rendimento in modo coerente', () => {
 const base=project(example);const p=project({...example,investment:88500,maintenance:2000,discountRate:5});
 near(p.rows[20].base,base.rows[20].base-50000);assert.ok(p.npvBase<p.rows[20].base);near(p.rows[0].base,-88500);
});
test('nessun incentivo: la colonna fiscale e il VAN incentivato sono assenti', () => {
 const p=project({...example,tax:null});assert.equal(p.tax,null);assert.equal(p.paybackTax,null);assert.equal(p.npvTax,null);
});
test('risparmio nullo, tariffa zero o costi eccessivi: nessun falso payback', () => {
 for(const change of [{savingPercent:0},{price:0},{maintenance:30000}]){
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
