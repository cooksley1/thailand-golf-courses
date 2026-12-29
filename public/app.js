'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const baht=n=>n==null?'-':'฿'+Math.round(n).toLocaleString('en-AU');
let DATA={courses:[]}, shown=30, deferredInstall=null;
const golfers=()=>+($('#golfers')?.value||1);
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){localStorage.setItem(k,JSON.stringify(v))}};
let favs=store.get('favs',{}), queue=store.get('queue',[]);
function total(c,weekend){const base=weekend?c.priceHigh:c.priceLow; if(base==null)return null;
 return base+(c.allInclusive?0:(c.caddieFee||0)+(c.cartFee||0))+500} // + typical caddie tip
function band(t){return t==null?'#9ca3af':t<1500?'#22c55e':t<=2000?'#eab308':t<=2500?'#f97316':'#ef4444'}
let slopeRank={};
function prep(){const s=DATA.courses.filter(c=>c.slope).sort((a,b)=>b.slope-a.slope);s.forEach((c,i)=>slopeRank[c.id]=i+1);slopeRank._n=s.length}
function diffLabel(c){if(!c.slope)return'Unknown';return c.slope>=135?'Very hard':c.slope>=128?'Challenging':c.slope>=120?'Moderate':c.slope>=113?'Friendly':'Easy'}
function foreignerLabel(c){return c.foreignerAccess==='confirmed'?'Foreigners confirmed':c.foreignerAccess==='thai_only'?'Thai nationals only':c.foreignerAccess==='no'?'No visitor access':'Foreigner access not confirmed'}
function seniorDeal(c){const t=String(c.senior||'').trim();return !!t&&!/^(no|none)\b/i.test(t)&&/(senior|50 years|55\+|60\+|resident)/i.test(t)&&!/(does not qualify|not eligible|not yet|do not assume)/i.test(t)}
function valueScore(c){const t=total(c);return t==null||c.offpeak==null?null:t+c.offpeak*10} // baht + 10 baht per travel minute: cheap but hours away does not win
function filtered(){const q=$('#q').value.toLowerCase(),reg=$('#region').value,acc=$('#access').value;
 let list=DATA.courses.filter(c=>{
  if(acc==='playable'&&(!c.playable||c.foreignerAccess==='thai_only'||c.foreignerAccess==='no'))return false;
  if(acc==='confirmed'&&c.foreignerAccess!=='confirmed')return false;
  if(acc==='unknown'&&c.foreignerAccess!=='unknown')return false;
  if($('#foreignerOnly').checked&&c.foreignerAccess!=='confirmed')return false;
  if(reg&&c.region!==reg)return false;
  if(q&&!(c.name+' '+c.region+' '+(c.province||'')).toLowerCase().includes(q))return false;
  const mc=+$('#maxcost').value; if(mc&&(total(c)==null||total(c)>mc))return false;
  const ms=+$('#minslope').value,mr=+$('#minrating').value,unk=$('#inclUnknown').checked;
  if(ms&&!(c.slope>=ms||(unk&&!c.slope)))return false;
  if(mr&&!(c.rating>=mr||(unk&&!c.rating)))return false;
  const mt=+$('#maxtravel').value; if(mt&&(c.offpeak==null||c.offpeak>mt))return false;
  if($('#night').checked&&!c.nightGolf)return false;
  if($('#walkOnly').checked&&!c.walkable)return false;
  if($('#practiceOnly').checked&&!c.practiceRange)return false;
  if($('#seniorOnly').checked&&!seniorDeal(c))return false;
  if($('#favOnly').checked&&!favs[c.id])return false;
  return true});
 const metrics={value:c=>valueScore(c),cost:c=>total(c),weekendCost:c=>total(c,true),km:c=>c.km,time:c=>c.offpeak,ease:c=>c.offpeak,difficulty:c=>c.slope,easiest:c=>c.slope,rating:c=>c.rating,par:c=>c.par,holes:c=>c.holes,length:c=>c.lengthYards,senior:c=>seniorDeal(c)?0:1,name:c=>c.name};
 const dirs={value:1,cost:1,weekendCost:1,km:1,time:1,ease:1,difficulty:-1,easiest:1,rating:-1,par:-1,holes:-1,length:-1,senior:1,name:1};
 const keys=[$('#sort1').value,$('#sort2').value,$('#sort3').value].filter(Boolean);
 list.sort((a,b)=>{for(const k of keys){const x=metrics[k](a),y=metrics[k](b);
   if(x==null&&y==null)continue; if(x==null)return 1; if(y==null)return -1;
   const d=(typeof x==='string'?x.localeCompare(y):x-y)*dirs[k]; if(d)return d}
  return a.name.localeCompare(b.name)});
 return list}
