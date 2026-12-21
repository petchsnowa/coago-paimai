import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {handleWebhook} from './line-worker.mjs';
const u='U'+'a'.repeat(32), d='U'+'b'.repeat(32), other='U'+'c'.repeat(32);
const env={PAIMAI_BOT_MODE:'staging',PAIMAI_BOT_HOST:'coago-paimai-assistant-test.example.workers.dev',PAIMAI_LINE_SECRET:'local-test-signing-key',PAIMAI_LINE_DESTINATION:d,PAIMAI_LINE_TEST_USERS:u};
const path='/line/paimai-test/webhook';
const event=(text,over={})=>({type:'message',mode:'active',source:{type:'user',userId:u},message:{type:'text',text},replyToken:'fixture-reply-token',...over});
function req(events=[event('ถาม AI หาเที่ยวรถ')],cfg={}){
 const raw=cfg.raw??JSON.stringify({destination:cfg.dest??d,events});
 return new Request('https://'+(cfg.host??env.PAIMAI_BOT_HOST)+(cfg.path??path),{method:'POST',body:raw,headers:{'x-line-signature':cfg.sig??createHmac('sha256',env.PAIMAI_LINE_SECRET).update(raw).digest('base64')}});
}
function io(){const replies=[], topics=[];return {replies,topics,reply:async(...args)=>replies.push(args),answer:async(topic)=>{topics.push(topic);return {text:'ใช้ข้อมูลทดสอบเท่านั้นครับ'}}}}
test('disabled, wrong host, wrong path, or incomplete config cannot reply',async()=>{
 const s=io();
 for(const [r,e] of [[req(),{...env,PAIMAI_BOT_MODE:'production'}],[req(undefined,{host:'coago.space'}),env],[req(undefined,{path:'/'}),env],[req(),{...env,PAIMAI_LINE_TEST_USERS:''}]]) assert.equal((await handleWebhook(r,e,s)).status,404);
 assert.equal(s.replies.length,0);
});
test('bad signature or wrong destination cannot reply',async()=>{
 const s=io();for(const r of [req(undefined,{sig:'invalid'}),req(undefined,{dest:other})])assert.ok((await handleWebhook(r,env,s)).status>=400);
 assert.equal(s.replies.length,0);
});
test('LINE verify event with no messages works without sending a reply',async()=>{
 const s=io();assert.equal((await handleWebhook(req([]),env,s)).status,200);assert.deepEqual(s.replies,[]);
});
test('only opted-in direct text from allowlisted users is processed',async()=>{
 const s=io();const events=[event('ถาม AI หาเที่ยว',{source:{type:'user',userId:other}}),event('ถาม AI หาเที่ยว',{source:{type:'group',userId:u}}),event('หาเที่ยวรถ'),event('ถาม AI',{deliveryContext:{isRedelivery:true}}),event('ถาม AI ลงเที่ยวรถ')];
 assert.equal((await handleWebhook(req(events),env,s)).status,200);
 assert.deepEqual(s.topics,['post']);assert.equal(s.replies.length,1);
});
test('menu guidance works, unknown questions and sensitive text never hit provider',async()=>{
 const s=io();await handleWebhook(req([event('ถาม AI'),event('ถาม AI เลขบัตร 1234567890123 หาเที่ยว'),event('ถาม AI คุยกับแอดมิน'),event('ถาม AI อะไรก็ว่าไป')]),env,s);
 assert.deepEqual(s.topics,[]);assert.equal(s.replies.length,4);assert.ok(!JSON.stringify(s.replies).includes('1234567890123'));
});
test('limits raw body and never calls outbound dependencies for oversize',async()=>{
 const s=io();assert.equal((await handleWebhook(req(undefined,{raw:'x'.repeat(70000)}),env,s)).status,413);assert.equal(s.replies.length,0);
});
test('deployed entry shape sends only a LINE reply for FAQ-only pilot; no AI calls',async()=>{
 const worker=(await import('./line-worker.mjs')).default;
 const original=globalThis.fetch,calls=[],jobs=[];
 try{
  globalThis.fetch=async(url,opts)=>{calls.push({url,payload:JSON.parse(opts.body)});return new Response(null,{status:200})};
  const r=await worker.fetch(req([event('ถาม AI หาเที่ยวรถ')]),{...env,PAIMAI_LINE_TOKEN:'fake-line-key'},{waitUntil:p=>jobs.push(p)});
  assert.equal(r.status,200);await Promise.all(jobs);
  assert.equal(calls.length,1);assert.equal(calls[0].url,'https://api.line.me/v2/bot/message/reply');
  assert.equal(calls[0].payload.messages[0].quickReply.items.length,4);
  assert.match(calls[0].payload.messages[0].text,/ไม่แสดงที่นั่งสด/);
 } finally { globalThis.fetch=original }
});

test('seat sharing asks how to post, not whether seats are available',async()=>{
 const s=io();await handleWebhook(req([event('ถาม AI แชร์ที่นั่งรถ')]),env,s);
 assert.deepEqual(s.topics,['post']);
});
test('seat availability stays distinct from posting',async()=>{
 const s=io();await handleWebhook(req([event('ถาม AI มีที่นั่งว่างไหม')]),env,s);
 assert.deepEqual(s.topics,['availability']);
});
test('search command works but ordinary chat stays with the admin',async()=>{
 const s=io();await handleWebhook(req([event('ถาม AI หารถ'),event('แชร์ที่นั่งรถ')]),env,s);
 assert.deepEqual(s.topics,['find']);
 assert.equal(s.replies.length,1);
});
test('FAQ replies and suggestions match the two new menu labels',async()=>{
 const worker=(await import('./line-worker.mjs')).default;
 const original=globalThis.fetch,calls=[],jobs=[];
 try{
  globalThis.fetch=async(url,opts)=>{calls.push(JSON.parse(opts.body));return new Response(null,{status:200})};
  const r=await worker.fetch(req([event('ถาม AI หารถ'),{...event('ถาม AI แชร์ที่นั่งรถ'),replyToken:'fixture-post-token'}]),{...env,PAIMAI_LINE_TOKEN:'fake-line-key'},{waitUntil:p=>jobs.push(p)});
  assert.equal(r.status,200);await Promise.all(jobs);
  const replies=Object.fromEntries(calls.map(x=>[x.replyToken,x.messages[0]]));
  assert.match(replies['fixture-reply-token'].text,/“หารถ”/);
  assert.match(replies['fixture-post-token'].text,/“แชร์ที่นั่งรถ”/);
  const labels=replies['fixture-post-token'].quickReply.items.map(x=>x.action.label);
  assert.ok(labels.includes('หารถ')&&labels.includes('แชร์ที่นั่งรถ'));
 } finally{globalThis.fetch=original}
});
