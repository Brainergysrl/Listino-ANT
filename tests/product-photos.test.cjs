const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const photos=require('../product-photos');
test('Foto PDF identiche a quelle web: Lite/Industry condivise, PRO dedicata',()=>{
 for(const [line,file] of [['Lite','ant-standard.png'],['Industry','ant-standard.png'],['PRO','ant-pro.png']])assert.deepEqual(Buffer.from(photos.forLine(line),'base64'),fs.readFileSync(path.join(__dirname,'../assets',file)));
 assert.notEqual(photos.forLine('PRO'),photos.forLine('Lite'));
});
