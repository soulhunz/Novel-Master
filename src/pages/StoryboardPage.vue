<template>
  <q-page padding>
    <!-- หัวหน้า -->
    <div class="row items-center q-mb-md q-col-gutter-sm">
      <div class="col-12 col-md">
        <div class="page-title row items-center no-wrap">
          <q-btn v-if="story" flat round dense icon="arrow_back" class="q-mr-sm" @click="openStory(null)">
            <q-tooltip>ทุกเรื่อง</q-tooltip>
          </q-btn>
          <q-icon :name="def.icon" :color="def.color" class="q-mr-sm" />
          <span v-if="!story">{{ def.label }} <span class="page-sub">· {{ def.en }} ({{ stories.length }} เรื่อง · {{ rows.length }} ซีน)</span></span>
          <span v-else class="ellipsis">{{ currentStory?.title || story }}
            <span class="page-sub">· {{ currentStory?.sub }}{{ currentStory?.sub ? ' · ' : '' }}{{ scenes.length }} ซีน</span>
          </span>
        </div>
      </div>
      <div class="col-12 col-sm-6 col-md-3">
        <q-input v-model="search" dense outlined clearable :placeholder="story ? 'ค้นหาซีนในเรื่องนี้…' : 'ค้นหาซีน…'">
          <template #prepend><q-icon name="search" /></template>
        </q-input>
      </div>
    </div>

    <div v-if="!rows.length && state.loading" class="row q-col-gutter-md">
      <div v-for="n in 6" :key="n" class="col-12 col-sm-6 col-lg-4"><q-skeleton height="160px" /></div>
    </div>

    <!-- รายชื่อเรื่อง -->
    <div v-else-if="!story" class="row q-col-gutter-md">
      <div v-for="s in visibleStories" :key="s.key" class="col-12 col-sm-6 col-lg-4">
        <q-card flat bordered class="story-card cursor-pointer" @click="openStory(s.key)">
          <q-card-section>
            <div class="row items-start no-wrap">
              <div class="col">
                <div class="text-h6 ellipsis-2-lines">{{ s.title }}</div>
                <div v-if="s.sub" class="text-caption text-grey">{{ s.sub }}</div>
              </div>
              <q-badge class="soft-badge" :label="(search ? s.matches + ' / ' : '') + s.scenes.length + ' ซีน'" />
            </div>
            <div class="q-mt-sm text-body2 text-grey-5 ellipsis-2-lines">
              {{ s.places.join(' · ') }}
            </div>
            <div class="row items-center q-mt-sm q-gutter-xs">
              <q-chip v-for="t in s.status" :key="t" dense outline size="sm" color="plum">{{ t }}</q-chip>
              <q-space />
              <span class="text-caption text-grey">{{ s.scenes[0].row.id }} – {{ s.scenes[s.scenes.length - 1].row.id }}</span>
            </div>
          </q-card-section>
        </q-card>
      </div>
      <div v-if="!visibleStories.length" class="col-12 text-center text-grey q-pa-xl">
        <q-icon name="search_off" size="48px" /><div>ไม่พบซีนที่ค้นหา</div>
      </div>
    </div>

    <!-- ซีนในเรื่องที่เลือก -->
    <template v-else>
      <div v-if="currentStory?.doc" class="q-mb-md">
        <q-btn outline no-caps color="clay" icon="description" label="เปิดต้นฉบับ" :href="currentStory.doc" target="_blank" rel="noopener" />
      </div>
      <div class="row q-col-gutter-md">
        <div v-for="sc in visibleScenes" :key="sc.row.id" class="col-12 col-sm-6 col-lg-4">
          <q-card flat bordered class="scene-card cursor-pointer full-height" @click="openScene(sc.row.id)">
            <q-card-section class="row no-wrap items-start q-pb-sm">
              <div class="scene-no">{{ sc.no || '–' }}</div>
              <div class="col q-ml-md">
                <div class="text-subtitle1 text-weight-medium ellipsis-2-lines">{{ sc.place }}</div>
                <div class="text-caption text-grey">{{ sc.time }}<span v-if="sc.time"> · </span>{{ sc.row.id }}</div>
              </div>
            </q-card-section>
            <q-card-section class="q-pt-none">
              <div class="text-body2 clamp-3">{{ sc.visual }}</div>
              <div v-if="sc.mood || sc.cut" class="row q-gutter-xs q-mt-sm">
                <q-chip v-if="sc.mood" dense size="sm" icon="mood" class="soft-badge chip-wrap">{{ sc.mood }}</q-chip>
                <q-chip v-if="sc.cut" dense size="sm" icon="movie" class="soft-badge chip-wrap">{{ sc.cut }}</q-chip>
              </div>
            </q-card-section>
          </q-card>
        </div>
        <div v-if="!visibleScenes.length" class="col-12 text-center text-grey q-pa-xl">
          <q-icon name="search_off" size="48px" /><div>ไม่พบซีน</div>
        </div>
      </div>
    </template>

    <!-- รายละเอียดซีน (เลื่อนซีนก่อน/ถัดไปได้ ด้วยปุ่มหรือปุ่มลูกศร ← →) -->
    <q-dialog v-model="sceneOpen" :maximized="$q.screen.lt.sm">
      <q-card v-if="scene" class="scene-dialog">
        <q-card-section class="row items-center no-wrap q-gutter-sm" style="border-bottom: 1px solid var(--line)">
          <div class="scene-no scene-no--sm">{{ scene.no || '–' }}</div>
          <div class="col">
            <div class="field-label">{{ scene.story.replace(/s*|s*/g, ' · ') }} · {{ scene.row.id }}</div>
            <div class="text-h6 ellipsis-2-lines">{{ scene.place }}<span v-if="scene.time" class="text-grey"> · {{ scene.time }}</span></div>
          </div>
          <q-btn flat round dense icon="close" v-close-popup />
        </q-card-section>

        <q-card-section class="scroll" style="max-height: 70vh">
          <div v-for="f in sceneFields" :key="f.i" class="scene-field">
            <div class="field-label row items-center"><q-icon :name="f.icon" size="16px" class="q-mr-xs" />{{ f.label }}</div>
            <div class="text-body1">
              <LinkedText :text="f.text" />
              <q-btn v-for="u in f.urls" :key="u" flat dense no-caps color="clay" icon="open_in_new" label="เปิดเอกสาร"
                :href="u" target="_blank" rel="noopener" class="q-ml-xs" />
            </div>
          </div>
        </q-card-section>

        <q-card-actions align="between" style="border-top: 1px solid var(--line)">
          <q-btn flat no-caps icon="chevron_left" :label="prevScene ? 'ซีน ' + (prevScene.no || prevScene.row.id) : 'ซีนก่อนหน้า'"
            :disable="!prevScene" @click="step(-1)" />
          <span class="text-caption text-grey">{{ sceneIndex + 1 }} / {{ scenes.length }}</span>
          <q-btn flat no-caps icon-right="chevron_right" :label="nextScene ? 'ซีน ' + (nextScene.no || nextScene.row.id) : 'ซีนถัดไป'"
            :disable="!nextScene" @click="step(1)" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { SHEETS } from '@/config/sheets'
