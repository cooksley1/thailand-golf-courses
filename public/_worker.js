// Thailand Golf Courses: Pages advanced-mode worker.
// Static assets (incl. all course data) bypass this worker's API cost via ASSETS.
// Quota guard: API only on user action, D1 rate limits, 6h price-check cache.
const json=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json','cache-control':'no-store'}});
const clean=(s,n)=>String(s??'').trim().slice(0,n);
const MAX_BODY_BYTES=65536,MAX_FETCH_BYTES=400000,MAX_REDIRECTS=3;
const isPlainObject=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
async function hash(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,24)}
async function rateLimit(env,req,bucket,limit){
  const ip=req.headers.get('cf-connecting-ip')||'unknown';
  const key=bucket+':'+await hash(ip)+':'+new Date().toISOString().slice(0,10);
  // Fail closed: if the counter cannot be read or written, refuse the
  // request rather than letting it through unlimited.
  try{await env.DB.prepare('INSERT INTO rate_limits(k,n) VALUES(?,1) ON CONFLICT(k) DO UPDATE SET n=n+1').bind(key).run();
  const r=await env.DB.prepare('SELECT n FROM rate_limits WHERE k=?').bind(key).first();
  return !!r&&r.n<=limit}catch{return false}}
// SSRF guard for user-supplied source URLs. Literal hosts only: DNS names
// that resolve to private addresses cannot be checked from a Worker, so
// redirects are re-validated hop by hop and everything else is locked down
// (https only, default port only, no credentials, no private literals).
function isPrivateHost(hostname){
  let host=String(hostname||'').toLowerCase().replace(/\.$/,'');
  if(!host||host.includes('_')||host.includes('%'))return true;
  if(host.startsWith('[')&&host.endsWith(']')){
    host=host.slice(1,-1);
    // IPv6: allow global unicast 2000::/3 only. That excludes loopback,
    // link-local, unique-local, multicast, IPv4-mapped and NAT64 forms.
    const first=host.split(':')[0];
    if(!first)return true; // starts with :: (unspecified, loopback, mapped)
    const hi=parseInt(first,16);
    if(!(hi>=0x2000&&hi<=0x3fff))return true;
    if(host.startsWith('2001:db8:')||host==='2001:db8::')return true; // documentation
    if(host.startsWith('3fff:'))return true; // documentation
    return false}
  if(host==='localhost'||host.endsWith('.localhost')||host.endsWith('.local')||
     host.endsWith('.internal')||host.endsWith('.home.arpa'))return true;
  const v4=host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if(v4){
    const[a,b,c]=v4.slice(1).map(Number);
    if(a===0||a===10||a===127)return true;
    if(a===100&&b>=64&&b<=127)return true; // CGNAT 100.64.0.0/10
    if(a===169&&b===254)return true; // link-local, incl. cloud metadata
    if(a===172&&b>=16&&b<=31)return true;
    if(a===192&&(b===168||(b===0&&(c===0||c===2))||b===88))return true;
    if(a===198&&(b===18||b===19||(b===51&&c===100)))return true;
    if(a===203&&b===0&&c===113)return true;
    if(a>=224)return true; // multicast and reserved
    return false}
  // Bare single-label names are intranet hosts, never public golf sites.
  if(!host.includes('.'))return true;
  return false}
function safeUrl(u){
  if(typeof u!=='string'||!u||u.length>2048)return null;
  try{const x=new URL(u);
    if(x.protocol!=='https:')return null;
    if(x.username||x.password)return null; // no embedded credentials
    if(x.port)return null; // default 443 only (explicit :443 normalises away)
    if(isPrivateHost(x.hostname))return null;
    x.hash='';return x.href}catch{return null}}
