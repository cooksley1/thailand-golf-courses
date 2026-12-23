import fs from 'fs';
const base=new URL('../public/data/',import.meta.url).pathname;
const meta=JSON.parse(fs.readFileSync(base+'index.json'));
let courses=[];for(let i=0;i<meta.chunks;i++)courses=courses.concat(JSON.parse(fs.readFileSync(base+'courses-'+i+'.json')));
const byId=new Map(courses.map(c=>[String(c.id),c]));
let applied={photos:0,holemaps:0};
try{const p=JSON.parse(fs.readFileSync(new URL('./photos.json',import.meta.url)));
 for(const[id,v]of Object.entries(p)){const c=byId.get(String(id));if(c&&v.photo){c.photo=v.photo;c.photoSource=v.photoSource||null;c.photoCredit=v.photoCredit||null;c.photoLicence=v.photoLicence||null;applied.photos++}}}catch(e){console.log('photos merge skipped',e.message)}
try{const h=JSON.parse(fs.readFileSync(new URL('./holemaps.json',import.meta.url)));
 for(const[id,v]of Object.entries(h)){const c=byId.get(String(id));if(!c)continue;let any=false;
  for(const f of['holeMapUrl','flyoverUrl','scorecard','layoutNote'])if(v[f]&&!c[f]){c[f]=v[f];any=true}
  if(any)applied.holemaps++}}catch(e){console.log('holemaps merge skipped',e.message)}
const per=Math.ceil(courses.length/meta.chunks);
for(let i=0;i<meta.chunks;i++)fs.writeFileSync(base+'courses-'+i+'.json',JSON.stringify(courses.slice(i*per,(i+1)*per)));
const has=f=>courses.filter(c=>c[f]&&/^https?:/.test(String(c[f]))).length;
console.log(applied,'photoUrls',has('photo'),'holeMap',has('holeMapUrl'),'flyover',has('flyoverUrl'),
 'scorecard',courses.filter(c=>c.scorecard).length,'layoutNote',courses.filter(c=>c.layoutNote).length,'total',courses.length);