import { useNovelData } from '@/composables/useNovelData'
import LinkedText from '@/components/LinkedText.vue'

const props = defineProps({ sheetKey: { type: String, default: 'draftStoryboards' } })
const $q = useQuasar()
const route = useRoute()
const router = useRouter()
const { state, tables } = useNovelData()

const def = computed(() => SHEETS[props.sheetKey])
const table = computed(() => tables.value[props.sheetKey] || { headers: [], rows: [] })
const headers = computed(() => table.value.headers)
const rows = computed(() => table.value.rows)
const storyCol = computed(() => def.value.groupCol ?? 1)
const sceneCol = computed(() => def.value.titleCol ?? 2)

// คอลัมน์ตามชื่อหัว (ไม่ผูกกับลำดับคอลัมน์)
const colOf = re => headers.value.findIndex(h => re.test(h.full || h.th))
const cols = computed(() => ({
  visual: colOf(/ผู้ชมเห็น|ภาพ/),
  mood: colOf(/อารมณ์/),
  cut: colOf(/ตัดภาพ|มุมกล้อง/),
  status: colOf(/สถานะ|ต้นฉบับ/)
}))
const URL_RE = /https?:\/\/\S+/g
const splitParts = v => (v || '').split(/\s*\|\s*/).map(s => s.trim()).filter(Boolean)

// "01 | ศาลาหิน | ระหว่างพิธี" → เลขซีน / สถานที่ / เวลา
const allScenes = computed(() => rows.value.map(row => {
  const c = row.cells
  const sp = splitParts(c[sceneCol.value])
  const hasNo = /^\d+[a-z]?$/i.test(sp[0] || '')
  const no = hasNo ? sp[0] : ''
  const rest = hasNo ? sp.slice(1) : sp
  return {
    row,
    story: (c[storyCol.value] || '').trim() || 'ไม่ระบุเรื่อง',
    no,
    place: rest[0] || c[sceneCol.value] || row.id,
    time: rest.slice(1).join(' · '),
    visual: c[cols.value.visual] || '',
    mood: c[cols.value.mood] || '',
    cut: c[cols.value.cut] || ''
  }
}))

