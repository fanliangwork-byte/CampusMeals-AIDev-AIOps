'use strict';
// Usage: node scan-all-bedrock.cjs [us-east-1|us-west-2] [--mantle-only]
// Scans public text-generation models, not image/audio/embedding models.
// No deployments, quota changes, retries, or provisioned throughput purchases.
const fs = require('node:fs');
const {spawn} = require('node:child_process');
const region = process.argv.slice(2).find(s => !s.startsWith('--')) || 'us-east-1';
const mantleOnly = process.argv.includes('--mantle-only');
const key = process.env.AWS_BEARER_TOKEN_BEDROCK;
const MAX = 64;
const prompt = 'Reply in one short sentence: what is an EC2 single point of failure?';
if (!/^us-(east|west)-[12]$/.test(region)) { console.error('Invalid region.'); process.exit(1); }
if (!key) { console.error('Missing AWS_BEARER_TOKEN_BEDROCK. Run in the same CMD window as before.'); process.exit(1); }
const base = `https://bedrock-mantle.${region}.api.aws/v1`;
const report = {region, startedAt:new Date().toISOString(), maxOutputTokensPerRequest:MAX, discoveryErrors:[], results:[]};
const file = `bedrock-scan-${region}.json`;
const redact = x => String(x ?? '').split(key).join('[REDACTED]').replace(/\s+/g,' ').slice(0,350);
function save() { fs.writeFileSync(file,JSON.stringify(report,null,2)); }
function add(r) { report.results.push(r); save(); console.log(`${r.endpoint.padEnd(8)} ${r.model} ... ${r.status}${r.http ? ' HTTP '+r.http : ''}${r.detail ? ': '+r.detail : ''}`); }
async function http(path, body, extra={}) {
  const res = await fetch(base+path, {method:body?'POST':'GET', headers:{Authorization:'Bearer '+key,...(body?{'Content-Type':'application/json'}:{}),...extra},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(30000)});
  let data; const raw=await res.text(); try {data=JSON.parse(raw);} catch {data={message:raw};}
  return {ok:res.ok,status:res.status,data};
}
function cli(args) {
  return new Promise(resolve=>{
    const env={...process.env,AWS_MAX_ATTEMPTS:'1',AWS_PAGER:'',AWS_RETRY_MODE:'standard'}; delete env.AWS_BEARER_TOKEN_BEDROCK;
    const p=spawn('aws',[...args,'--region',region,'--output','json','--no-cli-pager','--cli-connect-timeout','5','--cli-read-timeout','25'],{env,windowsHide:true});
    let out='',err='',done=false; const finish=r=>{if(!done){done=true;clearTimeout(timer);resolve(r);}};
    const timer=setTimeout(()=>{p.kill();finish({ok:false,detail:'CLI timeout'});},35000);
    p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>err+=d);
    p.on('error',e=>finish({ok:false,detail:redact(e.message)}));
    p.on('close',code=>{if(code!==0)return finish({ok:false,detail:redact(err||out)});try{finish({ok:true,data:JSON.parse(out)});}catch(e){finish({ok:false,detail:'Invalid CLI JSON: '+redact(e.message)});}});
  });
}
const nonChat = /(?:voxtral|embed|embedding|rerank|safeguard|guardrail|moderation|stable.diffusion|titan.image|nova.canvas|nova.reel|nova.sonic|audio|speech|transcrib|text.to.image)/i;
const classify = (http,detail) => http===429||/throttl|too many tokens|quota exceeded/i.test(detail)?'LIMIT':http===403||/accessdenied|access denied|not authorized|permission.denied/i.test(detail)?'DENIED':http===401?'AUTH_ERROR':http===400||http===404||/validationexception|resourcenotfound/i.test(detail)?'UNSUPPORTED_OR_INVALID':'ERROR';
function textFrom(d) {return d.choices?.[0]?.message?.content || d.output_text || d.output?.flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join(' ') || (Array.isArray(d.content)?d.content.filter(x=>x.type==='text').map(x=>x.text).join(' '):'');}
async function mantle(m) {
  let api='chat/completions';
  // Anthropic models may require their native Messages API; GPT reasoning models may require Responses.
  // Start with the known working chat endpoint. Only switch API when error explicitly indicates incompatibility.
  const body={model:m.id,messages:[{role:'user',content:prompt}],max_tokens:MAX};
  let r=await http('/'+api,body);
  let detail=redact(r.data.error?.message||r.data.message);
  if ([400,404,405,422].includes(r.status) && /not support|unsupported|use .*api|use .*endpoint|not compatible|only support|unknown parameter.*max_tokens|use .*max_completion_tokens/i.test(detail)) {
    if (m.id.startsWith('anthropic.')) {api='messages';r=await http('/messages',body,{'anthropic-version':'2023-06-01'});}
    else {api='responses';r=await http('/responses',{model:m.id,input:prompt,max_output_tokens:MAX,store:false});}
    detail=redact(r.data.error?.message||r.data.message);
  }
  const answer=textFrom(r.data);
  return {endpoint:'Mantle',model:m.id,api,http:r.status,status:r.ok?(typeof answer==='string'&&answer.trim()?'PASS':'NO_TEXT'):classify(r.status,detail),detail:r.ok?redact(answer):detail,usage:r.data.usage};
}
async function runtime(id) {
  const r=await cli(['bedrock-runtime','converse','--model-id',id,'--messages',JSON.stringify([{role:'user',content:[{text:prompt}]}]),'--inference-config',JSON.stringify({maxTokens:MAX})]);
  if (!r.ok) return {endpoint:'Runtime',model:id,api:'Converse',status:classify(0,r.detail),detail:r.detail};
  const answer=r.data.output?.message?.content?.map(x=>x.text||'').join(' ')||'';
  return {endpoint:'Runtime',model:id,api:'Converse',status:answer.trim()?'PASS':'NO_TEXT',detail:redact(answer),usage:r.data.usage};
}
async function pool(items,fn,endpoint) {
  let next=0;
  await Promise.all(Array.from({length:Math.min(3,items.length)},async()=>{while(next<items.length){const item=items[next++];try{add(await fn(item));}catch(e){add({endpoint,model:typeof item==='string'?item:item.id,status:'ERROR',detail:redact(e.message)});}}}));
}
async function main(){
  console.log(`Bedrock full text model scan | ${region} | max ${MAX} output tokens/call | no retries | concurrency 3`);
  console.log('Inference can incur usage charges; some Runtime models may activate first-use Marketplace access. No resources are provisioned.');
  save();
  try {
    const c=await http('/models');
    if(!c.ok||!Array.isArray(c.data.data)) throw Error(`Mantle catalog HTTP ${c.status}: ${redact(c.data.error?.message||c.data.message)}`);
    const list=[...new Map(c.data.data.map(m=>[m.id,m])).values()];
    console.log(`\nMantle catalog: ${list.length} entries`);
    const todo=[];
    for(const m of list){if(m.status==='unavailable')add({endpoint:'Mantle',model:m.id,status:'CATALOG_UNAVAILABLE',detail:redact(m.status_reason)});else if(nonChat.test(m.id))add({endpoint:'Mantle',model:m.id,status:'SKIPPED_NON_CHAT'});else todo.push(m);}
    await pool(todo,mantle,'Mantle');
    if(c.data.has_more||c.data.next_token||c.data.nextToken)report.discoveryErrors.push('Mantle catalog indicated additional pages; only returned page tested.');
  }catch(e){report.discoveryErrors.push(redact(e.message));console.error(redact(e.message));save();}
  if(!mantleOnly){
    const [f,p]=await Promise.all([cli(['bedrock','list-foundation-models']),cli(['bedrock','list-inference-profiles','--type-equals','SYSTEM_DEFINED'])]);
    const models=f.data?.modelSummaries||[];const profiles=p.data?.inferenceProfileSummaries||[];
    if(!f.ok)report.discoveryErrors.push('Runtime foundation catalog: '+f.detail);
    if(!p.ok)report.discoveryErrors.push('Runtime profile catalog: '+p.detail);
    const byId=new Map(models.map(m=>[m.modelId,m]));const ids=new Set();
    for(const m of models){const id=m.modelId;if(!id)continue;if(nonChat.test(id)||!m.inputModalities?.includes('TEXT')||!m.outputModalities?.includes('TEXT')){add({endpoint:'Runtime',model:id,status:'SKIPPED_NON_CHAT'});continue;}if(m.inferenceTypesSupported?.includes('ON_DEMAND'))ids.add(id);else add({endpoint:'Runtime',model:id,status:'SKIPPED_NOT_ON_DEMAND',detail:'May be available through an inference profile.'});}
    for(const profile of profiles){const id=profile.inferenceProfileId;if(!id)continue;const targets=(profile.models||[]).map(m=>m.modelArn?.split('/').pop()).filter(Boolean);const known=targets.map(x=>byId.get(x)).filter(Boolean);if(profile.status&&profile.status!=='ACTIVE'){add({endpoint:'Runtime',model:id,status:'CATALOG_UNAVAILABLE'});continue;}if(nonChat.test(id)||(known.length&&known.every(m=>!m.inputModalities?.includes('TEXT')||!m.outputModalities?.includes('TEXT')))){add({endpoint:'Runtime',model:id,status:'SKIPPED_NON_CHAT'});continue;}ids.add(id);}
    console.log(`\nRuntime: ${models.length} foundation catalog entries; ${profiles.length} profiles; testing ${ids.size} text candidates.`);
    await pool([...ids],runtime,'Runtime');
  }
  report.finishedAt=new Date().toISOString();save();
  const passes=report.results.filter(r=>r.status==='PASS');
  console.log('\n========== VERIFIED WORKING MODELS ==========');
  console.table(passes.map(r=>({endpoint:r.endpoint,model:r.model,api:r.api})));console.log(`PASS: ${passes.length} | Report: ${file}`);
  const counts={};for(const r of report.results)counts[r.status]=(counts[r.status]||0)+1;console.log('All statuses:',JSON.stringify(counts));
  if(report.discoveryErrors.length)console.log('Discovery limitations:',report.discoveryErrors.join(' | '));
  console.log('PASS confirms a real text response now. Other statuses do not prove permanent inaccessibility. Region and tested APIs only.');
}
main().catch(e=>{console.error(redact(e.message));save();process.exitCode=1;});
