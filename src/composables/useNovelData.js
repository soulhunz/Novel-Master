import { reactive, computed, watch } from 'vue'
import { SHEETS } from '@/config/sheets'
import { fetchSheetRaw, toTable, toSections } from '@/services/sheetService'
import { setDriveImages, setSheetImages } from '@/utils/image'
import { uploadEnabled, listUploadedImages } from '@/services/uploadService'

const CACHE_KEY = 'novel-master:cache:v1'

const state = reactive({
  raw: {},        // key -> raw 2D array
  loading: false,
  error: null,
  loadedAt: null
})

// โหลดแคชจาก localStorage เพื่อให้เปิดเร็ว (ถ้ามี) แล้วค่อยรีเฟรชจากชีต
try {
  const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null')
  if (cached?.raw) {
    state.raw = cached.raw
    state.loadedAt = cached.loadedAt
  }
} catch { /* ignore */ }

let inflight = null

// รายชื่อรูปจาก Google Drive — ถ้าตั้งค่า Apps Script ไว้จะดึงสดจากสคริปต์ (ใช้ได้ทั้ง dev และเว็บที่ deploy แล้ว)
// ไม่อย่างนั้นใช้ drive-images.json ที่สร้างโดย vite-plugins/driveImages.js
async function loadDriveImages () {
  try {
    let map
    if (uploadEnabled) {
      map = await listUploadedImages()
    } else {
      const res = await fetch(`${import.meta.env.BASE_URL}drive-images.json`, { cache: 'no-store' })
      if (!res.ok) return
      map = await res.json()
    }
    if (map && !map.error) setDriveImages(map)
  } catch { /* ignore */ }
}

// กลับมาที่แท็บนี้ (เช่น หลังอัปโหลดรูปใน Drive) → ดึงรายชื่อรูปใหม่ (ไม่เกินทุก 15 วินาที)
let lastImageCheck = 0
if (typeof window !== 'undefined') {
  window.addEventListener('focus', () => {
    if (Date.now() - lastImageCheck < 15_000) return
    lastImageCheck = Date.now()
    loadDriveImages()
  })
}

async function loadAll ({ force = false } = {}) {
  if (inflight) return inflight
  loadDriveImages() // ดึงรายชื่อรูปใหม่ทุกครั้ง (เปิดหน้า / กด ⟳) เพื่อให้เห็นรูปที่เพิ่งเพิ่มใน Drive
  if (!force && state.loadedAt && Date.now() - state.loadedAt < 60_000) return
  state.loading = true
  state.error = null
  inflight = (async () => {
    try {
      const entries = await Promise.all(
        Object.entries(SHEETS).map(async ([key, def]) => {
          if (!def.optional) return [key, await fetchSheetRaw(def.sheet)]
          // แท็บเสริม: ถ้าไม่มีในชีต Google จะส่งแท็บแรกกลับมาแทน → ตรวจหัวคอลัมน์ก่อนใช้
          try {
            const raw = await fetchSheetRaw(def.sheet)
            return [key, def.expectHeader.test(raw[0]?.[0] || '') ? raw : []]
          } catch { return [key, []] }
        })
      )
      state.raw = Object.fromEntries(entries)
      state.loadedAt = Date.now()
      try { localStorage.setItem(CACHE_KEY, JSON.stringify({ raw: state.raw, loadedAt: state.loadedAt })) } catch { /* quota */ }
    } catch (e) {
      state.error = e.message || String(e)
    } finally {
      state.loading = false
      inflight = null
    }
  })()
  return inflight
}

const tables = computed(() => {
  const out = {}
  for (const key of Object.keys(SHEETS)) {
    if (key === 'power') continue
    out[key] = toTable(state.raw[key] || [])
  }
  return out
})

const powerSections = computed(() => toSections(state.raw.power || []))

// รูปหลายร่างจากแท็บ Character_Images
watch(() => tables.value.images, t => setSheetImages(t), { immediate: true })

// ดัชนีรหัส → { key, row } ใช้สำหรับคลิกลิงก์ข้ามตาราง
const idIndex = computed(() => {
  const idx = new Map()
  for (const [key, t] of Object.entries(tables.value)) {
    if (key === 'timeline') continue
    for (const row of t.rows) if (row.id) idx.set(row.id, { key, row })
  }
  for (const s of powerSections.value) {
    for (const r of s.rows) {
      if (/^SRC-[A-Z]{3}$/.test(r[0])) {
        idx.set(r[0], { key: 'power', row: { id: r[0], cells: r }, headers: s.headers })
      }
    }
  }
  return idx
})

export function useNovelData () {
  return { state, loadAll, tables, powerSections, idIndex }
}
