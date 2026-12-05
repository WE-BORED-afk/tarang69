# TARANG69 — ตารางเรียน ม.6/9 (Apple Calendar HIG Edition)

เว็บแอปพลิเคชันตารางเรียน (PWA) ห้อง ม.6/9 แผนการเรียนวิทย์-คณิต ออกแบบใหม่ในสไตล์ **Apple Calendar (Apple HIG)** รองรับทั้ง Light Mode และ Dark Mode ใช้งานได้ลื่นไหลบนมือถือ แท็บเล็ต และเดสก์ท็อป

## ฟีเจอร์หลัก (Features)

- **Glanceable Now & Next Card:** แสดงวิชาที่กำลังเรียน, เวลานับถอยหลังรายวินาที (`tabular-nums`), ห้องเรียนพิเศษ, และวิชาถัดไป โดยสีของการ์ดเปลี่ยนตามหมวดหมู่ของวิชานั้นๆ
- **Daily Proportional Timeline & Red Time Line:** ไทม์ไลน์รายวันตามสัดส่วนเวลาจริง พร้อมเส้นบอกเวลาปัจจุบันสีแดง `#FF3B30` (แสดงเฉพาะวันปัจจุบัน)
- **Adaptive Weekly View:**
  - **Mobile (`< 768px`):** Grouped 5-Day Agenda อ่านง่ายแนวตั้ง ไม่ล้นจอ
  - **Tablet / Desktop (`>= 768px`):** ตาราง 5 วันแบบ Apple Calendar Time-Grid
- **4 แผนเวลาเรียน (Bell Plans):** สลับแผนเวลาเรียน (ปกติ, ประชุมหลังเลิกเรียน, ประชุมเช้า, พักเที่ยงยาว) ซิงก์ทุกมุมมองและหน้าพิมพ์ พร้อมรีเซ็ตเป็นแผนปกติอัตโนมัติเมื่อขึ้นวันใหม่
- **Filter & Subject Detail Sheet:** กรองเฉพาะวิชาเดินเรียน (ห้องพิเศษ) หรือรายกลุ่มสาระวิชา และแตะที่คาบเรียนเพื่อดูรายละเอียดครูผู้สอน/ห้องเรียน
- **Offline PWA & Print A4:** แคชไฟล์ผ่าน Service Worker (`sw.js`) และรองรับสั่งพิมพ์ลงกระดาษ A4 แนวนอน

## โครงสร้างไฟล์ (Architecture)

```text
tarang69/
├── index.html               # หน้าหลัก (รองรับ ?view=daily|week|table และ ?sim=HHMM&day=...)
├── 6_9.html                 # หน้าสำรอง (ซิงก์ตรงกับ index.html)
├── css/styles.css           # Apple HIG Design Tokens (Light/Dark), Responsive Layout, Print A4
├── data/schedule.json       # ข้อมูลตารางเรียน 5 วัน, หมวดวิชา และแผนเวลาเรียน 4 แผน
├── js/
│   ├── icons.js             # Inline SVG Icons เส้นบาง 1.75px
│   ├── schedule-fallback.js # ข้อมูลสำรองกรณีเปิดผ่าน file://
│   ├── time-engine.js       # Pure functions คำนวณวัน, คาบปัจจุบัน, นับถอยหลัง, ฟิลเตอร์
│   └── app.js               # Controller จัดการ UI, Modals, Swipe, Theme, Live Timer
├── manifest.json            # PWA Manifest
├── sw.js                    # Service Worker (tarang69-v5)
├── test_tarang69.js         # ชุดทดสอบโครงสร้างข้อมูล, PWA, HIG checks และ Bell Plans
└── test_timeline_redesign.js# ชุดทดสอบ Time Engine และ Edge Cases
```

## การทดสอบและใช้งาน (Testing & Preview)

- **รันทดสอบด้วย Node.js:**
  ```powershell
  node test_tarang69.js
  node test_timeline_redesign.js
  ```
- **เปิดเซิร์ฟเวอร์จำลองภายในเครื่อง:**
  ```powershell
  python -m http.server 8080 --bind 127.0.0.1
  ```
- **URL Parameters สำหรับทดสอบ:**
  - `?view=daily` / `?view=week` (หรือ `?view=table`) — บังคับมุมมองเริ่มต้น
  - `?sim=1100&day=จันทร์` — จำลองเวลาเรียนวันจันทร์ 11:00 น.

## Git Branches & Legacy Archive

- **`main`:** เวอร์ชันล่าสุด (Apple Calendar HIG Redesign)
- **`legacy-v1` / tag `v1-legacy`:** เวอร์ชันดั้งเดิม (Pastel Modern) ที่เก็บสำรองไว้
