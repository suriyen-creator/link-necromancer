# Kiroween 2026: Checklist (Link Necromancer)

ปิดรับ: **ศ. 4 ธ.ค. 2026 14:00 PT = ส. 5 ธ.ค. 05:00 เวลาไทย**
เป้าหมาย: กด Submit ให้เสร็จก่อน **ส. 5 ธ.ค. 03:00** (เผื่อ Devpost ช้าช่วงใกล้ปิด)

## 0. ติดตั้ง (ประมาณ 30 นาที)
- [ ] ดาวน์โหลดและติดตั้ง Kiro IDE จาก https://kiro.dev แล้ว login
- [ ] ถ้า credits ไม่พอ ไปขอได้ที่แท็บ Resources ในหน้า Devpost ของงาน
- [ ] เปิดโฟลเดอร์ `/data/Projects/kiroween` ใน Kiro
- [ ] ตรวจในแผง Steering ว่า Kiro เห็นทั้ง 4 ไฟล์ใน `.kiro/steering/` แล้วปรับเนื้อหาตามต้องการ
- [ ] สร้าง GitHub repo แบบ **public** (เช่น `link-necromancer`) แล้วเชื่อมกับ repo นี้

## 1. Spec (ประมาณ 1 ชม.)
- [ ] เปิด Spec ใหม่ใน Kiro ตั้งชื่อ `link-necromancer` แล้ววาง prompt จาก `docs/kiro-spec-brief.md`
- [ ] **requirements.md**: อ่านทุกข้อ ตัดข้อที่ไม่จำเป็น ตรวจว่ามี correctness properties สำหรับ PBT
- [ ] **design.md**: ตรวจว่าแทนที่ลิงก์ด้วย offset, มี SSRF guard และใช้ Node runtime
- [ ] **tasks.md**: ตรวจลำดับว่าทำ vertical slice ให้ deploy ได้ก่อน แล้วค่อยทำ polish ทีหลัง
- [ ] จับภาพหน้าจอทั้ง 3 phase ไว้ใช้ใน write-up และวิดีโอ

## 2. Hooks (ประมาณ 15 นาที, สร้างผ่าน UI ของ Kiro ด้วยภาษาธรรมชาติ)
- [ ] **Test on save**: เมื่อ save ไฟล์ใน `lib/**/*.ts` ให้รัน `npm test` แล้วแก้ถ้า fail
- [ ] **Docs sync**: เมื่อแก้ `app/api/**` หรือ `lib/types.ts` ให้อัปเดตส่วน API ใน README
- [ ] (ถ้าอยากได้) **Spooky copy check**: เมื่อแก้ `components/**` ให้ตรวจว่าป้ายทุกอันมีคำอธิบายแบบภาษาธรรมดากำกับตาม `spooky-ui.md`
- [ ] ตรวจว่าไฟล์ hook ถูกสร้างใน `.kiro/hooks/` และ commit เข้า repo

## 3. Build (Kiro ทำ tasks ตามลำดับ)
- [ ] commit บ่อยๆ ทุกครั้งที่ task ผ่าน
- [ ] **deploy ครั้งแรกทันทีที่ API กับหน้าเว็บพื้นฐานใช้ได้** (Vercel: Add New Project, import repo จาก GitHub แล้วกด Deploy)
- [ ] จดไว้เมื่อ PBT เจอบั๊ก (เป็นเรื่องเด่นใน write-up แต่เขียนเฉพาะถ้าเกิดขึ้นจริง)

## 4. ตรวจก่อนส่ง
- [ ] `npm run build` และ `npm test` ผ่าน
- [ ] บน URL จริงของ Vercel: กด Summon cursed README แล้วต้องเห็นทั้ง 4 สถานะ (breathing / risen / lost / restless)
- [ ] กดลิงก์ Wayback ที่ได้แล้วเปิดได้จริง, Copy และ Download ได้ markdown ที่ถูก
- [ ] ใส่ `http://localhost`, `http://169.254.169.254` และ `http://10.0.0.1` แล้วต้องถูกปฏิเสธ
- [ ] ลองบนมือถือ
- [ ] GitHub: repo เป็น public, แถบ About แสดง **MIT License**, มีโฟลเดอร์ `.kiro/` (steering, specs, hooks) ที่ root

## 5. สิ่งที่ต้องส่ง
- [ ] Category: **Resurrection**
- [ ] URL ของ GitHub repo
- [ ] URL ของแอปที่ deploy แล้ว (ไม่ต้องใช้ login)
- [ ] คำอธิบายฟีเจอร์
- [ ] วิดีโอเดโมไม่เกิน **3:00** บน YouTube แบบ **public** ไม่มีเพลงที่ติดลิขสิทธิ์ ใช้ภาษาอังกฤษหรือมีซับอังกฤษ
- [ ] Write-up การใช้ Kiro: spec, steering, hooks, PBT, MCP/Powers (เขียนเฉพาะสิ่งที่ใช้จริง)

## 6. Bonus (ทำแค่ถ้ามีเวลาเหลือ)
- [ ] **Social Blitz**: โพสต์ที่ขึ้นต้นด้วย `#KiroweenHackathon26` เล่าสิ่งที่ชอบใน Kiro แล้วใส่ URL ของโพสต์ในฟอร์ม
- [ ] **Blog**: โพสต์บน dev.to หรือ Medium ระบุว่าเขียนเป็นส่วนหนึ่งของ Kiroween 2026
- [ ] **Student**: ถ้าเป็นนักศึกษา ต้องเตรียม LinkedIn, อีเมลนักศึกษา, ชั้นปี และชื่อมหาวิทยาลัย

## โครงวิดีโอ (ไม่เกิน 3 นาที)
| เวลา | เนื้อหา |
|---|---|
| 0:00–0:20 | Hook: "README ของคุณคือสุสาน" โชว์ลิงก์ตายในโปรเจกต์จริง |
| 0:20–1:30 | เดโม: Summon แล้ว Raise the Dead ให้เห็นหลุมค่อยๆ ขึ้น ซอมบี้ลุก เปิดลิงก์ Wayback ดู แล้ว Copy markdown |
| 1:30–2:30 | สร้างด้วย Kiro อย่างไร: steering, spec 3 phase, hook รันเทสตอน save, PBT |
| 2:30–3:00 | ปิด: ลิงก์ repo และแอป |