async function readCapped(stream,cap){
  // Read at most cap bytes, then cancel: a hostile or broken source cannot
  // make the worker buffer an unbounded body.
  const reader=stream.getReader();const chunks=[];let total=0;
  try{for(;;){const{done,value}=await reader.read();if(done)break;
    if(total+value.byteLength>cap){
      chunks.push(value.slice(0,cap-total));total=cap;
      await reader.cancel().catch(()=>{});break}
    chunks.push(value);total+=value.byteLength}}
  finally{reader.releaseLock()}
  const buf=new Uint8Array(total);let off=0;
  for(const c of chunks){buf.set(c,off);off+=c.byteLength}
  return buf}
async function fetchText(url){
  const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),8000);
  let current=url;
  try{for(let hop=0;;hop++){
    const r=await fetch(current,{signal:ctl.signal,redirect:'manual',
      headers:{'user-agent':'ThailandGolfCourses/1.0 (+price check, no booking)',
        accept:'text/html,application/xhtml+xml,text/plain'}});
    if([301,302,303,307,308].includes(r.status)){
      const loc=r.headers.get('location');
      await r.body?.cancel().catch(()=>{});
      if(!loc||hop>=MAX_REDIRECTS)return{ok:false,status:r.status,text:''};
      let next=null;try{next=safeUrl(new URL(loc,current).href)}catch{}
      if(!next)return{ok:false,status:r.status,text:''}; // redirect off the allowlist
      current=next;continue}
    if(!r.ok){await r.body?.cancel().catch(()=>{});return{ok:false,status:r.status,text:''}}
    const type=(r.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
    if(!['text/html','application/xhtml+xml','text/plain'].includes(type)){
      await r.body?.cancel().catch(()=>{});return{ok:false,status:r.status,text:''}}
    if(!r.body)return{ok:false,status:r.status,text:''};
    const buf=await readCapped(r.body,MAX_FETCH_BYTES);
    return{ok:true,status:r.status,text:new TextDecoder().decode(buf)}}}
  catch{return{ok:false,status:0,text:''}}finally{clearTimeout(t)}}