const photoUrl=c=>/^https?:\/\//.test(c.photo||'')?c.photo:null;
let cmp=[];
function card(c){const t=total(c),tw=total(c,true),n=golfers(),sd=seniorDeal(c);
 const img=photoUrl(c)?`<img loading="lazy" src="${esc(photoUrl(c))}" alt="${esc(c.name)}" onerror="this.outerHTML='<span class=nophoto>Photo unavailable offline</span>'">`:'<span class="nophoto">Photo checked, not found</span>';
 return `<article class="card" data-id="${c.id}">
 <button class="open" onclick="detail(${c.id})" aria-label="Open ${esc(c.name)} details">${img}
 <span class="nm">${esc(c.name)}</span><span class="sub">${esc(c.province||c.region)} · ${esc(c.region)} · ${foreignerLabel(c)}</span>
 <span class="facts">
 <span><b><i class="dot" style="background:${band(t)}"></i>${t==null?'No price':baht(t)}</b>${n>1?'per golfer weekday':'solo total weekday'} · wkend ${baht(tw)}</span>
 <span><b>${c.km!=null?c.km+' km':'Distance ?'}</b>${c.offpeak!=null?c.offpeak+' min off-peak':'travel unknown'}${c.peak!=null?' · '+c.peak+' peak':''}</span>
 <span><b>Par ${c.par??'?'}</b>${c.holes??'?'} holes${c.lengthYards?' · '+c.lengthYards.toLocaleString()+' yd':''}</span>
 <span><b>${diffLabel(c)}</b>${c.slope?'slope '+c.slope+' · #'+slopeRank[c.id]+'/'+slopeRank._n:'slope unknown'}</span>
 <span><b>Rating ${c.rating??'?'}</b>${c.rating?'course rating':'rating unknown'}</span>
 <span><b>${sd?'Senior deal':'No senior deal'}</b>${sd?'55+ / resident, check proof':'none verified'}</span>
 </span>
 <span class="sub">${c.foreignerAccess==='confirmed'?'✓ Foreigners can play':c.foreignerAccess==='thai_only'?'✕ Thai nationals only, do not travel':c.foreignerAccess==='no'?'✕ No visitor access':'? Foreigner access not confirmed, phone first'}${c.nightGolf?' · Night golf':''}${c.cartMandatory?' · Cart compulsory':c.walkable?' · Walkable':''}${c.practiceRange?' · Practice range':''}</span></button>
 ${photoUrl(c)&&c.photoCredit?`<div class="photocredit">Photo: ${esc(c.photoCredit)}</div>`:''}
 <div class="row"><button onclick="toggleFav(${c.id},this)">${favs[c.id]?'★ Saved':'☆ Save'}</button><button aria-pressed="${cmp.includes(c.id)}" onclick="toggleCmp(${c.id})">${cmp.includes(c.id)?'✓ Comparing':'Compare'}</button></div></article>`}
function render(){const list=filtered();$('#count').textContent=list.length+(list.length===1?' course':' courses');syncUI();
 $('#list').innerHTML=list.slice(0,shown).map(card).join('')||'<p class="note">No courses match. Loosen filters or show all.</p>';
 $('#moreCourses').hidden=list.length<=shown; renderMap(list)}
