const test=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const sheets=require('../datasheets.js');
const catalogue=require('../catalogue.js');
const {PDFDocument}=require('../vendor/pdf-lib.min.js');
test('29 schede identificate: tagli Lite e Industry completi, PRO solo quattro tagli forniti',()=>{
 assert.equal(sheets.entries.length,29);
 assert.equal(new Set(sheets.entries.map(e=>e.key)).size,29);
 for(const line of ['Lite','Industry'])assert.deepEqual(sheets.entries.filter(e=>e.line===line).map(e=>e.power),catalogue.products.filter(p=>p.line===line).map(p=>p.power).sort((a,b)=>a-b));
 assert.deepEqual(sheets.entries.filter(e=>e.line==='PRO').map(e=>e.power),[150,200,300,400]);
});
test('Non sostituisce una scheda PRO mancante con quella Industry della stessa potenza',async()=>{
 assert.equal(sheets.get('PRO',500),null);assert.ok(sheets.get('Industry',500));assert.equal(await sheets.load('PRO',500),null);
 assert.equal(sheets.get('Lite',150),null);assert.equal(sheets.get('PRO',15),null);
});
test('Tutte le schede mantengono i byte originali e sono PDF leggibili di una pagina',async()=>{
 for(const entry of sheets.entries){
  const loaded=await sheets.load(entry.line,entry.power);
  assert.equal(crypto.createHash('sha256').update(loaded.bytes).digest('hex'),entry.sha256,entry.key);
  assert.equal((await PDFDocument.load(loaded.bytes)).getPageCount(),entry.pages,entry.key);
  assert.equal(entry.pages,1);
 }
});
