// อ่านต้นฉบับ Google Docs ผ่าน Apps Script ตัวเดียวกับที่ใช้อัปโหลดรูป (อ่านอย่างเดียว)
import { UPLOAD_API_URL } from './uploadService'

export const manuscriptEnabled = !!UPLOAD_API_URL

async function get (params) {
  const res = await fetch(`${UPLOAD_API_URL}?${new URLSearchParams(params)}`, { cache: 'no-store' })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const data = await res.json()
  if (data?.error) throw new Error(data.error)
  return data
}

// { "NV01-S1V1": { id, title, updated }, "NV01-S1V1C03": {...} }
export const fetchDocList = () => get({ action: 'docs' })

// { id, title, updated, blocks: [{ t: 'h'|'p'|'li'|'hr'|'table'|'tab', ... }] }
export const fetchDoc = id => get({ action: 'doc', id })
