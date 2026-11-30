const test=require('node:test');
const assert=require('node:assert/strict');
const {PDFDocument}=require('../vendor/pdf-lib.min.js');
const sheets=require('../datasheets.js');
const branding=require('../pdf-branding.js');
test('Intestazione Brainergy: tutte le 29 schede mantengono pagine, formato e originale in memoria',async()=>{
 for(const entry of sheets.entries){
  const sheet=await sheets.load(entry.line,entry.power),before=Uint8Array.from(sheet.bytes);
  const original=await PDFDocument.load(sheet.bytes);
  const result=await PDFDocument.load(await branding.datasheet(sheet));
  assert.equal(result.getPageCount(),original.getPageCount());
  assert.deepEqual(result.getPage(0).getSize(),original.getPage(0).getSize());
  assert.deepEqual(sheet.bytes,before);
 }
});
