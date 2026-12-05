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

export function driveImageUrl (fileId) {
  // ลิงก์รูปตรง (ลิงก์ drive.google.com/thumbnail ถูกเบราว์เซอร์บล็อกด้วย ORB)
  return `https://lh3.googleusercontent.com/d/${fileId}=w800`
}

// ลำดับความสำคัญ: ลิงก์ในคอลัมน์รูปของชีต → ไฟล์ใน Drive ที่ชื่อตรงกับรหัส
export function rowImage (row, headers) {
  const i = findImageCol(headers)
  const fromSheet = i >= 0 ? normalizeImageUrl(row.cells[i]) : ''
  if (fromSheet) return fromSheet
  const key = row.id && row.id.toUpperCase()
  if (key && previewImages[key]) return previewImages[key]
  const fid = key && driveImages[key]
  return fid ? driveImageUrl(fid) : ''
}
