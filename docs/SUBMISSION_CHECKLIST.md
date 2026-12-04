# Kiroween 2026: Checklist (Link Necromancer)

ปิดรับ: **ศ. 4 ธ.ค. 2026 14:00 PT = ส. 5 ธ.ค. 05:00 เวลาไทย**
เป้าหมาย: กด Submit ให้เสร็จก่อน **ส. 5 ธ.ค. 03:00** (เผื่อ Devpost ช้าช่วงใกล้ปิด)

## เสร็จแล้ว
- [x] Spec ทำใน Kiro spec mode (requirements / design / tasks) อยู่ใน `.kiro/specs/link-necromancer/`
- [x] Steering 4 ไฟล์ และ hooks 3 ตัว อยู่ใน `.kiro/` และ commit แล้ว (ไม่ได้ gitignore)
- [x] Kiro ทำ task 1–4.1 ส่วน task 3.3–17 ทำต่อด้วย Claude Code ตาม spec เพราะเครดิต Kiro หมด (เขียนบอกตรงๆ ไว้ใน write-up แล้ว)
- [x] เทสผ่าน 202 ตัว (รวม property-based tests), `npm run build` และ `npm run lint` ผ่าน
- [x] Deploy แล้ว: https://link-necromancer.vercel.app (ไม่ต้อง login)
- [x] ทดสอบบน production แล้ว: เห็นครบ 4 สถานะ, ลิงก์ Wayback เปิดได้, ใส่ localhost / 169.254.169.254 / 10.0.0.1 แล้วถูกปฏิเสธ, หน้าจอมือถือ 390px ไม่มี scroll แนวนอน, README จริง 63 ลิงก์ใช้เวลา 9.6 วิ, console ไม่มี error
- [x] GitHub repo เป็น public, แถบ About แสดง MIT License, มี description, website และ topics
- [x] README, write-up (`docs/KIRO_WRITEUP.md`), ข้อความ Devpost และบทวิดีโอ (`docs/SUBMISSION_DRAFTS.md`)
- [x] ภาพสำหรับ gallery: `docs/images/day.png`, `night.png`, `graveyard.png`, `ritual.png`, `day-results.png`
- [x] ช่องใส่ URL ของ GitHub (repo, branch หรือไฟล์ .md) ดึง README ผ่าน browser
- [x] UI สองโหมดแบบ SpookBnB: เปิดมาเป็น "LinkLint" เว็บบริษัทธรรมดา กด 🌙 แล้วฟ้าแลบกลายเป็นสุสาน มีไฟฉายส่องหาชื่อเว็บที่ตายไปแล้ว (ใส่ `?night` ท้าย URL เพื่อเปิดโหมดมืดตรงๆ)
- [x] สำรวจสุสาน: README จริง 31 ตัว เจอลิงก์ตาย 46 ตัว ชุบชีวิตได้ 43 ตัว (93%) อยู่ใน `docs/CENSUS.md`
- [x] ร่างบล็อก `docs/BLOG_POST.md` และเพิ่มย่อหน้า "Summary for judges" กับตารางฟีเจอร์ Kiro ใน write-up

## เหลือให้คุณทำ
- [ ] **อัดวิดีโอไม่เกิน 3:00** ตามบทใน `docs/SUBMISSION_DRAFTS.md` (บทใหม่: เริ่มจากโหมดสว่าง แล้วปิดไฟตอน 0:50 เปิดหน้าต่าง incognito จะได้เริ่มที่โหมดสว่าง) (พากย์อังกฤษหรือใส่ซับอังกฤษ ห้ามใช้เพลงที่ติดลิขสิทธิ์)
- [ ] อัปขึ้น YouTube แบบ **Public** (ห้ามใช้ Unlisted) แล้วเอาลิงก์มาใส่ในบรรทัด "Demo video" ของ README
- [ ] กรอก Devpost: เลือก category **Resurrection**, ใส่ URL ของ repo, URL ของแอป, วิดีโอ, คำอธิบาย และ write-up (คัดลอกจาก `docs/SUBMISSION_DRAFTS.md` / `docs/KIRO_WRITEUP.md`) แล้วอัปโหลดภาพ gallery
- [ ] กด **Submit** ให้ทันก่อน ส. 5 ธ.ค. 03:00 เวลาไทย
- [ ] (โบนัส, 100 รางวัล) **โพสต์บล็อก** บน dev.to: สร้างโพสต์ใหม่ แล้ววางเนื้อหาจาก `docs/BLOG_POST.md` ทั้งไฟล์ (มี front matter อยู่แล้ว เปลี่ยน `published: false` เป็น `true`) แล้วใส่ URL ของโพสต์ในฟอร์ม Devpost ช่อง Bonus Blog Prize
- [ ] ถ้าเคยลงทะเบียน Kiroween 2025 ให้ติ๊ก **Best Ghost of Kiroween Past** ด้วย
- [ ] (โบนัส) โพสต์ Social Blitz ที่ขึ้นต้นด้วย `#KiroweenHackathon26` แล้วใส่ URL ของโพสต์ในฟอร์ม
- [ ] (ไม่บังคับ) ติดตั้ง Vercel GitHub app ที่ https://github.com/apps/vercel ถ้าอยากให้ push แล้ว deploy เอง ตอนนี้ deploy ผ่าน CLI (`npx vercel deploy --prod`)

## ฉากที่ใช้โชว์ PBT เจอบั๊กในวิดีโอ
```bash
git show 151aeea:lib/extract.ts > lib/extract.ts   # extractor ตัวแรกที่ Kiro เขียน
npx vitest run tests/extract.completeness.property.test.ts   # จะขึ้น "Property failed after 1 tests"
git checkout lib/extract.ts                          # คืนไฟล์เป็นตัวที่แก้แล้ว
```
