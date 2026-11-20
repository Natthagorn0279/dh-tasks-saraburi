# DH Tasks

ระบบรับและติดตามงานของกลุ่มงานสุขภาพดิจิทัล

Next.js 16 (App Router) + PostgreSQL, ล็อกอินด้วย session cookie, ไม่ใช้ ORM (SQL ตรงผ่าน `pg`)

## สิ่งที่มี

| หน้า | ใครใช้ได้ | ทำอะไร |
|---|---|---|
| `/tasks`, `/tasks/new`, `/tasks/[id]` | ทุกสิทธิ์ | บันทึก Ticket หรืองานประจำวัน, อัปเดตสถานะ |
| `/report` (+ CSV) | ทุกสิทธิ์ | รายงานกิจกรรมแยกรายวัน รวม Ticket และงานประจำวัน |
| `/dashboard` | หัวหน้างาน, ผู้ดูแล | จำนวนงาน, เวลาแก้ไขเฉลี่ย, ปริมาณงานรายวัน, หมวดหมู่, ชั่วโมงแยกคน |
| `/admin/users`, `/admin/categories` | ผู้ดูแลระบบ | จัดการผู้ใช้และหมวดหมู่ |

สิทธิ์: เจ้าหน้าที่ (STAFF) เห็นเฉพาะงานที่ตัวเองบันทึกหรือรับผิดชอบ และเห็นคิว Ticket ที่ยังไม่มีผู้รับ (กด "รับงาน" เพื่อรับ), หัวหน้างาน (MANAGER) เห็นทั้งหมดและมอบหมายงานได้, ผู้ดูแล (ADMIN) จัดการผู้ใช้เพิ่มได้

## รันบนเครื่องพัฒนา

```bash
cp .env.example .env        # แก้ SESSION_SECRET และ SEED_ADMIN_PASSWORD
docker compose up -d        # Postgres สำหรับ dev
npm install
npm run db:migrate
npm run db:seed             # สร้างผู้ดูแลคนแรกและหมวดหมู่ตั้งต้น
npm run dev
```

## Deploy (Ubuntu + Nginx)

1. ฐานข้อมูลของแอปนี้รันเป็น Docker container แยก `dh-tasks-db` (Postgres 16, bind `127.0.0.1:5433`, volume `dh-tasks-pgdata`) บน 10.0.120.17 สร้างไว้แล้ว ไม่ใช้ Postgres ตัวที่ใช้ร่วมกับแอปอื่น `DATABASE_URL` อยู่ในไฟล์ `~/dh-tasks-database-url.env` ของผู้ใช้ `a2554` (สิทธิ์ 600)
2. คัดลอกโปรเจกต์ไปที่ `/opt/dh-tasks/src` และสร้าง `/opt/dh-tasks/.env` จาก `.env.example` โดยต้องตั้งค่าเหล่านี้:
   - `DATABASE_URL` ชี้ไปที่ฐานข้อมูลข้อ 1
   - `SESSION_SECRET` สุ่มด้วย `openssl rand -base64 32` (แอปจะไม่เริ่มทำงานถ้ายังเป็นค่าตัวอย่าง)
   - `SEED_ADMIN_PASSWORD` ใช้ครั้งแรกครั้งเดียว ลบออกจาก `.env` หลังรัน deploy แล้ว
   - `COOKIE_SECURE=true` ถ้าเข้าผ่าน HTTPS, `NEXT_PUBLIC_BASE_PATH` ถ้าใช้ subpath (เช่น `/dh-tasks`)
3. `sudo cp deploy/dh-tasks.service /etc/systemd/system/ && sudo systemctl enable dh-tasks`
4. ในโฟลเดอร์ `/opt/dh-tasks/src` รัน `deploy/deploy.sh` (build, migration, รีสตาร์ตบริการ)
5. เพิ่ม `deploy/nginx-dh-tasks.conf` ใน server block เดิม แล้ว `sudo nginx -t && sudo systemctl reload nginx`

ตรวจสองจุดนี้บนเซิร์ฟเวอร์จริงก่อน:

- ต้องใช้ Node 20.9 ขึ้นไป (`node -v`) และ `dh-tasks.service` เรียก `/usr/bin/node` ถ้า node อยู่ที่อื่น (`which node`) ให้แก้บรรทัด `ExecStart` Ubuntu 22.04 ที่ลงจาก apt ปกติเก่าเกินไป ให้ติดตั้งจาก NodeSource
- พอร์ต `3500` ต้องว่าง (`ss -ltnp`) และตรงกันทั้งใน `dh-tasks.service` กับ Nginx

ฟอนต์ไทยฝังมากับแพ็กเกจ จึงไม่ต้องต่ออินเทอร์เน็ตตอน build

## ข้อจำกัดที่รู้

- ยังไม่มีการจำกัดจำนวนครั้งที่ล็อกอินผิด ควรจำกัดที่ Nginx (`limit_req`) ถ้าเข้าถึงได้จากนอกเครือข่ายภายใน
- Session เป็น JWT อายุ 8 ชั่วโมง ตรวจสถานะผู้ใช้กับฐานข้อมูลทุกคำขอ (ปิดผู้ใช้แล้วมีผลทันที) แต่ยังไม่มีปุ่ม "ออกจากระบบทุกเครื่อง"
- ยังไม่มีไฟล์แนบและคอมเมนต์ใน Ticket
