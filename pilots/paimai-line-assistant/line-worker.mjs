import {createRouter,createProvider} from './router.mjs';
const PATH='/line/paimai-test/webhook';
const USER=/^U[0-9a-f]{32}$/i;
const LIMIT=65536;
const enc=new TextEncoder();
const welcome='ผู้ช่วย Paimai รุ่นทดลองครับ เลือกคำถามด้านล่าง หรือพิมพ์ “ถาม AI” ตามด้วยคำถาม เช่น “ถาม AI หารถ”';
const buttons=[['หารถ','ถาม AI หารถ'],['แชร์ที่นั่งรถ','ถาม AI แชร์ที่นั่งรถ'],['ยกเลิกคำขอ','ถาม AI ยกเลิกคำขอ'],['คุยกับแอดมิน','ถาม AI คุยกับแอดมิน']];
function status(code){return new Response(null,{status:code,headers:{'cache-control':'no-store'}})}
async function readLimited(request){
 const reader=request.body?.getReader();if(!reader)return new Uint8Array();
 const chunks=[];let len=0;
 try{
  while(true){
   const {value,done}=await reader.read();if(done)break;
   len+=value.byteLength;if(len>LIMIT){await reader.cancel().catch(()=>{});return null}
   chunks.push(value);
  }
 }finally{reader.releaseLock()}
 const body=new Uint8Array(len);let off=0;
 for(const v of chunks){body.set(v,off);off+=v.length}
 return body;
}
async function validSignature(body,value,secret){
 if(!/^[A-Za-z0-9+/]{43}=$/.test(value??''))return false;
 const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);
 return crypto.subtle.verify('HMAC',key,Uint8Array.from(atob(value),x=>x.charCodeAt(0)),body);
}
function classify(q){
 if(!q)return {text:welcome};
 if(/บัตรประชาชน|เลขบัตร|รหัสผ่าน|พาสปอร์ต|ใบขับขี่|เบอร์โทร|\botp\b|\d{8,}|[^\s@]+@[^\s@]+\.[^\s@]+/i.test(q))return {text:'ไม่ต้องส่งเอกสาร เลขบัตร รหัส หรือเบอร์โทรในแชตครับ'};
 if(/แอดมิน|เจ้าหน้าที่/.test(q))return {text:'หากต้องการคุยกับแอดมิน ให้พิมพ์ข้อความใหม่ในแชตนี้โดยไม่ขึ้นต้นด้วย “ถาม AI” บอทจะไม่ตอบแทนคนครับ'};
 if(/ราคา|เท่า(ไร|ไหร่)|โอน|ชำระ|จ่ายเงิน|มัดจำ/.test(q))return {text:'รอบทดลองไม่มีค่าโดยสารหรือการรับเงินในแชตครับ'};
 if(/แชร์ที่นั่งรถ|ลงเที่ยว|ประกาศรถ|ประกาศเที่ยว/.test(q))return {topic:'post'};
 if(/ที่นั่ง|มีรถ.*ไหม|มีเที่ยว.*ไหม|จองได้ไหม/.test(q))return {topic:'availability'};
 if(/ยกเลิก/.test(q))return {topic:'cancel'};
 if(/หาเที่ยว|หารถ|ขอร่วมทาง|ค้นหา|ไปปาย|กลับกรุงเทพ/.test(q))return {topic:'find'};
 return {text:'ผมยังไม่มีคำตอบที่ยืนยันได้ ลองถามเรื่องหารถ แชร์ที่นั่งรถ หรือยกเลิกครับ'};
}
export async function handleWebhook(req,env,{answer,reply,defer}){
 let url;try{url=new URL(req.url)}catch{return status(404)}
 const people=new Set(String(env.PAIMAI_LINE_TEST_USERS??'').split(',').map(x=>x.trim()).filter(Boolean));
 if(env.PAIMAI_BOT_MODE!=='staging'||url.protocol!=='https:'||
    url.pathname!==PATH||url.hostname!==env.PAIMAI_BOT_HOST||
    !/^coago-paimai-assistant-test\.[a-z0-9-]+\.workers\.dev$/.test(url.hostname)||
    !env.PAIMAI_LINE_SECRET||!USER.test(env.PAIMAI_LINE_DESTINATION??'')||
    people.size<1||people.size>10||[...people].some(x=>!USER.test(x)))return status(404);
 if(req.method!=='POST')return status(405);
 if(Number(req.headers.get('content-length'))>LIMIT)return status(413);
 const body=await readLimited(req);if(!body)return status(413);
 if(!await validSignature(body,req.headers.get('x-line-signature'),env.PAIMAI_LINE_SECRET))return status(401);
 let input;try{input=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(body))}catch{return status(400)}
 if(input?.destination!==env.PAIMAI_LINE_DESTINATION)return status(403);
 if(!Array.isArray(input.events))return status(400);
 const tasks=input.events.flatMap(e=>{
  if(e?.type!=='message'||e.mode!=='active'||e?.source?.type!=='user'||!people.has(e.source.userId)||
   e.deliveryContext?.isRedelivery||e.message?.type!=='text'||typeof e.message.text!=='string'||
   typeof e.replyToken!=='string'||!e.replyToken||e.replyToken.length>512)return [];
  const m=e.message.text.normalize('NFKC').trim().match(/^ถาม\s*AI(?=$|\s)\s*([\s\S]*)$/i);
  if(!m)return [];
  return [{token:e.replyToken,decision:m[1].length<=300?classify(m[1].trim()):{text:'ช่วยย่อคำถามให้ไม่เกิน 300 ตัวอักษรครับ'}}];
 }).slice(0,8);
 const work=Promise.allSettled(tasks.map(async({token,decision})=>{
  const text=decision.text??(await answer(decision.topic)).text;
  await reply(token,text,buttons);
 }));
 if(defer)defer(work);else await work;
 return status(200);
}
const instances=new WeakMap();
function makeAnswer(env){
 let router=instances.get(env);if(router)return router;
 let configs=[];try{const v=JSON.parse(env.PAIMAI_AI_FREE_MODELS??'[]');if(Array.isArray(v))configs=v}catch{}
 const names=['typhoon','gemini','groq','nemotron'];
 const available=names.flatMap(id=>{
  const entry=configs.find(x=>x?.id===id);
  if(!entry)return [];
  try{return [createProvider({id,model:entry.model,verifiedFreeUntil:entry.verifiedFreeUntil,disabledBilling:entry.disabledBilling,token:env['PAIMAI_AI_'+id.toUpperCase()+'_KEY']})]}
  catch{return []}
 });
 router=createRouter(available);instances.set(env,router);return router;
}
export default {async fetch(req,env,ctx){
 if(!env.PAIMAI_LINE_TOKEN)return status(404);
 return handleWebhook(req,env,{
  answer:topic=>makeAnswer(env)(topic),
  defer:ctx?.waitUntil?job=>ctx.waitUntil(job):undefined,
  reply:async(replyToken,text,items)=>{
   const response=await fetch('https://api.line.me/v2/bot/message/reply',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(2500),
    headers:{Authorization:'Bearer '+env.PAIMAI_LINE_TOKEN,'Content-Type':'application/json'},
    body:JSON.stringify({replyToken,messages:[{type:'text',text,quickReply:{items:items.map(([label,text])=>({type:'action',action:{type:'message',label,text}}))}}]})
   });
   if(response.body)await response.body.cancel().catch(()=>{});
   if(!response.ok)throw new Error('LINE_REPLY_FAILED_'+response.status);
  }
 });
}};
