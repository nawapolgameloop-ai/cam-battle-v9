# FaceShooter V23 — Secure Install & Permissions

## สิ่งที่เปลี่ยน
- หน้า onboarding ก่อน mount App: ตรวจ HTTPS, อ่านและยินยอม, ติดตั้ง PWA สำหรับมือถือที่ตรวจพบ, เปิดจากไอคอน, ตรวจกล้องและตำแหน่งด้วยการกดแยกกัน, เข้าเกม
- ยินยอมฉบับ `2026-12-05-v23` บันทึกเฉพาะ version / accepted / เวลาใน localStorage ของบริบทเบราว์เซอร์ ไม่ใช่หลักฐานยินยอมบนเซิร์ฟเวอร์ ไม่ผูกกับบัญชีหรือ hardware ID; เครื่องใหม่/ข้อมูลถูกล้าง/เงื่อนไขเปลี่ยนจะต้องยืนยันใหม่ การเปิดผ่านแท็บเบราว์เซอร์ใหม่จะเริ่มขั้นตอนยินยอมอีกครั้ง
- ทดสอบสิทธิ์ทุกครั้งที่เริ่มเปิดแอปมือถือ กล้องถูกหยุดหลังทดสอบ ไม่ขอไมค์ ไม่อัปโหลดภาพหรือส่งพิกัดในขั้นตอนตรวจสิทธิ์ GPS แสดงเฉพาะ accuracy; เมื่อเข้าห้องยังต้องเปิด GPS จริงและผ่านเกณฑ์เดิม (100 ม. / รัศมี 1 กม. ตามโหมด)
- PWA ใช้ไอคอนเดิม; service worker เก็บเพียงหน้าแจ้ง offline ไม่เก็บ API, token, user data หรือ HTML เกมรุ่นเก่า การดาวน์โหลดโมเดลยังใช้ Resource Manager เดิม
- ไม่แก้กติกา V22: Virtual PvP ต่อสู้กับ Avatar ในสนามเสมือน; กล้องจริงเป็นโหมดเดิม ไม่ตรวจจับบุคคลจริงเพื่อกำหนดการยิงโดน
- Desktop browser ยินยอมแล้วเข้าเกมได้ ไม่บังคับติดตั้งและทดสอบกล้อง/GPS ก่อนเข้า lobby (ระบบในเกมยังขอสิทธิ์ตามปกติ)

## ข้อจำกัดที่ต้องเข้าใจ
การติดตั้ง PWA เป็นกลไกของ OS/browser เว็บบังคับการติดตั้งไม่ได้ และไม่สามารถแทรกเงื่อนไขก่อนเมนูติดตั้งของเบราว์เซอร์ทุกกรณีได้ แต่ UI เกมจะยังบล็อกก่อนเข้าใช้งานจนกว่าจะยินยอม ตรวจพบ standalone และทดสอบสิทธิ์ครบ (สำหรับมือถือที่ตรวจพบ) การตรวจ mobile/standalone เป็น UI ไม่ใช่การตรวจ hardware หรือกลไก authentication บน Backend และอาจไม่ครอบคลุมเบราว์เซอร์หรือ shortcut ทุกชนิด ไม่มีการข้ามการอนุญาตของระบบปฏิบัติการ หากไม่รองรับ standalone ให้ใช้เบราว์เซอร์ที่รองรับ ไม่รับประกันทุกเครื่อง/ทุกเวอร์ชัน การถอนสิทธิ์ภายหลังให้ทำผ่าน OS; สิทธิ์จะถูกตรวจสอบอีกเมื่อเปิดแอปหรือใช้ฟังก์ชันจริง

## Render (บริการเดิม)
1. แตก ZIP แล้วคัดลอกไฟล์ภายในโฟลเดอร์โปรเจกต์ไปยัง repo เดิม เก็บ .git / .env ส่วนตัวไว้ ห้าม push secret
2. `npm install` แล้ว `npm run build` และ `npm test` จาก root; ตรวจ Backend ด้วย `npm install --prefix server --omit=dev` หากจำเป็น
3. Push main และ Deploy ทั้ง frontend static site และ backend web service; ไม่ต้องเปลี่ยน MONGODB_DB (`cambattle` หากเป็นฐานเดิม)
4. Backend `FRONTEND_ORIGIN` = URL HTTPS frontend จริง (origin เท่านั้น ไม่มี slash ท้าย), Frontend `VITE_API_URL` = URL HTTPS backend จริง; WebSocket ใช้ wss อัตโนมัติ; อย่าใส่ Mongo URI ในตัวแปร VITE
5. Static Site → Headers: `/*` → `Permissions-Policy: camera=(self), geolocation=(self), microphone=()`; `/sw.js`, `/release.json`, `/index.html`, `/site.webmanifest` → `Cache-Control: no-cache` แต่ละ path; หากใช้บริการเดิมแบบตั้งค่าเองต้องเพิ่ม header ใน dashboard เอง (render.yaml มีตัวอย่างสำหรับ blueprint)
6. ตรวจ Frontend `/release.json` และ Backend `/api/health` ต้องแสดง 23.0.0; เปิด `/sw.js` ต้องเป็น JavaScript ไม่ใช่ index HTML
7. Android Chrome: เปิด URL HTTPS → ยอมรับ → ติดตั้งเกม (หาก prompt รองรับ) หรือเมนู ⋮ → Install app → เปิดจากไอคอน
8. iOS Safari: เปิด URL HTTPS → ยอมรับ → แชร์ → Add to Home Screen → เปิดเป็นเว็บแอปหากมีตัวเลือก → เพิ่ม → เปิดจากไอคอน → ยืนยันเงื่อนไขอีกครั้งหาก storage แยกกัน
9. กดอนุญาตกล้อง และ GPS ทีละปุ่ม; หากเคยบล็อกให้เปิดสิทธิ์เว็บไซต์/แอปจาก Settings ของโทรศัพท์แล้วลองใหม่
10. ทดสอบเครื่อง A และ B ด้วยบัญชีคนละบัญชี; Login เดียวกันเครื่องใหม่จะยกเลิกเซสชันเดิมตาม V19

## การทดสอบก่อนเผยแพร่
- Unit/integration 110 passed, 0 failed, 2 skipped (WebSocket package missing). ทดสอบ permission ด้วย mock browser API ไม่ใช่โทรศัพท์จริง
- `npm run build` ยังไม่ผ่าน (`vite: not found`): ต้องติดตั้ง dependencies และ build ในเครื่องผู้ใช้หรือ Render ก่อน deploy
- ยังไม่ได้ทดสอบ iOS/Android PWA install, permission dialogs, GPS จริง, Render/MongoDB/WS จริง หรือ performance บนโทรศัพท์จริง
- ข้อกำหนดและความเป็นส่วนตัวเป็นร่างเบื้องต้น เจ้าของเกมควรตรวจและเติมข้อมูลผู้ให้บริการ ช่องทางติดต่อ การเก็บรักษาข้อมูล สิทธิผู้ใช้ และข้อกำหนดทางกฎหมายให้ตรงการใช้งานจริงก่อนเผยแพร่สาธารณะ