let mapMode='filtered', mapZoom=null, mapBounds=null;
// Simplified Thailand outline [lng,lat], drawn offline as SVG, no tiles.
const THAI=[[98.0,20.4],[98.9,20.4],[99.9,20.2],[100.8,20.0],[101.0,19.4],[101.6,18.4],[102.1,18.0],[102.6,17.9],[103.4,18.2],[104.0,17.9],[104.8,17.4],[105.2,16.9],[105.6,16.2],[105.3,15.4],[104.9,14.6],[104.6,14.0],[103.6,13.9],[102.9,13.6],[102.3,12.8],[101.9,12.6],[101.4,12.7],[101.0,13.0],[100.9,13.5],[100.6,13.5],[100.0,13.4],[99.9,12.9],[99.9,12.2],[99.9,11.3],[99.7,10.5],[99.2,9.8],[99.9,9.2],[100.4,8.6],[100.9,7.9],[101.4,7.0],[101.9,6.4],[101.6,5.9],[100.9,6.0],[100.4,6.6],[100.0,7.3],[99.7,7.9],[99.0,8.3],[98.6,8.8],[98.4,9.6],[98.6,10.4],[98.6,11.2],[98.9,12.0],[99.0,13.0],[98.7,13.9],[98.4,14.8],[98.1,15.6],[97.8,16.4],[97.9,17.3],[97.6,18.1],[97.9,18.9],[98.0,19.7]];
const CITIES=[['Chiang Mai',18.79,98.98],['Chiang Rai',19.91,99.83],['Khon Kaen',16.43,102.83],['Udon Thani',17.41,102.79],['Nakhon Ratchasima',14.98,102.10],['Bangkok',13.76,100.50],['Pattaya',12.92,100.88],['Hua Hin',12.57,99.96],['Kanchanaburi',14.02,99.53],['Surat Thani',9.14,99.33],['Phuket',7.88,98.39],['Krabi',8.09,98.91],['Hat Yai',7.01,100.47],['Ubon Ratchathani',15.24,104.86]];
function renderMap(list){const pts=list.filter(c=>c.lat&&c.lng), un=list.filter(c=>!(c.lat&&c.lng));
 $('#unmapped').innerHTML=un.length?`<p class="note">${un.length} shown course(s) have no verified coordinates yet, so no pin. Tap for detail:</p>`+un.map(c=>`<button onclick="detail(${c.id})">${esc(c.name)}</button>`).join(''):'';
 if(!pts.length){$('#map').innerHTML='<p class="note" style="padding:12px">No mapped courses in this filter.</p>';return}
 let la,lo;
 if(mapZoom){({la,lo}=mapZoom)}
 else if(mapMode==='thai'){la=[5.5,20.7];lo=[97.2,105.8]}
 else{la=[Math.min(...pts.map(c=>c.lat)),Math.max(...pts.map(c=>c.lat))];lo=[Math.min(...pts.map(c=>c.lng)),Math.max(...pts.map(c=>c.lng))];
  const padLa=Math.max(.35,(la[1]-la[0])*.18),padLo=Math.max(.35,(lo[1]-lo[0])*.18);
  la=[la[0]-padLa,la[1]+padLa];lo=[lo[0]-padLo,lo[1]+padLo]}
 mapBounds={la,lo};
 const X=lng=>(lng-lo[0])/(lo[1]-lo[0])*100, Y=lat=>(1-(lat-la[0])/(la[1]-la[0]))*100;
 const vis=pts.filter(c=>c.lat>=la[0]&&c.lat<=la[1]&&c.lng>=lo[0]&&c.lng<=lo[1]);
 const outline=THAI.map(([lng,lat])=>X(lng).toFixed(1)+','+Y(lat).toFixed(1)).join(' ');
 let grat='';for(let g=Math.ceil(lo[0]);g<=lo[1];g++)grat+=`<line x1="${X(g)}" y1="0" x2="${X(g)}" y2="100" stroke="#ffffff14"/><text x="${X(g)+.4}" y="3.5" fill="#8fa89a" font-size="2.6">${g}°E</text>`;
 for(let g=Math.ceil(la[0]);g<=la[1];g++)grat+=`<line x1="0" y1="${Y(g)}" x2="100" y2="${Y(g)}" stroke="#ffffff14"/><text x=".6" y="${Y(g)-.6}" fill="#8fa89a" font-size="2.6">${g}°N</text>`;
 const labels=CITIES.filter(([,lat,lng])=>lat>la[0]&&lat<la[1]&&lng>lo[0]&&lng<lo[1])
  .map(([n,lat,lng])=>`<span class="citylabel" style="left:${X(lng)}%;top:${Y(lat)}%">• ${n}</span>`).join('');
 // cluster when crowded, nudge overlaps when few
 let pins='';
 if(vis.length>45){const cells={};vis.forEach(c=>{const k=Math.round(X(c.lng)/7)+':'+Math.round(Y(c.lat)/7);(cells[k]=cells[k]||[]).push(c)});
  pins=Object.values(cells).map(g=>{const x=g.reduce((a,c)=>a+X(c.lng),0)/g.length,y=g.reduce((a,c)=>a+Y(c.lat),0)/g.length;
   if(g.length===1){const c=g[0];return `<button class="pin" title="${esc(c.name)} ${baht(total(c))}" aria-label="${esc(c.name)}" style="left:${x}%;top:${y}%;background:${band(total(c))}" onclick="detail(${c.id})"></button>`}
   const gla=[Math.min(...g.map(c=>c.lat))-.12,Math.max(...g.map(c=>c.lat))+.12],glo=[Math.min(...g.map(c=>c.lng))-.12,Math.max(...g.map(c=>c.lng))+.12];
   return `<button class="pin cluster" aria-label="${g.length} courses, tap to zoom" title="${g.length} courses, tap to zoom" style="left:${x}%;top:${y}%;background:#e7f2ea" onclick="zoomMap(${gla[0]},${gla[1]},${glo[0]},${glo[1]})">${g.length}</button>`}).join('')}
 else{const placed=[];pins=vis.map(c=>{let x=X(c.lng),y=Y(c.lat),tries=0;
   while(placed.some(([px,py])=>Math.abs(px-x)<4.5&&Math.abs(py-y)<4.5)&&tries<12){const a=tries*2.4;x+=Math.cos(a)*2.2;y+=Math.sin(a)*2.2;tries++}
   placed.push([x,y]);
   return `<button class="pin" title="${esc(c.name)} ${baht(total(c))}" aria-label="${esc(c.name)}" style="left:${Math.min(98,Math.max(2,x))}%;top:${Math.min(97,Math.max(3,y))}%;background:${band(total(c))}" onclick="detail(${c.id})"></button>`}).join('')}
 const home=(13.715>la[0]&&13.715<la[1]&&100.595>lo[0]&&100.595<lo[1])?`<span class="home" title="Phra Khanong" style="left:${X(100.595)}%;top:${Y(13.715)}%">⌂</span>`:'';
 $('#map').innerHTML=`<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="100" fill="#0d2018"/><polygon points="${outline}" fill="#1c3a2a" stroke="#4ade8066" stroke-width=".35"/>${grat}</svg>`+labels+pins+home}
