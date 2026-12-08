import { computed, reactive } from 'vue'
import { useNovelData } from '@/composables/useNovelData'
import { PL } from '@/composables/useNovels'
import { SHEETS } from '@/config/sheets'
import { localAnalysis, MODES, retrieveEvidence, SOURCE_TABLES, versionOf } from '@/services/aiAnalyst'

// Draft_Story_02 retains the original S01 identifiers for Lucien's story.
const novelId = id => id === 'S01' ? 'NV02' : id
const partNumber = value => /^\d+$/.test(value || '') ? String(Number(value)) : value || ''
const sceneContentColumns = new Set([
  'location_time', 'visual_direction', 'events_result', 'characters', 'audio_cues',
  'scene_purpose', 'revealed_or_hidden', 'transition', 'needs_to_add', 'editorial_note'
])

export function useAnalystSources (saved, outline, reference) {
  const { state, tables } = useNovelData()
  const selection = reactive({
    novel: '', chapter: '', scene: '', mode: 'balanced', testRules: false, realName: '',
    ...saved
  })
  if (!Object.hasOwn(MODES, selection.mode)) selection.mode = 'balanced'

  const allScenes = computed(() => {
    const table = tables.value.webScenes
    const column = name => table.headers.findIndex(header => header.full === name)
    const cells = table.rows.map(row => {
      const get = name => row.cells[column(name)] || ''
      const chapter = partNumber(get('chapter_no'))
      const volume = partNumber(get('volume_no'))
      return {
        value: row.id, novel: novelId(get('story_id')), volume, chapter,
        label: get('scene_title') || row.id,
        text: row.cells.map((cell, index) => cell && sceneContentColumns.has(table.headers[index]?.full) &&
          `${table.headers[index].full}: ${cell}`)
          .filter(Boolean).join('\n')
      }
    })
    const ids = new Set(cells.map(scene => scene.value))
    const legacy = tables.value.draftStoryboards
    const { groupCol, titleCol } = SHEETS.draftStoryboards
    for (const row of legacy.rows) {
      if (ids.has(row.id)) continue
      const [story, ...parts] = (row.cells[groupCol] || '').split(/\s*\|\s*/)
      const details = parts.join(' ')
      cells.push({
        value: row.id, novel: novelId(row.id.match(/^(NV\d+|S\d+)-/)?.[1] || story?.split(/\s/)[0]),
        volume: partNumber(details.match(/เล่ม\s*(\d+)/)?.[1] || row.id.match(/-V(\d+)/i)?.[1]),
        chapter: partNumber(details.match(/บท(?:ที่)?\s*(\d+)/)?.[1] || row.id.match(/-C(\d+)/i)?.[1]),
        label: row.cells[titleCol] || row.id,
        text: row.cells.map((cell, index) => cell && /เหตุการณ์|ผลลัพธ์|ภาพ|ตัวละคร|อารมณ์|บทสนทนา/.test(legacy.headers[index]?.full) &&
          `${legacy.headers[index].full}: ${cell}`).filter(Boolean).join('\n')
      })
    }
    return cells.filter(scene => scene.value && scene.novel && scene.chapter)
  })

  const novels = computed(() => {
    const options = new Map(tables.value.novels.rows.map(row => [row.id, row.cells[1] || row.id]))
    for (const row of tables.value.plot.rows) {
      const id = row.cells[PL.novel]
      if (id && !options.has(id)) options.set(id, id)
    }
    for (const scene of allScenes.value) {
      if (!options.has(scene.novel)) options.set(scene.novel, scene.novel)
    }
    return [...options].map(([value, label]) => ({ value, label }))
  })

  const chapters = computed(() => {
    if (!selection.novel) return []
    const options = new Map()
    for (const { id, cells } of tables.value.plot.rows) {
      const chapter = partNumber(cells[PL.chapter])
      if (!chapter || cells[PL.novel] !== selection.novel) continue
      const volume = partNumber(cells[PL.volume])
      const key = JSON.stringify([cells[PL.season], volume, chapter])
      options.set(key, {
        value: key, chapter, volume, id, text: cells[PL.outline] || '',
        label: [cells[PL.season] && `ซีซัน ${cells[PL.season]}`, volume && `เล่ม ${volume}`,
          `บท ${chapter}`, cells[PL.title]].filter(Boolean).join(' · ')
      })
    }
    for (const scene of allScenes.value) {
      if (scene.novel !== selection.novel) continue
      if ([...options.values()].some(option => (!scene.volume || option.volume === scene.volume) && option.chapter === scene.chapter)) continue
      const key = JSON.stringify(['', scene.volume, scene.chapter])
      options.set(key, {
        value: key, chapter: scene.chapter, volume: scene.volume,
        label: [scene.volume && `เล่ม ${scene.volume}`, `บท ${scene.chapter}`].filter(Boolean).join(' · ')
      })
    }
    return [...options.values()]
  })

  const chapter = computed(() => chapters.value.find(option => option.value === selection.chapter))
  const scenes = computed(() => allScenes.value.filter(scene => chapter.value &&
    scene.novel === selection.novel && scene.chapter === chapter.value.chapter &&
    (!scene.volume || scene.volume === chapter.value.volume)))
  const scene = computed(() => scenes.value.find(option => option.value === selection.scene))
  const target = computed(() => ({
    novel: selection.novel || null, chapter: chapter.value?.chapter || null, chapterKey: selection.chapter || null,
    chapterId: chapter.value?.id || null, scene: selection.scene || null
  }))
  const selectedText = computed(() => {
    if (!scene.value) return chapter.value?.text || ''
    const table = tables.value.sceneDialogues
    const column = name => table.headers.findIndex(header => header.full === name)
    const linked = table.rows.filter(row => row.cells[column('scene_id')] === scene.value.value)
      .sort((a, b) => Number(a.cells[column('line_no')]) - Number(b.cells[column('line_no')]))
      .map(row => `${row.cells[column('speaker')] || ''}: ${row.cells[column('dialogue_text')] || ''}`)
    return [scene.value.text, ...linked].filter(Boolean).join('\n')
  })

  const local = computed(() => localAnalysis(outline.value, {
    enabled: selection.testRules, realName: selection.realName
  }))
  const sources = computed(() => {
    const evidence = retrieveEvidence(state.raw, SHEETS, outline.value, target.value, selection.mode, local.value.rules)
    if (reference.value.trim()) evidence.unshift({
      source_id: 'author:reference', document: 'ข้อมูลอ้างอิงจากผู้เขียน', kind: 'draft',
      version: versionOf(reference.value), quote: reference.value.trim()
    })
    return evidence
  })
  const canonVersion = computed(() => versionOf(JSON.stringify(Object.keys(SOURCE_TABLES)
    .filter(key => SOURCE_TABLES[key] === 'canon').map(key => state.raw[key] || []))))
  const sourceVersion = computed(() => versionOf(JSON.stringify([canonVersion.value, sources.value])))
  const sourceTextVersion = computed(() => versionOf(selectedText.value))
  const sheetReady = computed(() => !selection.novel || Boolean(state.loadedAt))

  return { selection, novels, chapters, scenes, target, selectedText, local, sources, sourceVersion, sourceTextVersion, sheetReady }
}
