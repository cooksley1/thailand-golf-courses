// Thailand Golf Courses: Pages advanced-mode worker.
// Static assets (incl. all course data) bypass this worker's API cost via ASSETS.
// Quota guard: API only on user action, D1 rate limits, 6h price-check cache.
const json=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json','cache-control':'no-store'}});
const clean=(s,n)=>String(s??'').trim().slice(0,n);
async function hash(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,24)}
async function rateLimit(env,req,bucket,limit){
  const ip=req.headers.get('cf-connecting-ip')||'unknown';
  const key=bucket+':'+await hash(ip)+':'+new Date().toISOString().slice(0,10);
  try{await env.DB.prepare('INSERT INTO rate_limits(k,n) VALUES(?,1) ON CONFLICT(k) DO UPDATE SET n=n+1').bind(key).run();
  const r=await env.DB.prepare('SELECT n FROM rate_limits WHERE k=?').bind(key).first();
  return (r?.n||0)<=limit}catch{return true}}
function safeUrl(u){try{const x=new URL(u);if(x.protocol!=='https:')return null;
  if(/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.hostname))return null;return x.href}catch{return null}}
async function fetchText(url){const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),8000);
  try{const r=await fetch(url,{signal:ctl.signal,headers:{'user-agent':'ThailandGolfCourses/1.0 (+price check, no booking)'},redirect:'follow'});
  if(!r.ok)return{ok:false,status:r.status,text:''};
  const text=(await r.text()).slice(0,400000);return{ok:true,status:r.status,text}}catch(e){return{ok:false,status:0,text:''}}finally{clearTimeout(t)}}
function strip(html){return html.replace(/<script[\s\S]*?<\/script>/gi,' ').replace(/<style[\s\S]*?<\/style>/gi,' ')
  .replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ')}
function findPrices(text){const out=[];const re=/(?:฿|THB|baht)\s*([\d,]{3,7})|([\d,]{3,7})\s*(?:฿|THB|baht)/gi;let m;
  while((m=re.exec(text))&&out.length<12){const v=parseInt((m[1]||m[2]).replace(/,/g,''));if(v>=300&&v<=30000)out.push(v)}
  return[...new Set(out)].sort((a,b)=>a-b)}
async function priceCheck(env,body){
  const courseId=+body.courseId||0, date=clean(body.date,10);
  const cacheKey=`${courseId}:${date}:${body.golferType||''}:${body.cart?1:0}${body.caddy?1:0}`;
  try{const hit=await env.DB.prepare('SELECT result,created_at FROM price_checks WHERE cache_key=? ORDER BY id DESC LIMIT 1').bind(cacheKey).first();
    if(hit&&Date.now()-Date.parse(hit.created_at)<6*3600e3)return{...JSON.parse(hit.result),cached:true}}catch{}
  const urls=[safeUrl(body.bookingUrl),safeUrl(body.website)].filter(Boolean);
  let found=[],sourceUrl=null,reachable=false;
  for(const u of urls){const r=await fetchText(u);if(r.ok){reachable=true;const p=findPrices(strip(r.text));
    if(p.length){found=p;sourceUrl=u;break}sourceUrl=sourceUrl||u}}
  const s=body.stored||{};const weekend=[0,6].includes(new Date(date+'T12:00:00').getDay());
  const base=weekend?s.priceHigh:s.priceLow;
  const total=base==null?null:base+(s.allInclusive?0:(body.caddy?(s.caddieFee||0):0)+(body.cart?(s.cartFee||0):0));
  const result={status:found.length?'Live prices found on official source':reachable?'Official source reachable, no price published online':'Official source unreachable just now',
    note:found.length?`Amounts on the official page: ${found.map(v=>'฿'+v.toLocaleString()).join(', ')}. Confirm which applies to ${body.golferType||'visitor'} on ${date} ${body.time||''} for ${body.players||1} player(s) before booking. Availability is only confirmed on the club tee sheet.`
      :'Using the stored verified price. Availability must be confirmed with the club or booking link. No booking or payment was made.',
    totalPerPlayer:total,foundPrices:found,sourceUrl,checkedAt:new Date().toISOString(),courseId,date};
  try{await env.DB.prepare('INSERT INTO price_checks(cache_key,course_id,result) VALUES(?,?,?)').bind(cacheKey,courseId,JSON.stringify(result)).run()}catch{}
  return result}
async function research(env,body){
  const urls=[safeUrl(body.website),safeUrl(body.directoryUrl)].filter(Boolean);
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
    await db.prepare('UPDATE rounds SET spots=MAX(spots-1,0) WHERE id=?').bind(+body.id||0).run();return json({ok:true})}
  if(path==='/api/price-check'&&req.method==='POST'){
    if(!await rateLimit(env,req,'check',60))return json({error:'Daily live-check limit reached, stored prices still shown'},429);
    return json(await priceCheck(env,body))}
  if(path==='/api/research'&&req.method==='POST'){
    if(!await rateLimit(env,req,'research',30))return json({error:'Daily research limit reached'},429);
    return json(await research(env,body))}
  if(path==='/api/sync'&&req.method==='POST'){
    const items=Array.isArray(body.items)?body.items.slice(0,50):[];let done=0;const results=[];
    for(const it of items){try{const r=await handle(env,req,it.path,it.payload||{});
      results.push({path:it.path,status:r.status});if(r.status<300)done++}catch(e){results.push({path:it.path,error:String(e)})}}
    return json({ok:true,synced:done,results})}
  return json({error:'Not found'},404)}
export default{async fetch(req,env){
  const url=new URL(req.url);
  if(url.pathname.startsWith('/api/')){
    let body={};if(req.method==='POST'){try{body=await req.json()}catch{}}
    try{return await handle(env,req,url.pathname,body)}
    catch(e){return json({error:'Server error',detail:String(e).slice(0,200)},500)}}
  return env.ASSETS.fetch(req)}};
