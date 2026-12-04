import { SHEETS } from '@/config/sheets'

// ชื่อเต็มของรายการจากดัชนีรหัส
export function entityName (hit) {
  if (!hit) return ''
  if (hit.key === 'power') return hit.row.cells[1] || hit.row.id
  return hit.row.cells[SHEETS[hit.key]?.titleCol ?? 1] || hit.row.id
}

// ตัดชื่อภาษาอังกฤษในวงเล็บท้ายออก: "เกาะปราการเฟืองสมุทร (Gearwake Isle)" → "เกาะปราการเฟืองสมุทร"
export function shortName (name = '') {
  const s = name.replace(/\s*\([^()]*\)\s*$/, '').trim()
  return s || name
}
