import { reactive, ref } from 'vue'
import { manuscriptEnabled, fetchDocList, fetchDoc } from '@/services/manuscriptService'
import { chapterKey } from '@/utils/chapters'

const docs = reactive({})       // key → { id, title, updated }
const listLoading = ref(false)
const listError = ref(null)
let lastList = 0
let inflight = null
const docCache = new Map()      // docId → Promise<doc>

async function loadDocList ({ force = false } = {}) {
  if (!manuscriptEnabled) return
  if (inflight) return inflight
  if (!force && Date.now() - lastList < 30_000) return
  listLoading.value = true
  inflight = (async () => {
    try {
      const map = await fetchDocList()
      for (const k of Object.keys(docs)) delete docs[k]
      Object.assign(docs, map)
      listError.value = null
      lastList = Date.now()
    } catch (e) {
      listError.value = e.message || String(e)
    } finally {
      listLoading.value = false
      inflight = null
    }
  })()
  return inflight
}

function loadDoc (id, { force = false } = {}) {
  const meta = Object.values(docs).find(d => d.id === id)
  const cached = docCache.get(id)
  // ใช้แคชได้ถ้าไฟล์ไม่ได้ถูกแก้หลังจากที่โหลดไว้
  if (cached && !force && (!meta || cached.updated >= meta.updated)) return cached.promise
  const promise = fetchDoc(id)
  const entry = { promise, updated: meta?.updated || 0 }
  docCache.set(id, entry)
  promise.then(d => { entry.updated = d.updated || entry.updated }).catch(() => docCache.delete(id))
  return promise
}

// มีต้นฉบับของเล่มนี้ไหม (ทั้งเล่ม หรือรายตอนอย่างน้อย 1 ตอน)
const hasVolume = volKey => !!volKey && Object.keys(docs).some(k => k === volKey || k.startsWith(volKey + 'C'))
const hasChapter = (volKey, ch) => !!volKey && (!!docs[volKey] || !!docs[chapterKey(volKey, ch)])

export function useManuscripts () {
  return { enabled: manuscriptEnabled, docs, listLoading, listError, loadDocList, loadDoc, hasVolume, hasChapter }
}
