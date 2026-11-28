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
