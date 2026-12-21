import test from 'node:test';
import assert from 'node:assert/strict';
import {createRouter, createProvider, retryMs} from './router.mjs';
const p=(id,ask,options={})=>({id,ask,verifiedFreeUntil:1e9,...options});
test('rotates on 429, skips depleted provider and returns after Retry-After',async()=>{
 let t=0, calls=[], result={typhoon:429,gemini:200};
 const make=id=>p(id,async()=>{calls.push(id);return {status:result[id],retryAfter:'60',text:'B'}});
 const route=createRouter([make('typhoon'),make('gemini')],{now:()=>t});
 assert.equal((await route('find')).source,'gemini');
 t=59_999;await route('find');assert.deepEqual(calls,['typhoon','gemini','gemini']);
 t=60_000;result.typhoon=200;result.gemini=429;
 assert.equal((await route('find')).source,'typhoon');
});
test('all depleted returns immediately on the next call, never retries in a loop',async()=>{
 let n=0;
 const fn=async()=>{n++;return {status:429}};
 const route=createRouter([p('typhoon',fn),p('groq',fn)],{now:()=>0});
 assert.equal((await route('cancel')).source,'faq');
 assert.equal((await route('cancel')).source,'faq');assert.equal(n,2);
});
test('no requests for expired credentials or arbitrary personal/unknown input',async()=>{
 let n=0;
 const route=createRouter([p('typhoon',async()=>{n++;return {status:200,text:'B'}},{verifiedFreeUntil:20})],{now:()=>20});
 assert.equal((await route('หาเที่ยวจากบ้านเลขที่…')).source,'faq');
 assert.equal((await route('find')).source,'faq');assert.equal(n,0);
});
test('401 disables provider until restart, 503 causes short cooldown, bad output cannot invent facts',async()=>{
 let n=0;
 const route=createRouter([p('typhoon',async()=>{n++;return {status:401}}),p('groq',async()=>({status:503})),p('gemini',async()=>({status:200,text:'รับประกันที่นั่ง'}))],{now:()=>0});
 assert.equal((await route('find')).source,'faq');assert.equal((await route('find')).source,'faq');assert.equal(n,1);
});
test('Retry-After supports seconds and HTTP dates without shortening the wait',()=>{
 assert.equal(retryMs('120',0),120000);assert.equal(retryMs('Thu, 01 Jan 1970 00:02:00 GMT',0),120000);assert.equal(retryMs(null,0),900000);
});
test('provider requires free-only attestation and fixed known provider, follows no redirects',async()=>{
 let req;
 const base={id:'typhoon',token:'fake',model:'typhoon-model',verifiedFreeUntil:1e9,disabledBilling:true};
 assert.throws(()=>createProvider({...base,disabledBilling:false}));
 assert.throws(()=>createProvider({...base,id:'muse'}));
 const c=createProvider(base,async(url,opts)=>{req={url,opts};return new Response(JSON.stringify({choices:[{message:{content:'B'}}]}),{status:200})});
 assert.equal((await c.ask('test')).text,'B');
 assert.equal(req.url,'https://api.opentyphoon.ai/v1/chat/completions');assert.equal(req.opts.redirect,'error');
});
test('Gemini response adapter uses header key, not a URL parameter',async()=>{
 const c=createProvider({id:'gemini',token:'fake',model:'gemini-flash',verifiedFreeUntil:1e9,disabledBilling:true},async(url,opts)=>{
  assert.ok(!url.includes('fake'));assert.equal(opts.headers['x-goog-api-key'],'fake');
  return new Response(JSON.stringify({candidates:[{content:{parts:[{text:'A'}]}}]}),{status:200});
 });
 assert.equal((await c.ask('test')).text,'A');
});
