# Paimai · ตัวสลับ API ฟรี (สำหรับ staging)

โค้ดฝั่งเซิร์ฟเวอร์ Node.js 22+ ไม่มี dependency และยังไม่ได้ติดตั้งบน LINE หรือ Coago
ทดสอบโดยไม่ใช้ API key: `node --test router.test.mjs`

- ลำดับเริ่มต้นที่แนะนำ: Typhoon → Gemini → Groq → NVIDIA Nemotron (ทดลองเฉพาะเมื่อยืนยันสิทธิ์บัญชี) → คำตอบสำรอง
- ใช้เจ้าปัจจุบันต่อจนเต็มโควตา จากนั้นหมุนไปเจ้าถัดไป; เมื่อวนกลับมาจะข้ามเจ้าที่ยังอยู่ในช่วงพัก และลองใช้อีกครั้งเมื่อหมดช่วงพัก
- 429: เคารพ Retry-After; ถ้าไม่มี รอ 15 นาที; 401/402/403/404: ปิดเจ้าดังกล่าวใน instance จนกว่าจะตรวจและเริ่มใหม่; ข้อผิดพลาดชั่วคราว: พัก 30 วินาที
- เฉพาะบัญชีที่ยืนยันแล้วว่าเป็น Free และไม่มีทางคิดเงิน (ห้ามใช้ paid key แม้มีเครดิตฟรี) และต้องกำหนดเวลาหมดอายุของการยืนยันเป็น Unix milliseconds. ค่า disabledBilling เป็นคำยืนยันจากผู้ดูแล ไม่ใช่สิทธิ์ที่โค้ดตรวจจากผู้ให้บริการเอง
- ส่งออกเฉพาะสำนวนจากคลังข้อมูลสาธารณะที่เตรียมไว้ ไม่ส่งข้อความผู้ใช้ ชื่อ เลขบัตร เบอร์ รูป หรือตัวระบุ LINE ให้ API และไม่ใช้ข้อความที่โมเดลแต่งเองเป็นคำตอบ
- เก็บ key เฉพาะใน secrets ฝั่งเซิร์ฟเวอร์ ไม่ฝังใน HTML ไม่ส่งเข้าแชต ไม่เปิด retry วน และไม่สลับบัญชีเพื่อข้ามข้อจำกัดของผู้ให้บริการ
- การใช้งานจริง: ตรวจสิทธิ์ Messaging API ของ LINE OA สำหรับกลุ่มทดสอบ (คนละส่วนกับ LINE Login), ตรวจลายเซ็น webhook ด้วยวิธีทางการ, แปลงข้อความเป็น enum ภายในระบบ, ส่ง enum ให้ router, ทดสอบกับบัญชีทดสอบก่อน
- ต่อ instance เดียว โค้ดตอบ FAQ เมื่อมีคำขอพร้อมกัน เพื่อไม่ให้ยิง API เพิ่ม หากรันหลาย instance ต้องเก็บ cursor/cooldown ในที่เก็บกลางและควบคุมจำนวนคำขอรวมก่อนใช้จริง

ตัวอย่างการประกอบ:
```js
import {createRouter, createProvider} from './router.mjs';
const configs = []; // ใส่เฉพาะบัญชีที่ตรวจ Free-only แล้ว พร้อม {id,token,model,verifiedFreeUntil,disabledBilling:true}
const answerPaimai = createRouter(configs.map(c=>createProvider(c)));
console.log(await answerPaimai('find')); // 'find', 'post', 'cancel', 'availability'; ไม่ใส่ข้อความแชตตรงนี้
```

## LINE pilot worker
- `line-worker.mjs` เป็น Worker แยกจาก Coago ไม่ใช้ฐานข้อมูล ไม่แก้เส้นทาง DNS หรือ coago.space และปิดการทำงานไว้เป็นค่าเริ่มต้น
- ทดสอบทั้งสองส่วน: `node --test router.test.mjs line-worker.test.mjs`
- ใช้เฉพาะ LINE Official Account ทดสอบที่เปิด **Messaging API** แล้ว ไม่ใช้ Channel secret ของ COAGO Test LINE Login. ยืนยันบัญชีและ webhook เดิมก่อนชี้ URL; อย่าทับ webhook ที่ใช้อยู่
- ต้องตั้ง `PAIMAI_BOT_HOST` เป็นชื่อจริงของ Worker ทดสอบเท่านั้น, `PAIMAI_LINE_DESTINATION` เป็น bot ID ของ OA ทดสอบ, และ `PAIMAI_LINE_TEST_USERS` เป็นรายการ LINE user ID ที่ยืนยันแล้ว (1–10 บัญชี) เก็บข้อมูลเหล่านี้ใน settings/secrets ของปลายทาง ไม่เขียนทับไฟล์ Git. ตั้ง `PAIMAI_LINE_SECRET` และ `PAIMAI_LINE_TOKEN` ใน Worker secrets. เริ่มตอนไม่มี AI key ได้ด้วย FAQ สำรอง
- เมื่อเช็กสิทธิ์และ Secret แล้ว ค่อยตั้ง `PAIMAI_BOT_MODE=staging`, ตั้ง webhook ของ OA ทดสอบเป็น `https://<TEST_HOST>/line/paimai-test/webhook`, กด Verify และลอง “ถาม AI” ด้วยบัญชีทดสอบ ก่อนทำเมนูส่วนกลาง
- ใส่ AI เฉพาะบัญชี free-only ที่ตรวจจริง: `PAIMAI_AI_FREE_MODELS` เป็น JSON array ของ {id,model,verifiedFreeUntil,disabledBilling:true}; token แยกเป็น `PAIMAI_AI_TYPHOON_KEY`, `PAIMAI_AI_GEMINI_KEY`, `PAIMAI_AI_GROQ_KEY`, `PAIMAI_AI_NEMOTRON_KEY`
- รุ่นนี้จงใจตอบเฉพาะแชตส่วนตัวที่เริ่มด้วย “ถาม AI” เท่านั้น เพื่อไม่รบกวนบทสนทนากับแอดมิน; ไม่แทรกข้อความดิบหรือข้อมูลผู้ใช้ในคำขอไปโมเดล ไม่เปิดให้คนทั่วไป และยังไม่ได้ยืนยันการส่งข้อความกับ LINE จริง
