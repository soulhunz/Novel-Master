// อัปโหลดรูปผ่าน Google Apps Script (ดู apps-script/Code.gs)
export const UPLOAD_API_URL = import.meta.env.VITE_UPLOAD_API_URL || ''
export const uploadEnabled = !!UPLOAD_API_URL
// ต้องตรงกับ VERSION ใน apps-script/Code.gs — เพิ่มทั้งสองที่พร้อมกันเมื่อแก้ Apps Script
export const EXPECTED_SCRIPT_VERSION = '1.7.0'

const KEY_STORAGE = 'novel-master:upload-key'
export const getUploadKey = () => { try { return localStorage.getItem(KEY_STORAGE) || '' } catch { return '' } }
export const setUploadKey = k => { try { k ? localStorage.setItem(KEY_STORAGE, k) : localStorage.removeItem(KEY_STORAGE) } catch { /* ignore */ } }

// เก็บรูปขนาดเต็ม — ย่อเฉพาะรูปที่ด้านยาวเกิน 2560px (การซูม/ครอปเป็นแค่กรอบการแสดงผล ไม่ได้ตัดไฟล์จริง)
export async function resizeImage (file, maxSide = 2560, quality = 0.92) {
  if (file.type === 'image/gif') return readAsDataUrl(file) // เก็บภาพเคลื่อนไหวไว้
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const w = Math.round(bitmap.width * scale)
  const h = Math.round(bitmap.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h)
  bitmap.close?.()
  const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg'
  return canvas.toDataURL(type, quality)
}

function readAsDataUrl (file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result)
    r.onerror = reject
    r.readAsDataURL(file)
  })
}

// ใช้ Content-Type text/plain (ค่าเริ่มต้นของ string body) เพื่อเลี่ยง CORS preflight ของ Apps Script
async function post (body) {
  const res = await fetch(UPLOAD_API_URL, { method: 'POST', body: JSON.stringify(body) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

// variant = ชื่อร่าง ('' = รูปหลัก) — ร่างต้องใช้ Apps Script 1.7.0 ขึ้นไป
export const uploadImage = (id, dataUrl, key, frame = '', variant = '') => post({ key, id, data: dataUrl, frame, variant })

// เปลี่ยนเฉพาะกรอบการแสดงผลของรูปที่มีอยู่แล้ว (Apps Script 1.6.0 ขึ้นไป)
export const saveImageFrame = (id, frame, key, variant = '') => post({ key, action: 'frame', id, frame, variant })

// ลบรูปร่างเสริม (ย้ายลงถังขยะ Drive)
export const deleteImageVariant = (id, variant, key) => post({ key, action: 'delete', id, variant })

export async function listUploadedImages () {
  const res = await fetch(`${UPLOAD_API_URL}?action=list`, { cache: 'no-store' })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

// เวอร์ชันของ Apps Script ที่ deploy อยู่ (สคริปต์เก่ากว่า 1.4.0 ไม่มี action นี้ → null)
export async function fetchScriptVersion () {
  if (!UPLOAD_API_URL) return null
  try {
    const res = await fetch(`${UPLOAD_API_URL}?action=version`, { cache: 'no-store' })
    const data = await res.json()
    return data?.version || null
  } catch { return null }
}
