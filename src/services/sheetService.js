import Papa from 'papaparse'
import { SHEET_ID } from '@/config/sheets'

// ดึงข้อมูลแท็บเป็น CSV ผ่าน endpoint gviz (ชีตต้องแชร์แบบ Anyone with the link)
// headers=1: บังคับให้หัวตารางมีแถวเดียว — ไม่งั้น gviz เดาเองและอาจรวมแถวข้อมูลแรกๆ เข้าไปในหัวตาราง
export function sheetCsvUrl (sheetName) {
  return `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(sheetName)}`
}

export async function fetchSheetRaw (sheetName) {
  const res = await fetch(sheetCsvUrl(sheetName), { cache: 'no-store' })
  if (!res.ok) throw new Error(`โหลดแท็บ ${sheetName} ไม่สำเร็จ (HTTP ${res.status})`)
  const text = await res.text()
  const { data } = Papa.parse(text, { skipEmptyLines: 'greedy' })
  return data.map(row => row.map(c => (c ?? '').trim()))
}

// แยกหัวคอลัมน์ "ชื่อไทย (English)" → { th, en }
export function splitHeader (h = '') {
  const m = h.match(/^(.*?)\s*\(([^()]*)\)\s*$/)
  return m ? { th: m[1].trim(), en: m[2].trim(), full: h } : { th: h, en: '', full: h }
}

// แปลงเป็น { headers, rows } โดยแถวแรกเป็นหัวตาราง และตัดแถวว่าง
export function toTable (raw) {
  const [head = [], ...body] = raw
  const headers = head.map(splitHeader)
  const rows = body
    .filter(r => r.some(c => c !== ''))
    .map(cells => ({ id: cells[0], cells }))
  return { headers, rows }
}

// Power_System ประกอบด้วยหลายตารางย่อย: แถวหัวข้อ (มีแค่ช่องแรก) → แถวหัวตาราง → แถวข้อมูล
export function toSections (raw) {
  const sections = []
  let cur = null
  for (const row of raw) {
    const filled = row.filter(c => c !== '').length
    if (filled === 0) continue
    if (filled === 1 && row[0]) {
      cur = { title: splitHeader(row[0]), headers: null, rows: [] }
      sections.push(cur)
      continue
    }
    if (!cur) {
      cur = { title: { th: '', en: '' }, headers: null, rows: [] }
      sections.push(cur)
    }
    if (!cur.headers) {
      const w = row.findLastIndex(c => c !== '') + 1
      cur.headers = row.slice(0, w).map(splitHeader)
    } else {
      cur.rows.push(row.slice(0, cur.headers.length))
    }
  }
  return sections
}
