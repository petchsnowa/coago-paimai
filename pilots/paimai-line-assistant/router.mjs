const ENDPOINTS={
 typhoon:'https://api.opentyphoon.ai/v1/chat/completions',
 groq:'https://api.groq.com/openai/v1/chat/completions',
 nemotron:'https://integrate.api.nvidia.com/v1/chat/completions'
};
const FAQ=Object.freeze({
 find:['เลือก “หาเที่ยวรถ” ใน Paimai แล้วกรอกต้นทาง ปลายทาง และวันที่ เดโม่นี้ไม่แสดงที่นั่งสดครับ','ใน Paimai ไปที่ “หาเที่ยวรถ” แล้วใส่ต้นทาง ปลายทาง และวันที่ ข้อมูลเดโม่ไม่ได้ยืนยันที่นั่งจริงครับ'],
 post:['เลือก “ลงเที่ยวรถ” แล้วกรอกต้นทาง ปลายทาง เวลา และที่นั่ง รอบทดลองใช้ข้อมูลสมมติเท่านั้นครับ','เปิด “ลงเที่ยวรถ” ระบุเส้นทาง เวลา และจำนวนที่นั่ง ใช้รายละเอียดสมมติสำหรับรอบทดลองครับ'],
 cancel:['เปิด “รายการของฉัน” แล้วเลือกยกเลิกคำขอที่ยังยกเลิกได้ เดโม่ไม่แก้รายการจริงครับ','ดูคำขอใน “รายการของฉัน” แล้วกดยกเลิกถ้าสถานะอนุญาต การลองเดโม่ไม่เปลี่ยนข้อมูลจริงครับ'],
 availability:['ผมยืนยันที่นั่งหรือเที่ยวจริงไม่ได้ครับ เดโม่นี้ไม่มีข้อมูลสด','เดโม่นี้ไม่มีข้อมูลเที่ยวสด จึงไม่สามารถบอกว่ามีที่นั่งว่างจริงหรือไม่ครับ']
});
const noAnswer=Object.freeze({source:'faq',text:'ยังไม่มีคำตอบที่ยืนยันได้ครับ ลองถามเรื่องหาเที่ยว ลงเที่ยว หรือยกเลิก และไม่ต้องส่งข้อมูลส่วนตัว'});
export function retryMs(value,now){
 if(value==null || value==='') return 900_000;
 const s=String(value).trim();
 const d=/^\d+(\.\d+)?$/.test(s)?Number(s)*1000:Date.parse(s)-now;
 return Number.isFinite(d)?Math.max(1000,d):900_000;
}
export function createRouter(providers,{now=Date.now}={}){
 const list=[...providers];if(new Set(list.map(p=>p.id)).size!==list.length) throw new Error('DUPLICATE_PROVIDER');
 const pause=new Map(), disabled=new Set();
 let cursor=0, busy=false;
 return async function answer(topic){
  if(typeof topic!=='string'||!Object.hasOwn(FAQ,topic))return noAnswer;
  const [a,b]=FAQ[topic], base={source:'faq',text:a};
  if(!list.length||busy)return base;
  busy=true;
  try{
   const start=cursor;
   for(let i=0;i<list.length;i++){
    const index=(start+i)%list.length,p=list[index],t=now();
    if(!Number.isFinite(p.verifiedFreeUntil)||p.verifiedFreeUntil<=t||disabled.has(p.id)||(pause.get(p.id)??0)>t) continue;
    let result;
    try{
     // The upstream sees only strings maintained here, never incoming chat text or LINE identity.
     result=await p.ask('เลือกสำนวนภาษาไทยที่อ่านง่ายจาก 2 ตัวเลือก ตอบเพียง A หรือ B ห้ามเพิ่มข้อความ\nA: '+a+'\nB: '+b);
    }catch{result={status:503}}
    if(result?.status===200 && /^[AB]$/.test(String(result.text??'').trim())){
     cursor=index;return {source:p.id,text:result.text.trim()==='A'?a:b};
    }
    if([401,402,403,404].includes(result?.status))disabled.add(p.id);
    else if(result?.status===429)pause.set(p.id,now()+retryMs(result.retryAfter,now()));
    else pause.set(p.id,now()+30_000);
    cursor=(index+1)%list.length;
   }
   return base;
  }finally{busy=false}
 };
}
export function createProvider(settings,request=fetch){
 const {id,token,model,verifiedFreeUntil,disabledBilling}=settings;
 if(id!=='gemini'&&!Object.hasOwn(ENDPOINTS,id))throw new Error('UNKNOWN_PROVIDER');
 if(disabledBilling!==true||!Number.isFinite(verifiedFreeUntil)||typeof token!=='string'||!token.trim()||typeof model!=='string'||!/^[\w./:-]{2,120}$/.test(model))throw new Error('VERIFY_FREE_ONLY_ACCOUNT_FIRST');
 const gem=id==='gemini';
 const url=gem?'https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent':ENDPOINTS[id];
 return {id,verifiedFreeUntil,async ask(prompt){
  const response=await request(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(1800),
   headers:{'content-type':'application/json',...(gem?{'x-goog-api-key':token}:{Authorization:'Bearer '+token})},
   body:JSON.stringify(gem?{contents:[{parts:[{text:prompt}]}],generationConfig:{maxOutputTokens:32,temperature:0}}:{model,messages:[{role:'user',content:prompt}],max_tokens:32,temperature:0})});
  if(!response.ok){if(response.body)await response.body.cancel().catch(()=>{});return {status:response.status,retryAfter:response.headers.get('retry-after')}}
  const out=await response.json();
  return {status:200,text:gem?out.candidates?.[0]?.content?.parts?.filter(v=>!v.thought).map(v=>v.text??'').join(''):out.choices?.[0]?.message?.content};
 }};
}
