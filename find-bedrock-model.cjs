'use strict';
// Tests existing Amazon Bedrock Mantle models only. No deployments or quota changes.
// Usage: node find-bedrock-model.cjs [region] [offset]
const region = process.argv[2] || 'us-east-1';
const offset = Number(process.argv[3] || 0);
const key = process.env.AWS_BEARER_TOKEN_BEDROCK;
const limit = 12;
const candidates = [
  'qwen.qwen3-coder-30b-a3b-instruct',
  'qwen.qwen3-coder-next',
  'deepseek.v3.1',
  'deepseek.v3.2',
  'openai.gpt-oss-20b',
  'openai.gpt-oss-120b',
  'google.gemma-4-26b-a4b',
  'mistral.devstral-2-123b',
  'zai.glm-4.7-flash',
  'minimax.minimax-m2.5',
  'qwen.qwen3-235b-a22b-2507',
  'mistral.ministral-3-14b-instruct',
  'google.gemma-4-31b',
  'qwen.qwen3-coder-480b-a35b-instruct',
  'qwen.qwen3-next-80b-a3b-instruct',
  'qwen.qwen3-32b',
  'nvidia.nemotron-nano-3-30b',
  'minimax.minimax-m2.1',
  'minimax.minimax-m2',
  'mistral.ministral-3-8b-instruct',
  'google.gemma-3-27b-it',
  'google.gemma-3-12b-it',
  'google.gemma-3-4b-it',
  'zai.glm-4.7'
];
if (!key) { console.error('ERROR: AWS_BEARER_TOKEN_BEDROCK is missing. Use the same CMD where you set it.'); process.exit(1); }
if (!/^us-(east|west)-[12]$/.test(region) || !Number.isSafeInteger(offset) || offset < 0) { console.error('Invalid region or offset.'); process.exit(1); }
const base = `https://bedrock-mantle.${region}.api.aws/v1`;
async function request(path, body) {
  const res = await fetch(base + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + key, ...(body ? {'Content-Type':'application/json'} : {}) },
    ...(body ? {body: JSON.stringify(body)} : {}),
    signal: AbortSignal.timeout(25000)
  });
  const raw = await res.text();
  let data;
  try { data = JSON.parse(raw); } catch { data = {}; }
  return {status: res.status, ok: res.ok, data};
}
const redact = (x) => String(x || '').split(key).join('[REDACTED]').replace(/\s+/g, ' ').slice(0, 180);
async function main() {
  console.log(`Region: ${region} | Amazon Bedrock Mantle | batch offset: ${offset}`);
  const catalog = await request('/models');
  if (!catalog.ok || !Array.isArray(catalog.data.data)) {
    console.error('Catalog request failed:', catalog.status, redact(catalog.data.error?.message)); return;
  }
  const ids = new Set(catalog.data.data.filter(m => m.status !== 'unavailable').map(m => m.id));
  const models = candidates.filter(id => ids.has(id));
  const batch = models.slice(offset, offset + limit);
  console.log(`Catalog: ${ids.size} listed as available (NOT proof of inference access).`);
  console.log(`Selected text-model candidates: ${models.length}; testing ${batch.length} now. Max 256 output tokens/request, no retries.`);
  const passed = [];
  for (const model of batch) {
    process.stdout.write(`${model} ... `);
    try {
      const r = await request('/chat/completions', {model, messages:[{role:'user',content:'In one short sentence, why is a single EC2 instance a reliability risk?'}], max_tokens:256});
      const answer = r.data.choices?.[0]?.message?.content;
      if (r.ok && typeof answer === 'string' && answer.trim()) {
        console.log('PASS:', redact(answer));
        passed.push(model);
        if (passed.length === 2) break;
      } else if (r.ok) {
        console.log('HTTP 200, but no usable text; not counted as PASS.');
      } else {
        console.log(`HTTP ${r.status}: ${redact(r.data.error?.message || r.data.message || 'No error detail')}`);
        if (r.status === 401) { console.log('Authentication failed; stopping.'); break; }
      }
    } catch (err) { console.log('NETWORK/TIMEOUT:', redact(err.message)); }
  }
  console.log('\nVERIFIED WORKING MODELS:', passed.length ? passed.join(', ') : 'NONE IN THIS BATCH');
  if (!passed.length && offset + limit < models.length) console.log(`More untested candidates: node find-bedrock-model.cjs ${region} ${offset + limit}`);
  if (passed.length) console.log('A PASS proves a real text response, not guaranteed future capacity. Next: test your actual agent prompt.');
}
main().catch(e => { console.error('ERROR:', redact(e.message)); process.exitCode = 1; });
