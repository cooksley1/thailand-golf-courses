// One-batch Cloudflare Pages deploy: check-missing, then one deploy call with only missing assets.
// Hashes every public/ asset the Pages way, embeds gzip assets, then server-side:
// upload-token -> check-missing -> upload only missing -> upsert-hashes -> create deployment.
import fs from 'fs'; import path from 'path'; import zlib from 'zlib';
import {execFileSync} from 'child_process';
import {blake3} from '/tmp/deploytools/node_modules/@noble/hashes/blake3.js';
const root=path.join(process.env.HOME,'workspace/thailand-golf-site/public');
const files=[];
(function walk(d,rel=''){for(const e of fs.readdirSync(d,{withFileTypes:true})){
  const r=rel?rel+'/'+e.name:e.name;
  if(e.isDirectory())walk(path.join(d,e.name),r);else files.push(r)}})(root);
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.svg':'image/svg+xml'};
const manifest={}, assets={};
for(const r of files){
  const buf=fs.readFileSync(path.join(root,r));
  const ext=path.extname(r).slice(1);
  const hash=Buffer.from(blake3(new TextEncoder().encode(buf.toString('base64')+ext))).toString('hex').slice(0,32);
  manifest['/'+r]=hash;
  assets[hash]={gz:zlib.gzipSync(buf,{level:9}).toString('base64'),ct:mime[path.extname(r)]||'application/octet-stream'};
}
function run(code){return execFileSync('/opt/hatch/bin/cloudflare',['execute','--arguments-json',JSON.stringify({code})],{encoding:'utf8',maxBuffer:64*1024*1024})}
const hashes=Object.keys(assets);
const checkCode=`async () => {
  const t=await cloudflare.request({method:"GET",path:\`/accounts/\${accountId}/pages/projects/thailand-golf-courses/upload-token\`});
  const jwt=t.result&&t.result.jwt; if(!jwt) return {stage:"token",success:false,errors:t.errors};
  const H={authorization:"Bearer "+jwt,"content-type":"application/json"};
  const cm=await (await fetch("https://api.cloudflare.com/client/v4/pages/assets/check-missing",{method:"POST",headers:H,body:JSON.stringify({hashes:${JSON.stringify(hashes)}})})).json();
  return {stage:"check-missing",success:cm.success,missing:Array.isArray(cm.result)?cm.result:(cm.result&&cm.result.missing)||[],errors:cm.errors};
}`;
let missing=hashes;
if(!process.env.DRY){
  const out=run(checkCode); console.log(out.slice(0,2000));
  missing=[...new Set([...out.matchAll(/\b[0-9a-f]{32}\b/g)].map(x=>x[0]).filter(h=>hashes.includes(h)))];
  console.log('missing assets',missing.length);
}
const todo={}; for(const h of missing) if(assets[h]) todo[h]=assets[h];
const code=`async () => {
  const t=await cloudflare.request({method:"GET",path:\`/accounts/\${accountId}/pages/projects/thailand-golf-courses/upload-token\`});
  const jwt=t.result&&t.result.jwt; if(!jwt) return {stage:"token",success:false,errors:t.errors};
  const H={authorization:"Bearer "+jwt,"content-type":"application/json"};
  const assets=${JSON.stringify(todo)};
  const payload=[];
  for(const [key,a] of Object.entries(assets)){
    const bin=Uint8Array.from(atob(a.gz),c=>c.charCodeAt(0));
    const stream=new Blob([bin]).stream().pipeThrough(new DecompressionStream("gzip"));
    const buf=new Uint8Array(await new Response(stream).arrayBuffer());
    let s="";for(let i=0;i<buf.length;i+=32768)s+=String.fromCharCode(...buf.subarray(i,i+32768));
    payload.push({key,value:btoa(s),metadata:{contentType:a.ct},base64:true});
  }
  if(payload.length){
    const up=await (await fetch("https://api.cloudflare.com/client/v4/pages/assets/upload",{method:"POST",headers:H,body:JSON.stringify(payload)})).json();
    if(!up.success) return {stage:"upload",success:false,errors:up.errors,missing:payload.length};
  }
  const upsert=await (await fetch("https://api.cloudflare.com/client/v4/pages/assets/upsert-hashes",{method:"POST",headers:H,body:JSON.stringify({hashes:${JSON.stringify(hashes)}})})).json();
  if(!upsert.success) return {stage:"upsert",success:false,errors:upsert.errors};
  const form=new FormData();
  form.append("manifest",JSON.stringify(${JSON.stringify(manifest)}));
  form.append("branch","main");
  const r=await cloudflare.request({method:"POST",path:\`/accounts/\${accountId}/pages/projects/thailand-golf-courses/deployments\`,body:form});
  return {stage:"deploy",success:r.success,files:${hashes.length},uploaded:payload.length,id:r.result&&r.result.id,url:r.result&&r.result.url,environment:r.result&&r.result.environment,errors:r.errors};
}`;
console.log('files',files.length,'code bytes',code.length);
if(process.env.DRY){console.log('dry run, no Cloudflare call');process.exit(0)}
const out2=run(code);
console.log(out2.slice(0,6000));
