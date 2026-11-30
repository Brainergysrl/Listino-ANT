const test=require('node:test');
const assert=require('node:assert/strict');
const M=require('../business-math.js');
const {create}=require('../business-report.js');
const {PDFDocument}=require('../vendor/pdf-lib.min.js');
test('PDF cliente dimostrativo: cinque pagine, metadati e creazione dai medesimi flussi',async()=>{
 const input={investment:78500,consumption:610000,price:.3,energyGrowth:0,horizon:20,discountRate:0,tax:null};
 const comparison=M.compareProjects(input,.7,'PRO');
 comparison.report={...input,client:'Cliente dimostrativo srl',date:'27/11/2026',line:'PRO',power:400,cabinet:'IP21',cloudYears:1,dimensions:[90,120,190],weight:1420,rows:[{label:'ANT PRO 400 kVA',euros:77000},{label:'Trasporto',euros:1500}]};
 const bytes=await create(comparison);const pdf=await PDFDocument.load(bytes);
 assert.equal(pdf.getPageCount(),5);assert.equal(pdf.getTitle(),'Business plan ANT - Cliente dimostrativo srl');assert.ok(bytes.length>10000);
});
test('PDF con agevolazione e prezzo variabile su cinque anni',async()=>{
 const input={investment:84500,consumption:610000,price:.3,energyGrowth:-2,horizon:5,discountRate:0,tax:{eligible:84500,prior:0,taxRate:24,coefficient:20,startYear:1}};
 const c=M.compareProjects(input,.7,'PRO');
 c.report={...input,client:'Cliente dimostrativo srl',date:'27/11/2026',line:'PRO',power:400,cabinet:'IP21',cloudYears:5,dimensions:[90,120,190],weight:1420,rows:[{label:'ANT PRO 400 kVA',euros:77000},{label:'Trasporto',euros:1500},{label:'Cloud 5 anni',euros:6000}]};
 const pdf=await PDFDocument.load(await create(c));assert.equal(pdf.getPageCount(),5);assert.ok(c.model.tax.remaining>0);
});
test('Allegato tecnico: quattro pagine e valore FP nullo esplicito',async()=>{
 const report=require('../technical-report.js');
 for(const factor of [.7,0,1]) {
  const bytes=await report.create({client:'Cliente dimostrativo srl',factor,date:'28/11/2026'});
  const pdf=await PDFDocument.load(bytes);assert.equal(pdf.getPageCount(),4);assert.match(pdf.getTitle(),/Riferimenti tecnici/);
 }
 await assert.rejects(report.create({factor:NaN}));
});
test('PDF unico: allegato opzionale dopo il piano, senza modificare lo scenario',async()=>{
 const input={investment:78500,consumption:610000,price:.3,horizon:20,discountRate:0,tax:null};
 const c=M.compareProjects(input,.7,'PRO');
 c.report={...input,client:'Cliente dimostrativo',date:'28/11/2026',line:'PRO',power:400,cabinet:'IP21',cloudYears:1,rows:[{label:'Configurazione',euros:78500}],includeTechnical:true};
 const original=JSON.stringify(c.model);
 const pdf=await PDFDocument.load(await create(c));assert.equal(pdf.getPageCount(),10);assert.match(pdf.getTitle(),/Business plan/);assert.equal(JSON.stringify(c.model),original);
 c.report.includeTechnical=false;assert.equal((await PDFDocument.load(await create(c))).getPageCount(),5);
});

test('PDF completo PRO senza scheda: nessuna sostituzione con Industry',async()=>{
 const input={investment:90000,consumption:610000,price:.3,horizon:5,discountRate:0,tax:null};
 const c=M.compareProjects(input,.7,'PRO');
 c.report={...input,client:'Cliente dimostrativo',date:'28/11/2026',line:'PRO',power:500,cabinet:'IP21',cloudYears:1,rows:[{label:'Configurazione',euros:90000}],includeTechnical:true};
 assert.equal((await PDFDocument.load(await create(c))).getPageCount(),9);
});

test('PDF completo con iperammortamento: rientro confrontabile su 5, 10 e 20 anni, senza alterare i flussi',async()=>{
 for(const horizon of [5,10,20]){
  const input={investment:78500,consumption:610000,price:.3,horizon,discountRate:horizon===5?0:4,tax:{eligible:78500,prior:0,taxRate:24,coefficient:20,startYear:1}};
  const c=M.compareProjects(input,.7,'PRO');
  c.report={...input,client:'Cliente dimostrativo',date:'30/11/2026',line:'PRO',power:400,cabinet:'IP21',cloudYears:1,rows:[{label:'Configurazione',euros:78500}],includeTechnical:true};
  const before=JSON.stringify(c);
  assert.equal((await PDFDocument.load(await create(c))).getPageCount(),10);
  assert.equal(JSON.stringify(c),before);
 }
});
