// คีย์ต้นฉบับ: NV01-S1V1 (ทั้งเล่ม) / NV01-S1V1C03 (เฉพาะตอน)
const pad2 = n => String(Number(n)).padStart(2, '0')
const num = s => { const m = String(s ?? '').match(/\d+/); return m ? Number(m[0]) : null }

export function volumeKey (novelId, season, volume) {
  const n = num(novelId); const s = num(season); const v = num(volume)
  return n == null || s == null || v == null ? null : `NV${pad2(n)}-S${s}V${v}`
}
// ต้นฉบับทั้งซีซัน (NV00-S0) / ทั้งเรื่อง (NV00)
export function seasonKey (novelId, season) {
  const n = num(novelId); const s = num(season)
  return n == null || s == null ? null : `NV${pad2(n)}-S${s}`
}
export function novelKey (novelId) {
  const n = num(novelId)
  return n == null ? null : `NV${pad2(n)}`
}
export const chapterKey = (volKey, ch) => `${volKey}C${pad2(ch)}`
// volKey = คีย์ของไฟล์ทั้งก้อน (ไม่รวมตอน) — season/volume เป็น null ได้
export function parseKey (key) {
  const m = String(key).toUpperCase().match(/^NV(\d+)(?:-S(\d+)(?:V(\d+)(?:C(\d+))?)?)?$/)
  if (!m) return null
  const novel = `NV${pad2(m[1])}`
  const season = m[2] != null ? `SS${Number(m[2])}` : null
  const volume = m[3] != null ? String(Number(m[3])) : null
  const volKey = novel + (season ? `-S${Number(m[2])}` : '') + (volume ? `V${volume}` : '')
  return { novel, season, volume, volKey, chapter: m[4] ? Number(m[4]) : null }
}

const thaiDigits = s => String(s).replace(/[๐-๙]/g, d => '๐๑๒๓๔๕๖๗๘๙'.indexOf(d))
const plain = html => thaiDigits(String(html || '').replace(/<br>/g, ' ').replace(/<[^>]+>/g, '')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')).trim()

export const PROLOGUE = 0
export const EPILOGUE = 9999
const CH_RE = /^(?:บทที่|ตอนที่|บท|ตอน|chapter|ch\.?)\s*(\d+)/i
const PRO_RE = /^(?:บทนำ|ปฐมบท|อารัมภบท|prologue)/i
const EPI_RE = /^(?:บทส่งท้าย|ปัจฉิมบท|epilogue)/i

// คืนเลขบทถ้า block นี้คือหัวบท (หัวข้อ หรือย่อหน้าสั้นๆ ที่ขึ้นต้นด้วย "บทที่ N")
function chapterNumber (b) {
  if (b.t !== 'h' && b.t !== 'p' && b.t !== 'tab') return null
  const t = plain(b.h)
  if (b.t === 'p' && t.length > 80) return null
  const m = t.match(CH_RE)
  if (m) return Number(m[1])
  if (PRO_RE.test(t)) return PROLOGUE
  if (EPI_RE.test(t)) return EPILOGUE
  return null
}

export function chapterLabel (n) {
  if (n === PROLOGUE) return 'บทนำ'
  if (n === EPILOGUE) return 'บทส่งท้าย'
  return `บทที่ ${n}`
}

export const isChapterHeading = b => chapterNumber(b) !== null

// แบ่งเนื้อหาของ Doc เป็นบท → [{ n, title, blocks }]
export function splitChapters (blocks, fallbackTitle = '') {
  const used = new Set()
  const uniq = n => { while (used.has(n)) n++; used.add(n); return n }
  const make = (marks, numOf) => {
    const out = []
    const front = blocks.slice(0, marks[0]).filter(b => b.t !== 'h' && b.t !== 'tab')
    marks.forEach((start, i) => {
      const head = blocks[start]
      const body = blocks.slice(start + 1, marks[i + 1] ?? blocks.length)
      out.push({ n: uniq(numOf(head, i)), title: plain(head.h), blocks: i === 0 ? [...front, ...body] : body })
    })
    return out
  }

  // 1) แยกด้วย Tab ของ Google Docs
  const tabs = blocks.map((b, i) => (b.t === 'tab' ? i : -1)).filter(i => i >= 0)
  if (tabs.length > 1) return make(tabs, (b, i) => chapterNumber(b) ?? i + 1)

  // 2) หัวข้อ "บทที่ N" / บทนำ / บทส่งท้าย
  const marks = blocks.map((b, i) => (chapterNumber(b) !== null ? i : -1)).filter(i => i >= 0)
  if (marks.length) return make(marks, b => chapterNumber(b))

  // 3) หัวข้อระดับที่ซ้ำกันมากที่สุด (ไม่นับ Title)
  const count = {}
  blocks.forEach(b => { if (b.t === 'h' && b.l >= 1 && b.l <= 3) count[b.l] = (count[b.l] || 0) + 1 })
  const level = Object.keys(count).map(Number).filter(l => count[l] >= 2).sort((a, b) => count[b] - count[a] || a - b)[0]
  if (level) {
    const hm = blocks.map((b, i) => (b.t === 'h' && b.l === level ? i : -1)).filter(i => i >= 0)
    return make(hm, (b, i) => i + 1)
  }

  // 4) ทั้งไฟล์ = 1 บท
  return [{ n: uniq(1), title: fallbackTitle, blocks: blocks.filter(b => !(b.t === 'h' && b.l === 0)) }]
}