window.zoomMap=(a,b,c,d)=>{mapZoom={la:[a,b],lo:[c,d]};render()};
$('#mapFitFiltered').onclick=()=>{mapMode='filtered';mapZoom=null;$('#mapFitFiltered').classList.add('on');$('#mapFitThai').classList.remove('on');render()};
$('#mapFitThai').onclick=()=>{mapMode='thai';mapZoom=null;$('#mapFitThai').classList.add('on');$('#mapFitFiltered').classList.remove('on');render()};
window.toggleFav=(id,btn)=>{favs[id]=!favs[id];if(!favs[id])delete favs[id];store.set('favs',favs);btn.textContent=favs[id]?'★ Saved':'☆ Save';if($('#favOnly').checked)render()};
function kv(label,val){return `<div class="kv"><b>${label}</b>${val?esc(val):'Checked, not found'}</div>`}
const FARANG_GUIDES=[[/katathong/i,'https://faranggolf.com/guide/katathong-golf-resort-and-spa-review'],
[/royal bang pa/i,'https://faranggolf.com/guide/royal-bang-pa-in-golf-club-review'],
[/alpine/i,'https://faranggolf.com/guide/alpine-golf-club-review'],
[/laem chabang/i,'https://faranggolf.com/guide/laem-chabang-international-country-club-review'],
[/nikanti/i,'https://faranggolf.com/guide/nikanti-golf-club-review']];
window.detail=id=>{const c=DATA.courses.find(x=>x.id===id);if(!c)return;const t=total(c);
 let nf={};try{nf=JSON.parse(c.notFound||'{}')}catch{}
 $('#detail').innerHTML=`<button onclick="document.querySelector('#detail').close()" style="float:right">Close ✕</button>
 <h2>${esc(c.name)}</h2><p class="sub">${esc(c.region)} · ${esc(c.province||'')} · ${foreignerLabel(c)} · checked ${esc(c.lastChecked||'')}</p>
 ${photoUrl(c)?`<img src="${esc(photoUrl(c))}" alt="${esc(c.name)}" style="width:100%;border-radius:12px">${c.photoCredit?`<p class="photocredit">Photo: ${esc(c.photoCredit)}${c.photoSource?' · '+esc(c.photoSource):''}</p>`:''}`:''}
 <div class="grid"><div><b>Distance from Phra Khanong</b>${c.km??'-'} km · ${c.offpeak??'-'} min off-peak · ${c.peak??'-'} peak</div>
 <div><b>Course</b>Par ${c.par??'-'} · ${c.holes??'-'} holes · ${c.lengthYards?.toLocaleString()??'-'} yd · slope ${c.slope??'-'} · rating ${c.rating??'-'}</div>
 <div><b>${golfers()===1?'Solo total weekday':'Weekday per golfer'}</b>${baht(t)} incl. fees${c.allInclusive?' (package)':''} + ฿500 tip${golfers()>1&&t!=null?' · '+baht(t*golfers())+' for '+golfers():''}</div>
 <div><b>${golfers()===1?'Solo total weekend':'Weekend per golfer'}</b>${baht(total(c,true))}</div></div>
 ${kv('Review',c.review)}${(()=>{const g=FARANG_GUIDES.find(([re])=>re.test(c.name));return g?`<p><a href="${g[1]}" target="_blank" rel="noopener">Farang Golf guide review of this course ↗</a> · <a href="https://clubhouse.faranggolf.com/" target="_blank" rel="noopener">Find playing partners in the Farang Golf Clubhouse ↗</a></p>`:''})()}${kv('Foreigner access',foreignerLabel(c)+(c.foreignerNote?': '+c.foreignerNote:'')+(c.foreignerChecked?' (checked '+c.foreignerChecked+')':''))}${kv('Access',c.access)}${kv('Price basis',c.priceBasis)}${kv('Senior / expat (56)',c.senior||c.residentNote)}
 ${kv('Difficulty',c.difficulty)}${kv('Caddie',c.caddyRequired)}<p><a href="https://golfland.asia/login" target="_blank" rel="noopener">Pick your caddie for this course on GolfLand ↗</a></p>
 ${kv('Facilities',c.facilities)}${kv('Policies: dress, handicap, booking',c.policies)}${kv('Transport',c.transportNote)}
 ${kv('Designer / opened',(c.designer||'')+' '+(c.opened||''))}${kv('Signature holes',c.signatureHoles)}${kv('Stay nearby',c.stayNote)}
 <p>${c.website?`<a href="${esc(c.website)}" target="_blank" rel="noopener">Official website</a> · `:''}${c.bookingUrl?`<a href="${esc(c.bookingUrl)}" target="_blank" rel="noopener">Book / tee times</a> · `:''}${c.directoryUrl?`<a href="${esc(c.directoryUrl)}" target="_blank" rel="noopener">Directory</a> · `:''}${c.holeMapUrl?`<a href="${esc(c.holeMapUrl)}" target="_blank" rel="noopener">Hole map</a> · `:''}${c.flyoverUrl?`<a href="${esc(c.flyoverUrl)}" target="_blank" rel="noopener">Flyover</a> · `:''}${c.lat?`<a href="https://www.google.com/maps/search/?api=1&query=${c.lat},${c.lng}" target="_blank" rel="noopener">Directions</a>`:''}${c.phone?' · '+esc(c.phone):''}</p>
 <h3>Layout, hole map and scorecard</h3>
 ${c.layoutNote?kv('Layout',c.layoutNote):''}
 ${c.holeMapUrl&&/\.(png|jpe?g|webp|gif)(\?|$)/i.test(c.holeMapUrl)?`<img class="holemap" loading="lazy" src="${esc(c.holeMapUrl)}" alt="${esc(c.name)} hole map / course layout">`:''}
 <p>${c.holeMapUrl?`<a href="${esc(c.holeMapUrl)}" target="_blank" rel="noopener">Hole map / course layout</a> · `:'Hole map: checked, not found yet · '}${c.flyoverUrl?`<a href="${esc(c.flyoverUrl)}" target="_blank" rel="noopener">Flyover</a> · `:''}${c.lat?`<a href="https://www.google.com/maps/search/?api=1&query=${c.lat},${c.lng}" target="_blank" rel="noopener">Satellite / directions</a>`:''}</p>
 ${c.scorecard?`<div class="scorecard"><b>Scorecard</b><ul>${String(c.scorecard).split(/;\s*/).filter(Boolean).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:'<p class="note">Scorecard: checked, not found yet.</p>'}
 <h3>Live price &amp; availability check</h3>
 <form id="checkForm"><input type="date" name="date" required><input type="time" name="time" value="09:00">
 <label>Golfers <input type="number" name="players" min="1" max="8" value="${golfers()}" aria-label="Players, default solo golfer"></label>
 <select name="golferType"><option value="senior_55">Senior 55+ expat</option><option value="visitor">Visitor</option><option value="resident">Thai resident</option></select>
 <label><input type="checkbox" name="cart" checked> Cart</label><label><input type="checkbox" name="caddy" checked> Caddy</label>
 <button>Check live (no booking)</button></form><div id="checkOut"></div>
 <div class="row"><button id="researchBtn">Research this course again</button></div><div id="researchOut"></div>
 ${Object.keys(nf).length?`<details><summary>Checked, not found (${Object.keys(nf).length} fields)</summary>${Object.entries(nf).map(([k,v])=>kv(k,v)).join('')}</details>`:''}
 ${kv('Sources checked',c.sourcesChecked)}`;
 $('#detail').showModal();
 $('#checkForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.target);
  const payload={courseId:c.id,courseName:c.name,website:c.website,bookingUrl:c.bookingUrl,date:f.get('date'),time:f.get('time'),players:+f.get('players'),golferType:f.get('golferType'),cart:!!f.get('cart'),caddy:!!f.get('caddy'),
   stored:{priceLow:c.priceLow,priceHigh:c.priceHigh,caddieFee:c.caddieFee,cartFee:c.cartFee,allInclusive:c.allInclusive}};
  $('#checkOut').innerHTML='<p class="note">Checking official sources…</p>';
  const r=await apiOrQueue('/api/price-check',payload);
  $('#checkOut').innerHTML=r.queued?'<p>Offline: check queued, will run when you reconnect.</p>':`<p><b>${esc(r.status||'')}</b> ${esc(r.note||'')}</p><p class="note">Checked ${esc(r.checkedAt||'')} · source ${r.sourceUrl?`<a href="${esc(r.sourceUrl)}" target="_blank" rel="noopener">${esc(r.sourceUrl)}</a>`:'stored verified price'} · total ${baht(r.totalPerPlayer)}/player</p>`};
 $('#researchBtn').onclick=async()=>{$('#researchOut').innerHTML='<p class="note">Researching official site and directory…</p>';
  const r=await apiOrQueue('/api/research',{courseId:c.id,courseName:c.name,website:c.website,directoryUrl:c.directoryUrl});
  $('#researchOut').innerHTML=r.queued?'<p>Offline: research queued for sync.</p>':`<p><b>${esc(r.status||'')}</b> ${esc(r.note||'')}</p><pre style="white-space:pre-wrap">${esc(JSON.stringify(r.findings||{},null,1))}</pre>`};
};
// API + offline queue (quota guard: only called on user action / tab open, cached 5 min)
const apiCache={};
async function apiGet(path){const hit=apiCache[path];if(hit&&Date.now()-hit.t<300000)return hit.v;
 const r=await fetch(path);if(!r.ok)throw new Error(r.status);const v=await r.json();apiCache[path]={t:Date.now(),v};return v}
async function apiOrQueue(path,payload){if(!navigator.onLine){queue.push({path,payload,at:Date.now()});store.set('queue',queue);syncStatus();return{queued:true}}
 try{const r=await fetch(path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)});
  if(!r.ok)throw new Error(r.status);return await r.json()}
 catch{queue.push({path,payload,at:Date.now()});store.set('queue',queue);syncStatus();return{queued:true}}}
async function sync(){if(!navigator.onLine||!queue.length){syncStatus();return}
 try{const r=await fetch('/api/sync',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({items:queue})});
  if(r.ok){queue=[];store.set('queue',queue);Object.keys(apiCache).forEach(k=>delete apiCache[k]);loadRounds()}}catch{}
 syncStatus()}
function syncStatus(){$('#syncStatus').textContent=(navigator.onLine?'Online':'Offline, showing cached data')+(queue.length?` · ${queue.length} item(s) queued to sync`:' · all synced');
 $('#net').textContent=navigator.onLine?'Online':'Offline'}
async function loadRounds(){try{const d=await apiGet('/api/rounds');
 $('#rounds').innerHTML=d.rounds.map(r=>`<article class="card"><div class="cb"><h3>${esc(r.course)}</h3><p>${esc(r.date)} ${esc(r.time||'')} · ${esc(r.name)} · ${r.spots} spot(s) open</p><p class="note">${esc(r.note||'')}</p><button onclick="joinRound(${r.id})">Join</button></div></article>`).join('')||'<p class="note">No rounds posted yet.</p>'}
 catch{$('#rounds').innerHTML='<p class="note">Offline: rounds will load when you reconnect. Posting still works, it queues.</p>'}}
window.joinRound=async id=>{await apiOrQueue('/api/rounds/join',{id});delete apiCache['/api/rounds'];loadRounds()};
// wire up
$$('#tabs button').forEach(b=>b.onclick=()=>{$$('#tabs button').forEach(x=>x.classList.toggle('on',x===b));
 ['courses','map','rounds','caddies'].forEach(t=>$('#tab-'+t).hidden=t!==b.dataset.tab);document.body.classList.toggle('mapmode',b.dataset.tab==='map');
 if(b.dataset.tab==='rounds')loadRounds(); if(b.dataset.tab==='map'){const m=$('#more');m.hidden=true;$('#moreBtn').setAttribute('aria-expanded','false');render();setTimeout(()=>$('#tab-map').scrollIntoView({block:'start'}),60)}});
['q','region','access','golfers','sort1','sort2','sort3','maxcost','maxtravel','minslope','minrating','inclUnknown','foreignerOnly','night','seniorOnly','walkOnly','practiceOnly','favOnly']
 .forEach(id=>$('#'+id).addEventListener('input',()=>{shown=30;render()}));
const themeBtn=$('#themeBtn');function paintTheme(){const dark=document.documentElement.dataset.theme!=='light';themeBtn.setAttribute('aria-pressed',String(dark))}paintTheme();
themeBtn.onclick=()=>{const next=document.documentElement.dataset.theme==='light'?'dark':'light';document.documentElement.dataset.theme=next;try{localStorage.setItem('golf-theme',next)}catch{}paintTheme()};
$('#moreBtn').onclick=()=>{const m=$('#more');m.hidden=!m.hidden;$('#moreBtn').setAttribute('aria-expanded',!m.hidden)};
$('#moreCourses').onclick=()=>{shown+=30;render()};
$('#roundForm').onsubmit=async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));f.spots=+f.spots;
 await apiOrQueue('/api/rounds',f);e.target.reset();delete apiCache['/api/rounds'];loadRounds()};
window.addEventListener('online',sync);window.addEventListener('offline',syncStatus);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e});
$('#install').onclick=async()=>{const d=$('#installHelp');if(!d.open)d.showModal();
 $('#installNow').hidden=!deferredInstall;
 const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
 let cached='unknown';try{const keys=await caches.keys();cached=keys.length?('offline cache ready ('+keys.join(', ')+')'):'not cached yet, stay online a few seconds'}catch{}
 $('#installStatus').textContent=(standalone?'Running as installed app. ':'Running in browser. ')+'Course data: '+cached+'. '+(navigator.onLine?'Online now.':'Offline now, showing cached data.')};
$('#installNow').onclick=async()=>{if(!deferredInstall)return;deferredInstall.prompt();
 const r=await deferredInstall.userChoice.catch(()=>null);deferredInstall=null;$('#installNow').hidden=true;
 if(r&&r.outcome==='accepted')$('#installStatus').textContent='Installed. Open the app once online, then test in aeroplane mode.'};
const SORT_OPTIONS=[['value','Best value'],['cost','Cost ↑'],['km','Distance ↑'],['time','Time ↑'],['ease','Easiest'],['weekendCost','Wkend cost ↑'],['difficulty','Difficulty ↓'],['rating','Rating ↓'],['par','Par ↓'],['holes','Holes ↓'],['length','Length ↓'],['senior','Senior deal'],['name','Name A–Z'],['','None']];
['sort1','sort2','sort3'].forEach((id,i)=>{const el=$('#'+id);el.innerHTML=SORT_OPTIONS.map(([v,l])=>`<option value="${v}">${l}</option>`).join('');el.value=['value','cost','km'][i]});
$('#sortReset').onclick=()=>{$('#sort1').value='value';$('#sort2').value='cost';$('#sort3').value='km';shown=30;render()};
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js');
fetch('/data/index.json').then(r=>r.json()).then(async meta=>{const parts=await Promise.all(Array.from({length:meta.chunks},(_,i)=>fetch('/data/courses-'+i+'.json').then(r=>r.json())));const d={...meta,courses:parts.flat()};d.courses.forEach(c=>{const f=(meta.foreigner||{})[c.id];if(f){c.foreignerAccess=f[0];c.foreignerNote=f[1];c.foreignerChecked=f[2]}});DATA=d;prep();
 $('#sub').textContent=`${d.foreignerConfirmed??d.playable} foreigners-confirmed · ${d.foreignerUnknown??0} not confirmed · ${d.count} in database · works offline`;
 [...new Set(d.courses.map(c=>c.region))].sort().forEach(r=>{const o=document.createElement('option');o.value=o.textContent=r;$('#region').append(o)});
 render();sync()}).catch(()=>{$('#sub').textContent='Could not load course data. Reconnect once to cache it for offline use.'});
syncStatus();

function zoomBy(f){if(!mapBounds)return;const{la,lo}=mapBounds,cla=(la[0]+la[1])/2,clo=(lo[0]+lo[1])/2;
 const dla=Math.max(.04,(la[1]-la[0])*f/2),dlo=Math.max(.04,(lo[1]-lo[0])*f/2);
 mapZoom={la:[cla-dla,cla+dla],lo:[clo-dlo,clo+dlo]};render()}
$('#mapZoomIn').onclick=()=>zoomBy(.55);$('#mapZoomOut').onclick=()=>zoomBy(1.8);
(()=>{const el=$('#map');let drag=null;
 el.addEventListener('pointerdown',e=>{if(e.target.closest('.pin'))return;drag={x:e.clientX,y:e.clientY,b:mapBounds}});
 el.addEventListener('pointermove',e=>{if(!drag||!drag.b)return;const r=el.getBoundingClientRect();
  const dlo=-(e.clientX-drag.x)/r.width*(drag.b.lo[1]-drag.b.lo[0]);
  const dla=(e.clientY-drag.y)/r.height*(drag.b.la[1]-drag.b.la[0]);
  if(Math.abs(e.clientX-drag.x)+Math.abs(e.clientY-drag.y)>6)
   mapZoom={la:[drag.b.la[0]+dla,drag.b.la[1]+dla],lo:[drag.b.lo[0]+dlo,drag.b.lo[1]+dlo]};});
 el.addEventListener('pointerup',()=>{if(drag&&mapZoom)render();drag=null});
 el.addEventListener('pointercancel',()=>drag=null);})();

// Quick filters, sort presets and compare
const BOXES=['foreignerOnly','maxcost','maxtravel','minslope','minrating','night','seniorOnly','walkOnly','practiceOnly','favOnly'];
const isOn=e=>e.type==='checkbox'?e.checked:!!e.value;
function syncUI(){const n=BOXES.filter(i=>isOn($('#'+i))).length+($('#region').value?1:0)+($('#access').value!=='playable'?1:0);
 $('#moreBtn').textContent=n?`Filters (${n})`:'Filters';$('#clear').hidden=!n&&!$('#q').value;
 $$('.quick button').forEach(b=>{const e=$('#'+b.dataset.q);b.setAttribute('aria-pressed',b.dataset.v?e.value===b.dataset.v:e.checked)});
 const s=[1,2,3].map(i=>$('#sort'+i).value).join();const p=$('#preset');p.value=[...p.options].some(o=>o.value===s)?s:'';
 $('#cmpbar').hidden=!cmp.length;$('#cmpbar span').textContent=cmp.length+' of 3 picked';$('#cmpGo').disabled=cmp.length<2}
$$('.quick button').forEach(b=>b.onclick=()=>{const e=$('#'+b.dataset.q);if(b.dataset.v)e.value=e.value===b.dataset.v?'':b.dataset.v;else e.checked=!e.checked;shown=30;render()});
$('#preset').onchange=e=>{e.target.value.split(',').forEach((v,i)=>$('#sort'+(i+1)).value=v);shown=30;render()};
$('#clear').onclick=()=>{BOXES.forEach(i=>{const e=$('#'+i);if(e.type==='checkbox')e.checked=false;else e.value=''});$('#q').value=$('#region').value='';$('#access').value='playable';shown=30;render()};
window.toggleCmp=id=>{cmp=cmp.includes(id)?cmp.filter(x=>x!==id):cmp.length<3?[...cmp,id]:cmp;render()};
$('#cmpX').onclick=()=>{cmp=[];render()};
$('#cmpGo').onclick=()=>{const cs=cmp.map(id=>DATA.courses.find(c=>c.id===id));
 const rows=[['Weekday solo total',c=>baht(total(c))],['Weekend solo total',c=>baht(total(c,true))],['Distance',c=>c.km!=null?c.km+' km':'-'],['Travel / peak',c=>(c.offpeak??'-')+' / '+(c.peak??'-')+' min'],['Par / holes',c=>(c.par??'-')+' / '+(c.holes??'-')],['Length',c=>c.lengthYards?c.lengthYards.toLocaleString()+' yd':'-'],['Difficulty',c=>diffLabel(c)+(c.slope?' · slope '+c.slope+' · #'+slopeRank[c.id]+'/'+slopeRank._n:'')],['Rating',c=>c.rating??'-'],['Foreigner access',c=>foreignerLabel(c)],['Senior deal',c=>seniorDeal(c)?'Yes, check proof':'None verified'],['Walkable',c=>c.walkable?'Yes':'-']];
 $('#detail').innerHTML=`<button onclick="document.querySelector('#detail').close()">Close ✕</button><h2>Compare</h2><table class="cmp"><tr><th></th>${cs.map(c=>`<th>${esc(c.name)}</th>`).join('')}</tr>${rows.map(([l,f])=>`<tr><th>${l}</th>${cs.map(c=>`<td>${esc(f(c))}</td>`).join('')}</tr>`).join('')}</table>`;
 $('#detail').showModal()};
