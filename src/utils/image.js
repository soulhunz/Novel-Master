import { reactive } from 'vue'

// คอลัมน์รูปภาพ: ถ้าในชีตมีหัวคอลัมน์ที่มีคำว่า "รูป" หรือ "Image" จะถูกใช้เป็นรูปของแถวนั้นอัตโนมัติ
// ("รูป" ต้องไม่ใช่ส่วนของคำอื่น เช่น "รูปแบบการต่อสู้", "รูปร่าง")
const IMAGE_HEADER = /(รูป(?!แบบ|ร่าง|ทรง|การณ์|ธรรม|พรรณ)|\b(?:image|img|picture|portrait|photo)\b)/i

export function findImageCol (headers = []) {
  return headers.findIndex(h => IMAGE_HEADER.test(h.full || h.th || ''))
}

// รองรับลิงก์ Google Drive (แปลงเป็นลิงก์ thumbnail ที่ฝังได้) และ URL รูปทั่วไป
export function normalizeImageUrl (url = '') {
  const u = url.trim()
  if (!u) return ''
  const m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/)
  if (m) return driveImageUrl(m[1])
  // ช่องที่ไม่ใช่ลิงก์รูป (ข้อความทั่วไป) → ไม่ใช้ เพื่อให้ไปใช้รูปจาก Drive แทน
  return /^(?:https?:|data:image\/)/i.test(u) ? u : ''
}

// รูปจากโฟลเดอร์ Google Drive ที่ตั้งชื่อไฟล์เป็นรหัส: { "ISL01-MC": "<fileId>" }
export const driveImages = reactive({})

// รูปที่เพิ่งอัปโหลดจากหน้าเว็บ (data URL) — แสดงทันทีโดยไม่ต้องรอ Drive
export const previewImages = reactive({})

// กรอบการแสดงผลของรูป (ซูม / จุดโฟกัส) เก็บไว้ในคำอธิบายไฟล์ Drive: { "ISL01-MC": "1.8,40,30" }
// ไฟล์จริงยังเป็นขนาดเต็ม — กรอบใช้แค่ตอนแสดงผล
export const imageFrames = reactive({})

// "z,x,y" ↔ { z, x, y } (z = ซูม ≥ 1, x/y = จุดโฟกัส 0–100 %)
export const DEFAULT_FRAME = Object.freeze({ z: 1, x: 50, y: 50 })
export function parseFrame (s) {
  const n = String(s || '').split(',').map(Number)
  if (n.length !== 3 || n.some(v => !Number.isFinite(v))) return { ...DEFAULT_FRAME }
  return { z: Math.min(6, Math.max(1, n[0])), x: Math.min(100, Math.max(0, n[1])), y: Math.min(100, Math.max(0, n[2])) }
}
export function frameString (f) {
  if (!f || (f.z === 1 && f.x === 50 && f.y === 50)) return ''
  return [+f.z.toFixed(3), +f.x.toFixed(2), +f.y.toFixed(2)].join(',')
}

// แนบกรอบไว้ท้าย URL เป็น "#f=z,x,y" เพื่อให้ทุกที่ที่ใช้ EntityImage แสดงกรอบเดียวกันโดยอัตโนมัติ
export const withFrame = (url, f) => (url && f ? `${url}#f=${f}` : url)
export function splitFrame (src = '') {
  const m = String(src).match(/^(.*)#f=([\d.,]+)$/)
  return m ? { url: m[1], frame: parseFrame(m[2]) } : { url: src, frame: null }
}

// รายการจาก Apps Script: ค่าเป็น "<fileId>" หรือ { id, f }
export function setDriveImages (map) {
  for (const k of Object.keys(driveImages)) delete driveImages[k]
  for (const k of Object.keys(imageFrames)) delete imageFrames[k]
  for (const [k, v] of Object.entries(map || {})) {
    if (typeof v === 'string') driveImages[k] = v
    else if (v && v.id) { driveImages[k] = v.id; if (v.f) imageFrames[k] = v.f }
  }
}

export function driveImageUrl (fileId) {
  // ลิงก์รูปตรง (ลิงก์ drive.google.com/thumbnail ถูกเบราว์เซอร์บล็อกด้วย ORB)
  return `https://lh3.googleusercontent.com/d/${fileId}=w1200`
}

// ลำดับความสำคัญ: ลิงก์ในคอลัมน์รูปของชีต → ไฟล์ใน Drive ที่ชื่อตรงกับรหัส
export function rowImage (row, headers) {
  const i = findImageCol(headers)
  const fromSheet = i >= 0 ? normalizeImageUrl(row.cells[i]) : ''
  if (fromSheet) return fromSheet
  const key = row.id && row.id.toUpperCase()
  if (key && previewImages[key]) return withFrame(previewImages[key], imageFrames[key])
  const fid = key && driveImages[key]
  return fid ? withFrame(driveImageUrl(fid), imageFrames[key]) : ''
}
