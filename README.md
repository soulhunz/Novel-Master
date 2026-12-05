# Novel Master

เว็บแสดงคลังข้อมูลนิยาย (Vue 3 + Quasar 2 + Vite) ดึงข้อมูลสดจาก Google Sheet

## เริ่มใช้งาน

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # ไฟล์ static อยู่ใน dist/
```

## Google Sheet

- ตั้งค่า Sheet ID ใน `.env` → `VITE_SHEET_ID=...`
- ชีตต้องแชร์แบบ **Anyone with the link → Viewer** (แอปอ่านผ่าน endpoint CSV ของ Google โดยไม่ต้องใช้ API key)
- แก้ข้อมูลในชีต แล้วกดปุ่ม ⟳ บนแถบด้านบนเพื่อดึงข้อมูลใหม่ (มีแคชใน localStorage ให้เปิดเร็ว)

| แท็บในชีต | หน้าในแอป |
|---|---|
| Islands_World | เกาะ / โลก |
| Characters | ตัวละคร |
| Races | เผ่าพันธุ์ |
| Factions | ขั้วอำนาจ / องค์กร |
| Monsters *(เสริม)* | มอนสเตอร์ (รหัส MON-001) |
| Cross_Links | ความเชื่อมโยง |
| Skills | สกิล (ตาราง + ตัวกรอง) |
| Plot_Timeline | ไทม์ไลน์ |
| Power_System | ระบบพลัง (หลายตารางย่อย คั่นด้วยแถวหัวข้อ) |
| Novels *(เสริม)* | รายชื่อนิยาย — แต่ละเรื่องขึ้นในเมนู "นิยาย" |
| Plot_Outline *(เสริม)* | โครงเรื่อง: นิยาย → ซีซัน → เล่ม → ตอน |

**Plot_Outline:** เว้นเล่มและตอนว่าง = เรื่องย่อซีซัน, เว้นตอนว่าง = เรื่องย่อเล่ม, ใส่ครบ = รายตอน — Novel ID ต้องตรงกับแท็บ Novels (เช่น `NV01`)

### ต้นฉบับนิยาย (Google Docs)

หน้าเว็บอ่านต้นฉบับจาก Google Docs ผ่าน Apps Script (อ่านอย่างเดียว) — หน้า `#/read/NV01-S1V1` และปุ่ม "อ่านต้นฉบับ"/"อ่าน" ในหน้านิยาย

- **วางลิงก์** ในคอลัมน์ L `ลิงก์ต้นฉบับ (Doc)` ของ Plot_Outline ที่แถวเล่ม (ทั้งเล่ม) หรือแถวตอน (รายตอน) หรือ
- **ใส่ไฟล์** ในโฟลเดอร์ `ต้นฉบับ (Manuscripts)` (สร้างโดย `setupNovelTabs`) ชื่อไฟล์มีรหัส เช่น `NV01 - SS1 เล่ม 1: ...`, `NV01-S1V1`, `NV01-S1V1C03` (เฉพาะตอน), `NV00 - SS0` (ทั้งซีซัน), `NV00 - ชื่อเรื่อง` (ทั้งเรื่อง) — ไม่ต้องใส่ลิงก์ในชีต
- ไฟล์ทั้งเล่มแบ่งบทด้วยหัวข้อ `บทที่ N` (หรือ บทนำ/บทส่งท้าย) หรือแยกเป็น Tab ของ Docs
- ⚠️ เว็บเป็นสาธารณะ — ต้นฉบับที่ใส่ไว้จะอ่านได้โดยทุกคนที่เข้าเว็บ

**คอลัมน์แรกของทุกแท็บคือรหัส (ID)** — ข้อความใดที่มีรหัส เช่น `RAC01`, `FAC03`, `ISL01-MC`, `TEC-001`, `SRC-MNA`
จะกลายเป็นลิงก์คลิกได้ และหน้ารายละเอียดจะแสดง "ถูกอ้างอิงใน" ให้อัตโนมัติ

## เพิ่ม/แก้แท็บ

ตั้งค่าอยู่ที่ [src/config/sheets.js](src/config/sheets.js) — ระบุชื่อแท็บ ไอคอน สี และคอลัมน์ที่ใช้เป็นชื่อเรื่อง/คำอธิบาย (ใช้ลำดับคอลัมน์เริ่มที่ 0)
ถ้าเพิ่มรูปแบบรหัสใหม่ ให้แก้ `ID_PATTERN` ในไฟล์เดียวกัน

## รูปตัวละคร / รูปอื่นๆ

มี 2 วิธี (ใช้ร่วมกันได้ — ลิงก์ในชีตมีความสำคัญกว่า)

1. **โฟลเดอร์ Google Drive (อัตโนมัติ)** — ตั้งค่าใน `.env` → `DRIVE_IMAGE_FOLDERS=<folderId>`
   - แชร์โฟลเดอร์แบบ Anyone with the link → Viewer
   - ตั้งชื่อไฟล์ขึ้นต้นด้วยรหัส เช่น `ISL01-MC.jpg`, `ISL01-ALY คีรา.png`, `RAC04.webp`, `FAC01.jpg`
   - รองรับโฟลเดอร์ย่อย และไฟล์ .jpg .jpeg .png .webp .gif .avif
   - ตอน `npm run dev` อัปโหลดรูปแล้วกด ⟳ ในแอปได้เลย / ตอน `npm run build` รายชื่อรูปจะถูกดึงครั้งเดียว (อัปโหลดรูปใหม่ต้อง build ใหม่)
2. **คอลัมน์รูปในชีต** — เพิ่มคอลัมน์ `รูป (Image)` ไว้ท้ายแท็บ แล้ววางลิงก์รูป (ลิงก์ Google Drive ใช้ได้)

## Deploy (GitHub Pages)

push ขึ้น `main` แล้ว GitHub Actions จะ build และ deploy ให้อัตโนมัติ ([.github/workflows/deploy.yml](.github/workflows/deploy.yml))

ตั้งค่าครั้งแรกใน GitHub repo:
1. **Settings → Pages → Build and deployment → Source: GitHub Actions**
2. **Settings → Secrets and variables → Actions → Variables** เพิ่ม
   - `VITE_SHEET_ID` — ID ของ Google Sheet
   - `DRIVE_IMAGE_FOLDERS` — ID โฟลเดอร์รูปใน Drive
   - `VITE_UPLOAD_API_URL` — URL ของ Apps Script (ถ้าต้องการอัปโหลดรูปจากเว็บ)

> หมายเหตุ: URL ของ Apps Script จะอยู่ในไฟล์ JS ของเว็บที่ deploy แล้ว (เบราว์เซอร์ต้องใช้เรียก) — การป้องกันอยู่ที่ `UPLOAD_KEY`
