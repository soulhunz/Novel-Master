import { computed } from 'vue'
import { useNovelData } from './useNovelData'

// คอลัมน์ของแท็บ Novels / Plot_Outline (ลำดับคอลัมน์)
export const NV = { id: 0, title: 1, genre: 2, synopsis: 3, world: 4, status: 5, notes: 6 }
export const PL = { id: 0, novel: 1, season: 2, volume: 3, chapter: 4, title: 5, outline: 6, chars: 7, setting: 8, foreshadow: 9, status: 10, doc: 11 }

const normSeason = s => {
  const t = (s || '').trim()
  if (!t) return ''
  return /^\d+$/.test(t) ? `SS${t}` : t.toUpperCase().replace(/^S(?:S)?\s*(\d+)$/, 'SS$1')
}

export function useNovels () {
  const { tables } = useNovelData()

  const novels = computed(() => tables.value.novels?.rows || [])
  const plotHeaders = computed(() => tables.value.plot?.headers || [])
  const novelHeaders = computed(() => tables.value.novels?.headers || [])
  const hasSetup = computed(() => (tables.value.novels?.headers.length || 0) > 0)

  // โครงสร้าง: นิยาย → ซีซัน → เล่ม → ตอน (เรียงตามลำดับในชีต)
  function outlineOf (novelId) {
    const seasons = []
    const sMap = new Map()
    for (const r of tables.value.plot?.rows || []) {
      const c = r.cells
      if ((c[PL.novel] || '').trim().toUpperCase() !== novelId.toUpperCase()) continue
      const sKey = normSeason(c[PL.season]) || 'SS?'
      if (!sMap.has(sKey)) {
        const s = { key: sKey, intro: [], volumes: [], vMap: new Map() }
        sMap.set(sKey, s)
        seasons.push(s)
      }
      const season = sMap.get(sKey)
      const vol = (c[PL.volume] || '').trim()
      const ch = (c[PL.chapter] || '').trim()
      if (!vol && !ch) { season.intro.push(r); continue }
      const vKey = vol || '-'
      if (!season.vMap.has(vKey)) {
        const v = { key: vKey, info: null, chapters: [] }
        season.vMap.set(vKey, v)
        season.volumes.push(v)
      }
      const v = season.vMap.get(vKey)
      if (!ch && !v.info) v.info = r
      else v.chapters.push(r)
    }
    return seasons.map(({ vMap, ...s }) => s)
  }

  function plotCount (novelId) {
    return (tables.value.plot?.rows || []).filter(r => (r.cells[PL.novel] || '').toUpperCase() === novelId.toUpperCase()).length
  }

  return { novels, novelHeaders, plotHeaders, hasSetup, outlineOf, plotCount }
}
