const test=require('node:test');
const assert=require('node:assert/strict');
const {PDFDocument}=require('../vendor/pdf-lib.min.js');
const {create}=require('../summary-report.js');
const {calculate}=require('../calculator.js');
const catalogue=require('../catalogue.js');
test('PDF riepilogo: ogni modello produce un documento autonomo, anche con voci da quotare',async()=>{
 for(const product of catalogue.products){
  const result=calculate({power:product.power,pro:product.line==='PRO',meter:true,cabinet:'IP65',years:5},catalogue);
  const doc=await PDFDocument.load(await create(result,{cabinet:'IP65',years:5,date:'28/11/2026'}));
  assert.equal(doc.getPageCount(),1);
  assert.equal(doc.getTitle(),`Riepilogo ANT ${result.line} ${result.power} kVA`);
  assert.equal(doc.getAuthor(),'Brainergy');
 }
});

test('Riepilogo cliente con dimensionamento completo MT, BT e voci non quotate resta su una pagina',async()=>{
 for(const power of [15,400,4000]){
  const result=calculate({power,pro:power>=150,meter:true,cabinet:'IP65',years:5},catalogue);
  const options={client:'Cliente dimostrativo srl',cabinet:'IP65',years:5,sizing:{supply:power===15?'BT':'MT',committed:200,transformer:630,pv:true,pvPower:150,breaker:1000,factor:.8}};
  assert.equal((await PDFDocument.load(await create(result,options))).getPageCount(),1);
 }
});