// จัดกลุ่มตามเรื่อง/บท ตามลำดับที่ปรากฏในชีต
const stories = computed(() => {
  const map = new Map()
  for (const sc of allScenes.value) {
    if (!map.has(sc.story)) map.set(sc.story, [])
    map.get(sc.story).push(sc)
  }
  return [...map].map(([key, scenes]) => {
    const p = splitParts(key)
    const statusCells = scenes.map(s => s.row.cells[cols.value.status] || '')
    const status = [...new Set(statusCells.map(v => v.replace(URL_RE, '').replace(/[|·\s]+$/, '').trim()).filter(Boolean))]
    const doc = statusCells.map(v => v.match(URL_RE)?.[0]).find(Boolean) || ''
    return {
      key, scenes, doc, status,
      title: p[0] || key,
      sub: p.slice(1).join(' · '),
      places: [...new Set(scenes.map(s => s.place))].slice(0, 6)
    }
  })
})

const search = ref('')
const match = sc => {
  const s = (search.value || '').toLowerCase()
  return !s || sc.row.cells.some(c => c.toLowerCase().includes(s))
}
const visibleStories = computed(() => stories.value
  .map(s => ({ ...s, matches: s.scenes.filter(match).length }))
  .filter(s => !search.value || s.matches))

// เรื่องที่เลือก อยู่ใน URL (?story=...) → กดย้อนกลับของเบราว์เซอร์ได้
const story = computed(() => route.query.story || null)
const currentStory = computed(() => stories.value.find(s => s.key === story.value))
const scenes = computed(() => currentStory.value?.scenes || [])
const visibleScenes = computed(() => scenes.value.filter(match))
function openStory (key) {
  router.push({ query: key ? { story: key } : {} })
}

// ซีนที่เปิดดู (?scene=ID)
const sceneOpen = computed({
  get: () => !!route.query.scene && !!scene.value,
  set: v => { if (!v) router.replace({ query: { ...route.query, scene: undefined } }) }
})
const sceneIndex = computed(() => scenes.value.findIndex(s => s.row.id === route.query.scene))
const scene = computed(() => scenes.value[sceneIndex.value])
const prevScene = computed(() => scenes.value[sceneIndex.value - 1])
const nextScene = computed(() => scenes.value[sceneIndex.value + 1])
function openScene (id) { router.push({ query: { ...route.query, scene: id } }) }
function step (d) {
  const s = scenes.value[sceneIndex.value + d]
  if (s) router.replace({ query: { ...route.query, scene: s.row.id } })
}

const ICONS = [
  [/ตัดภาพ|กล้อง/, 'movie'], [/ผู้ชมเห็น|ภาพ/, 'visibility'], [/เสียง|บทสนทนา/, 'record_voice_over'], [/อารมณ์/, 'mood'],
  [/เปิดเผย|ซ่อน/, 'visibility_off'], [/เหตุ|ส่งไม้/, 'east'], [/ตัดภาพ|กล้อง/, 'movie'], [/สถานะ|ต้นฉบับ/, 'flag']
]
const sceneFields = computed(() => {
  if (!scene.value) return []
  const c = scene.value.row.cells
  return headers.value.map((h, i) => ({ h, i, v: (c[i] || '').trim() }))
    .filter(f => f.i !== 0 && f.i !== storyCol.value && f.i !== sceneCol.value && f.v)
    .map(f => {
      const urls = f.v.match(URL_RE) || []
      const name = f.h.full || f.h.th
      return {
        i: f.i, label: f.h.th + (f.h.en ? ' · ' + f.h.en : ''), urls,
        text: f.v.replace(URL_RE, '').replace(/[|·\s]+$/, '').trim(),
        icon: ICONS.find(([re]) => re.test(name))?.[1] || 'notes'
      }
    })
})

watch(() => props.sheetKey, () => { search.value = '' })

// ปุ่มลูกศร ← → เลื่อนซีนตอนเปิดรายละเอียด
function onKey (e) {
  if (e.key === 'ArrowLeft') step(-1)
  else if (e.key === 'ArrowRight') step(1)
}
watch(sceneOpen, v => window[v ? 'addEventListener' : 'removeEventListener']('keydown', onKey), { immediate: true })
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<style scoped lang="scss">
.story-card, .scene-card { border-radius: 12px; transition: border-color .15s; }
.story-card:hover, .scene-card:hover { border-color: var(--q-clay, #c08a6a); }
.scene-no {
  flex: none; min-width: 44px; height: 44px; padding: 0 6px; border-radius: 10px;
  display: flex; align-items: center; justify-content: center;
  font-size: 1.15rem; font-weight: 600;
  background: var(--surface-2); border: 1px solid var(--line);
}
.scene-no--sm { min-width: 38px; height: 38px; font-size: 1rem; }
.clamp-3 { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.chip-wrap { height: auto; min-height: 22px; white-space: normal; max-width: 100%; }
.scene-dialog { width: 760px; max-width: 95vw; border-radius: 14px; }
.scene-field { padding: 10px 0; }
.scene-field + .scene-field { border-top: 1px solid var(--line); }
</style>
