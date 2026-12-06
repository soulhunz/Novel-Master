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

// รูปร่างเสริมจาก Drive (ไฟล์ "ISL01-MC@ชื่อร่าง.png"): { "ISL01-MC": [{ name, fileId, frame }] }
export const imageVariants = reactive({})
// รูปจากแท็บ Character_Images: { "ISL01-MC": [{ imageId, name, url, order, plot, note }] }
export const sheetImages = reactive({})

// รายการจาก Apps Script: ค่าเป็น "<fileId>" หรือ { id?, f?, v?: [{ n, id, f? }] }
export function setDriveImages (map) {
  for (const o of [driveImages, imageFrames, imageVariants]) for (const k of Object.keys(o)) delete o[k]
  for (const [k, v] of Object.entries(map || {})) {
    if (typeof v === 'string') { driveImages[k] = v; continue }
    if (!v) continue
    if (v.id) { driveImages[k] = v.id; if (v.f) imageFrames[k] = v.f }
    if (Array.isArray(v.v) && v.v.length) imageVariants[k] = v.v.map(x => ({ name: x.n, fileId: x.id, frame: x.f || '' }))
  }
}

// แถวในแท็บ Character_Images: 0 Image ID, 1 Character ID, 2 ร่าง/ชื่อภาพ, 3 ลิงก์ภาพ, 4 ลำดับ, 5 ปรากฏตั้งแต่, 6 หมายเหตุ
export function setSheetImages (table) {
  for (const k of Object.keys(sheetImages)) delete sheetImages[k]
  for (const r of table?.rows || []) {
    const c = r.cells
    const owner = (c[1] || '').trim().toUpperCase()
    const url = normalizeImageUrl(c[3] || '')
    if (!owner || !url) continue
    ;(sheetImages[owner] ||= []).push({ imageId: c[0], name: c[2] || c[0], url, order: Number(c[4]) || 999, plot: c[5] || '', note: c[6] || '' })
  }
  for (const list of Object.values(sheetImages)) list.sort((a, b) => a.order - b.order)
}

// ทุกรูปของตัวละคร (รูปหลัก → ร่างใน Drive → รูปจากแท็บ Character_Images)
// slot: '' = รูปหลัก, ชื่อร่าง = รูปร่างใน Drive (อัปโหลด/ปรับ/ลบได้), null = รูปจากชีต (แก้ที่ชีต)
export function characterImages (id) {
  const key = (id || '').toUpperCase()
  const out = []
  const main = previewImages[key] || (driveImages[key] && driveImageUrl(driveImages[key]))
  out.push({ key: 'main', slot: '', name: 'รูปหลัก', src: main ? withFrame(main, imageFrames[key]) : '', frame: imageFrames[key] || '' })
  for (const v of imageVariants[key] || []) {
    const pk = key + '@' + v.name
    const src = previewImages[pk] || driveImageUrl(v.fileId)
    out.push({ key: 'v:' + v.name, slot: v.name, name: v.name, src: withFrame(src, v.frame), frame: v.frame })
  }
  for (const s of sheetImages[key] || []) {
    out.push({ key: 's:' + s.imageId, slot: null, name: s.name, src: s.url, plot: s.plot, note: s.note, imageId: s.imageId })
  }
  return out
}

export function driveImageUrl (fileId) {
  // ลิงก์รูปตรง (ลิงก์ drive.google.com/thumbnail ถูกเบราว์เซอร์บล็อกด้วย ORB)
  return `https://lh3.googleusercontent.com/d/${fileId}=w1200`
}

// รูปขนาดเต็ม (ไม่ตัดกรอบ) สำหรับดูรูปเต็ม — lh3 "=s0" = ไฟล์ขนาดจริง
export function fullImageUrl (src = '') {
  const { url } = splitFrame(src)
  return url.replace(/^(https:\/\/lh3\.googleusercontent\.com\/d\/[^=?#]+)=w\d+$/, '$1=s0')
}

// ลำดับความสำคัญ: ลิงก์ในคอลัมน์รูปของชีต → ไฟล์ใน Drive ที่ชื่อตรงกับรหัส
export function rowImage (row, headers) {
  const i = findImageCol(headers)
  const fromSheet = i >= 0 ? normalizeImageUrl(row.cells[i]) : ''
  if (fromSheet) return fromSheet
  const key = row.id && row.id.toUpperCase()
  if (key && previewImages[key]) return withFrame(previewImages[key], imageFrames[key])
  const fid = key && driveImages[key]
  if (fid) return withFrame(driveImageUrl(fid), imageFrames[key])
  // ไม่มีรูปหลัก → ใช้รูปร่างแรกใน Drive หรือรูปแรกจากแท็บ Character_Images
  const v = key && imageVariants[key]?.[0]
  if (v) return withFrame(driveImageUrl(v.fileId), v.frame)
  return (key && sheetImages[key]?.[0]?.url) || ''
}