function strip(html){return html.replace(/<script[\s\S]*?<\/script>/gi,' ').replace(/<style[\s\S]*?<\/style>/gi,' ')
  .replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ')}
function findPrices(text){const out=[];const re=/(?:฿|THB|baht)\s*([\d,]{3,7})|([\d,]{3,7})\s*(?:฿|THB|baht)/gi;let m;
  while((m=re.exec(text))&&out.length<12){const v=parseInt((m[1]||m[2]).replace(/,/g,''));if(v>=300&&v<=30000)out.push(v)}
  return[...new Set(out)].sort((a,b)=>a-b)}
const num=v=>{const n=Number(v);return Number.isFinite(n)?n:null};
async function priceCheck(env,body){
  const courseId=+body.courseId||0, date=clean(body.date,10);
  const golferType=clean(body.golferType,32)||'visitor';
  const urls=[...new Set([safeUrl(body.bookingUrl),safeUrl(body.website)].filter(Boolean))];
  const s=isPlainObject(body.stored)?body.stored:{};
  const stored={priceLow:num(s.priceLow),priceHigh:num(s.priceHigh),
    caddieFee:num(s.caddieFee),cartFee:num(s.cartFee),allInclusive:!!s.allInclusive};
  // Cache key carries a hash of the exact sources and stored prices used,
  // so one caller cannot poison another caller's cached result by pointing
  // the same course at a different page or different stored figures.
  const sourceHash=await hash(JSON.stringify({urls,stored}));
  const cacheKey=`${courseId}:${date}:${golferType}:${body.cart?1:0}${body.caddy?1:0}`+
    `:${clean(body.time,5)}:${Math.min(8,Math.max(1,+body.players||1))}:${sourceHash}`;
  try{const hit=await env.DB.prepare('SELECT result,created_at FROM price_checks WHERE cache_key=? ORDER BY id DESC LIMIT 1').bind(cacheKey).first();
    if(hit&&Date.now()-Date.parse(hit.created_at)<6*3600e3)return{...JSON.parse(hit.result),cached:true}}catch{}
  let found=[],sourceUrl=null,reachable=false;
  for(const u of urls){const r=await fetchText(u);if(r.ok){reachable=true;const p=findPrices(strip(r.text));
    if(p.length){found=p;sourceUrl=u;break}sourceUrl=sourceUrl||u}}
  const weekend=[0,6].includes(new Date(date+'T12:00:00').getDay());
  const base=weekend?stored.priceHigh:stored.priceLow;
  const total=base==null?null:base+(stored.allInclusive?0:(body.caddy?(stored.caddieFee||0):0)+(body.cart?(stored.cartFee||0):0));
  const result={status:found.length?'Live prices found on official source':reachable?'Official source reachable, no price published online':'Official source unreachable just now',
    note:found.length?`Amounts on the official page: ${found.map(v=>'฿'+v.toLocaleString()).join(', ')}. Confirm which applies to ${golferType} on ${date} ${clean(body.time,5)} for ${Math.min(8,Math.max(1,+body.players||1))} player(s) before booking. Availability is only confirmed on the club tee sheet.`
      :'Using the stored verified price. Availability must be confirmed with the club or booking link. No booking or payment was made.',
    totalPerPlayer:total,foundPrices:found,sourceUrl,checkedAt:new Date().toISOString(),courseId,date};
  try{await env.DB.prepare('INSERT INTO price_checks(cache_key,course_id,result) VALUES(?,?,?)').bind(cacheKey,courseId,JSON.stringify(result)).run()}catch{}
  return result}
async function research(env,body){
  const urls=[...new Set([safeUrl(body.website),safeUrl(body.directoryUrl)].filter(Boolean))];
  const findings={};let ok=0;
  for(const u of urls){const r=await fetchText(u);if(!r.ok){findings[u]='unreachable ('+r.status+')';continue}ok++;
    const t=strip(r.text);const prices=findPrices(t);
    const phone=t.match(/(\+66[\d\s-]{8,14}|0\d{2}[\s-]\d{3}[\s-]\d{4})/)?.[0];
    findings[u]={pricesFound:prices.slice(0,8),phone:phone||'checked, not found',
      mentionsSenior:/senior|55\+/i.test(t),mentionsCaddie:/caddie|caddy/i.test(t),mentionsCart:/cart|buggy/i.test(t)}}
  const result={status:ok?'Research checked live':'Sources unreachable just now',
    note:ok?'Findings below are from the live pages today. Stored verified fields are not overwritten automatically; differences need review.'
           :'Checked, could not reach the sources. Try again later; stored data unchanged.',
    findings,checkedAt:new Date().toISOString(),courseId:+body.courseId||0};
  try{await env.DB.prepare('INSERT INTO research(course_id,result) VALUES(?,?)').bind(result.courseId,JSON.stringify(result)).run()}catch{}
  return result}
const SYNCABLE=new Set(['/api/posts','/api/rounds','/api/rounds/join','/api/price-check','/api/research']);
async function handle(env,req,path,body){
  const db=env.DB;
  if(path==='/api/health')return json({ok:true,service:'thailand-golf',time:new Date().toISOString()});
  if(path==='/api/posts'&&req.method==='GET'){
    const r=await db.prepare('SELECT id,name,title,body,created_at FROM posts ORDER BY id DESC LIMIT 100').all();
    return json({posts:r.results})}
  if(path==='/api/posts'&&req.method==='POST'){
    if(!await rateLimit(env,req,'post',20))return json({error:'Daily post limit reached'},429);
    const name=clean(body.name,40),title=clean(body.title,100),text=clean(body.body,1000);
    if(!name||!title||!text)return json({error:'Name, title and post required'},400);
    await db.prepare('INSERT INTO posts(name,title,body) VALUES(?,?,?)').bind(name,title,text).run();
    return json({ok:true})}
  if(path==='/api/rounds'&&req.method==='GET'){
    const r=await db.prepare("SELECT * FROM rounds WHERE date>=date('now','-1 day') ORDER BY date,id DESC LIMIT 100").all();
    return json({rounds:r.results})}
  if(path==='/api/rounds'&&req.method==='POST'){
    if(!await rateLimit(env,req,'round',20))return json({error:'Daily round limit reached'},429);
    const name=clean(body.name,40),course=clean(body.course,80),date=clean(body.date,10);
    if(!name||!course||!/^\d{4}-\d{2}-\d{2}$/.test(date))return json({error:'Name, course and date required'},400);
    await db.prepare('INSERT INTO rounds(name,course,date,time,spots,note) VALUES(?,?,?,?,?,?)')
      .bind(name,course,date,clean(body.time,5),Math.min(7,Math.max(1,+body.spots||1)),clean(body.note,200)).run();
    return json({ok:true})}
  if(path==='/api/rounds/join'&&req.method==='POST'){
    if(!await rateLimit(env,req,'join',20))return json({error:'Daily join limit reached'},429);
    const id=+body.id||0;
    if(!Number.isInteger(id)||id<=0)return json({error:'Round id required'},400);
    // Only take a spot that is still open, and say so when there is none.
    const r=await db.prepare('UPDATE rounds SET spots=spots-1 WHERE id=? AND spots>0').bind(id).run();
    const changes=r?.meta?.changes??r?.changes??0;
    if(!changes)return json({error:'No spots left for that round'},409);
    return json({ok:true})}
  if(path==='/api/price-check'&&req.method==='POST'){
    if(!await rateLimit(env,req,'check',60))return json({error:'Daily live-check limit reached, stored prices still shown'},429);
    return json(await priceCheck(env,body))}
  if(path==='/api/research'&&req.method==='POST'){
    if(!await rateLimit(env,req,'research',30))return json({error:'Daily research limit reached'},429);
    return json(await research(env,body))}
  if(path==='/api/sync'&&req.method==='POST'){
    if(!Array.isArray(body.items))return json({error:'Items required'},400);
    const items=body.items.slice(0,50);let done=0;const results=[];
    for(const it of items){
      const itemPath=isPlainObject(it)?clean(it.path,64):'';
      // Nested sync (and anything outside the offline-queue allowlist) is
      // rejected, so one request cannot fan out recursively.
      if(!SYNCABLE.has(itemPath)||!isPlainObject(it.payload)){
        results.push({path:itemPath,status:400});continue}
      try{const r=await handle(env,req,itemPath,it.payload);
        results.push({path:itemPath,status:r.status});if(r.status<300)done++}
      catch{results.push({path:itemPath,status:500})}}
    return json({ok:true,synced:done,results})}
  return json({error:'Not found'},404)}
async function readJsonBody(req){
  const declared=Number(req.headers.get('content-length'));
  if(Number.isFinite(declared)&&declared>MAX_BODY_BYTES)
    return{response:json({error:'Request body too large'},413)};
  if(!req.body)return{body:{}};
  let buf;
  try{buf=await readCapped(req.body,MAX_BODY_BYTES+1)}catch{
    return{response:json({error:'Invalid request body'},400)}}
  if(buf.byteLength>MAX_BODY_BYTES)
    return{response:json({error:'Request body too large'},413)};
  const text=new TextDecoder().decode(buf).trim();
  if(!text)return{body:{}};
  let body;try{body=JSON.parse(text)}catch{
    return{response:json({error:'Invalid request body'},400)}}
  if(!isPlainObject(body))return{response:json({error:'Invalid request body'},400)};
  return{body}}
export default{async fetch(req,env){
  const url=new URL(req.url);
  if(url.pathname.startsWith('/api/')){
    let body={};
    if(req.method==='POST'){
      const parsed=await readJsonBody(req);
      if(parsed.response)return parsed.response;
      body=parsed.body}
    try{return await handle(env,req,url.pathname,body)}
    catch{return json({error:'Server error'},500)}}
  return env.ASSETS.fetch(req)}};
