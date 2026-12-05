---
name: ตารางเรียน ม.6/9 — Apple Calendar (HIG) Design System
description: Visual design tokens, component specs, and layout rules for TARANG69 (v2)
colors:
  light:
    bg-primary: "#ffffff"
    bg-secondary: "#f5f5f7"
    bg-tertiary: "#f2f2f7"
    border-hairline: "#e5e5ea"
    border-strong: "#d1d1d6"
    text-primary: "#1d1d1f"
    text-secondary: "#6e6e73"
    text-tertiary: "#8e8e93"
    accent-blue: "#007aff"
    accent-red: "#ff3b30"
    accent-amber: "#b25000"
  dark:
    bg-primary: "#000000"
    bg-secondary: "#1c1c1e"
    bg-tertiary: "#2c2c2e"
    border-hairline: "#2c2c2e"
    border-strong: "#3a3a3c"
    text-primary: "#f5f5f7"
    text-secondary: "#98989d"
    text-tertiary: "#636366"
    accent-blue: "#0a84ff"
    accent-red: "#ff453a"
    accent-amber: "#ffd60a"
typography:
  fontFamily: "'IBM Plex Sans Thai', -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Helvetica Neue', sans-serif"
  numeric: "tabular-nums"
  title: "1rem–1.1875rem (700)"
  body: "0.8125rem–0.875rem (500–600)"
  caption: "0.6875rem–0.75rem (500–600)"
radii:
  sm: "8px"
  md: "12px"
  lg: "16px"
  sheet: "20px"
  pill: "9999px"
---

## 1. Overview

ระบบการออกแบบของ **TARANG69 (v2)** ยึดแนวทาง **Apple Calendar (Apple HIG)** โดยเน้นความสะอาดตา อ่านง่ายใน 1–2 วินาที (Glanceable) รองรับ Light Mode และ Dark Mode อัตโนมัติ พร้อมใช้งานมือเดียวบนมือถือและเต็มหน้าจอบนแท็บเล็ต/เดสก์ท็อป

## 2. Crisp & Calm Surfaces

- **Light Mode:** พื้นหลังหลัก `#ffffff`, พื้นผิวรอง `#f5f5f7` / `#f2f2f7`, เส้นแบ่ง hairline `1px solid #e5e5ea`, ข้อความหลัก `#1d1d1f`
- **Dark Mode:** พื้นหลังหลัก `#000000`, พื้นผิวรอง `#1c1c1e` / `#2c2c2e`, เส้นแบ่ง `1px solid #2c2c2e`, ข้อความหลัก `#f5f5f7`
- **Current-Time & Today Accent:** ใช้สีแดง Apple `#ff3b30` (Dark: `#ff453a`) สำหรับวงกลมวันที่ปัจจุบัน, จุดสถานะ `กำลังเรียน`, และเส้นบอกเวลาจริงแนวนอน

## 3. Subject Category Tokens (11 หมวดวิชา)

ทุกการ์ดคาบเรียนใช้ **Soft Tinted Fill** (~9–11% Light / ~17–20% Dark) คู่กับ **Left Accent Bar (`3px`)** และตัวอักษรสีเข้มในโทนเดียวกัน:

| Category ID | กลุ่มสาระวิชา | Left Bar (Light / Dark) |
| :--- | :--- | :--- |
| `math` | คณิตศาสตร์ | `#007aff` / `#0a84ff` |
| `phys` | ฟิสิกส์ | `#5856d6` / `#7d7aff` |
| `chem` | เคมี | `#00897b` / `#30d1c0` |
| `bio` | ชีววิทยา | `#28a745` / `#30d158` |
| `eng` | ภาษาอังกฤษ | `#d97706` / `#ff9f0a` |
| `thai` | ภาษาไทย | `#e0245e` / `#ff375f` |
| `social` | สังคมศึกษา | `#9f3ed5` / `#bf5af2` |
| `tech` | คอมพิวเตอร์ / การงาน | `#0284c7` / `#38bdf8` |
| `arts` | ดนตรี / พลศึกษา | `#b45309` / `#f59e0b` |
| `activity` | กิจกรรม | `#64748b` / `#94a3b8` |
| `free` | คาบอิสระ | `#aeaeb2` / `#636366` |

- **Dynamic Now & Next Card (`.now-next-card.has-subject-tint`):** เมื่ออยู่ในคาบเรียนหรือก่อนเริ่มคาบแรก กรอบ Now & Next จะเปลี่ยนพื้นหลัง, แถบเส้นซ้าย `4px`, และสีตัวอักษรตามหมวดหมู่ของวิชานั้นๆ (ช่วงพัก/เลิกเรียน/วันหยุดจะใช้พื้นผิวสีกลาง)

## 4. Typography & Iconography

- **ฟอนต์หลัก:** `'IBM Plex Sans Thai'` จับคู่กับ System UI (`-apple-system`, `SF Pro Text`)
- **ตัวเลขเวลา & นับถอยหลัง:** บังคับ `font-variant-numeric: tabular-nums` ทุกจุด เพื่อไม่ให้ตัวเลขกระตุกขณะนับถอยหลังรายวินาที
- **ไอคอน:** ใช้ Inline SVG เส้นบางน้ำหนักเดียว (`stroke-width: 1.75px`) จาก `js/icons.js` ห้ามใช้ Emoji ใน UI

## 5. Components & Responsive Ergonomics

- **Top Toolbar & Segmented Control:** สลับมุมมอง `รายวัน` / `สัปดาห์`, ปุ่ม `วันนี้`, เลือกแผนเวลาเรียน, กรองวิชา, สลับธีม และพิมพ์ A4 โดยบนมือถือทุกปุ่มมี Touch Target ขั้นต่ำ `44×44px`
- **Week Strip:** แถบเลือกวัน จันทร์–ศุกร์ แสดงเลขวันที่จริงของสัปดาห์ พร้อมไฮไลท์สีแดงในวันปัจจุบัน
- **Daily Proportional Timeline:** แกนเวลาด้านซ้าย + บล็อกคาบเรียนสัดส่วนตามเวลาจริง + เส้นบอกเวลาปัจจุบันสีแดง `#ff3b30` เฉพาะวันที่ตรงกับวันนี้
- **Weekly View (Adaptive):**
  - **Mobile (`< 768px`):** แสดงเป็น **Grouped 5-Day Agenda (`#weeklyMobileAgenda`)** เรียงอ่านแนวตั้งลื่นไหล ไม่มี Horizontal Overflow
  - **Tablet & Desktop (`>= 768px`):** แสดง **5-Column Weekly Calendar Time-Grid** พร้อมช่วงพักพาดขวาง 5 วัน และเส้นบอกเวลาจริงในคอลัมน์วันนี้
- **Bottom Sheets / Modals:** รายละเอียดคาบเรียน, เลือกแผนเวลาเรียน 4 แผน, และกรองรายวิชา/ห้องพิเศษ
- **Print (`@media print`):** จัดหน้าอัตโนมัติเป็น A4 แนวนอน (`@page { size: A4 landscape; margin: 8mm; }`) ซิงก์ตามแผนเวลาที่เลือกอยู่

## 6. Anti-AI Slop Rules

- **ห้าม** ใช้ Gradient สีม่วง–น้ำเงิน/ชมพูบนพื้นหลังหรือปุ่ม
- **ห้าม** ใส่ Drop Shadow หนาฟุ้งทุกการ์ด (ใช้เส้นแบ่ง hairline `1px` เป็นหลัก)
- **ห้าม** ใช้ Emoji แทนไอคอนหรือใส่แอนิเมชันเด้งดึ๋ง (`animate-ping` / overshoot scale)
