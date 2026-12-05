<template>
  <q-page class="reader-page">
    <!-- แถบบน -->
    <div class="reader-bar row items-center no-wrap q-gutter-sm">
      <q-btn flat round dense icon="arrow_back" :to="novel ? `/novel/${novel.id}` : '/novels'">
        <q-tooltip>กลับหน้าโครงเรื่อง</q-tooltip>
      </q-btn>
      <div class="col ellipsis">
        <div class="field-label ellipsis">{{ novel?.cells[NV.title] || info?.novel }}</div>
        <div class="text-weight-medium ellipsis">{{ volLabel }}</div>
      </div>
      <q-select v-if="entries.length > 1" class="gt-xs" style="min-width: 220px; max-width: 320px" dense outlined
        options-dense emit-value map-options :options="chapterOptions" :model-value="current?.n"
        @update:model-value="go" />
      <q-btn flat round dense icon="text_decrease" :disable="fontSize <= 14" @click="setFont(-1)"><q-tooltip>ตัวอักษรเล็กลง</q-tooltip></q-btn>
      <q-btn flat round dense icon="text_increase" :disable="fontSize >= 26" @click="setFont(1)"><q-tooltip>ตัวอักษรใหญ่ขึ้น</q-tooltip></q-btn>
      <q-btn v-if="current?.docId" flat round dense icon="description" type="a" target="_blank"
        :href="`https://docs.google.com/document/d/${current.docId}/edit`">
        <q-tooltip>เปิดใน Google Docs</q-tooltip>
      </q-btn>
      <q-btn flat round dense icon="refresh" :loading="loading" @click="build(true)"><q-tooltip>โหลดต้นฉบับใหม่</q-tooltip></q-btn>
    </div>

    <div class="reader" :style="{ '--fs': fontSize + 'px' }">
      <div v-if="!enabled" class="notice">ยังไม่ได้ตั้งค่า Apps Script (VITE_UPLOAD_API_URL) — จึงอ่านต้นฉบับจาก Google Docs ไม่ได้</div>
      <div v-else-if="!info" class="notice">รหัสเล่มไม่ถูกต้อง: <b>{{ vol }}</b></div>
      <div v-else-if="error" class="notice">
        โหลดต้นฉบับไม่สำเร็จ: {{ error }}
        <div class="q-mt-sm"><q-btn outline dense no-caps label="ลองใหม่" @click="build(true)" /></div>
      </div>
      <div v-else-if="loading && !blocks" class="notice">
        <q-spinner size="28px" class="q-mb-sm" /><br>กำลังโหลดต้นฉบับจาก Google Docs… (ครั้งแรกอาจใช้เวลาสักครู่)
      </div>
      <div v-else-if="!entries.length" class="notice">
        ยังไม่มีต้นฉบับของ <b>{{ info.volKey }}</b><br>
        <span class="text-caption">วางลิงก์ Google Docs ในคอลัมน์ "ลิงก์ต้นฉบับ (Doc)" ของแท็บ Plot_Outline หรือใส่ไฟล์ชื่อ
          "{{ expectedName }}" ในโฟลเดอร์ต้นฉบับ (ดูแท็บคู่มือในชีต)</span>
      </div>

      <article v-else-if="current">
        <q-select v-if="entries.length > 1" class="xs q-mb-lg" dense outlined options-dense emit-value map-options
          :options="chapterOptions" :model-value="current.n" @update:model-value="go" />
        <h1 class="ch-title">{{ current.title || chapterLabel(current.n) }}</h1>
        <div v-if="!blocks" class="notice"><q-spinner size="24px" /></div>
        <template v-else>
          <template v-for="(b, i) in blocks" :key="i">
            <hr v-if="b.t === 'hr'">
            <div v-else-if="b.t === 'tab' || (b.t === 'h' && b.l === 7)" class="r-sub" :class="alignCls(b)" v-html="b.h" />
            <component :is="hTag(b.l)" v-else-if="b.t === 'h'" class="r-h" :class="alignCls(b)" v-html="b.h" />
            <p v-else-if="b.t === 'p'" :class="alignCls(b)" v-html="b.h" />
            <div v-else-if="b.t === 'li'" class="r-li" :style="{ paddingLeft: (b.n * 1.4 + 1.6) + 'em' }">
              <span class="r-mark">{{ b.mark }}</span><span v-html="b.h" />
            </div>
            <div v-else-if="b.t === 'table'" class="r-table-wrap">
              <table class="r-table">
                <tr v-for="(row, ri) in b.rows" :key="ri"><td v-for="(cell, ci) in row" :key="ci" v-html="cell" /></tr>
              </table>
            </div>
          </template>
          <div v-if="!blocks.length" class="notice">(บทนี้ยังไม่มีเนื้อหา)</div>
        </template>

        <!-- เปลี่ยนบท -->
        <div class="row q-col-gutter-md q-mt-xl">
          <div class="col-6">
            <q-btn v-if="prev" outline no-caps class="full-width nav-btn" align="left" icon="chevron_left" @click="go(prev.n)">
              <div class="col ellipsis q-ml-sm text-left"><div class="field-label">บทก่อนหน้า</div>{{ prev.title || chapterLabel(prev.n) }}</div>
            </q-btn>
          </div>
          <div class="col-6">
            <q-btn v-if="next" outline no-caps class="full-width nav-btn" align="right" icon-right="chevron_right" @click="go(next.n)">
              <div class="col ellipsis q-mr-sm text-right"><div class="field-label">บทถัดไป</div>{{ next.title || chapterLabel(next.n) }}</div>
            </q-btn>
          </div>
        </div>
      </article>
    </div>
  </q-page>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { useNovels, NV, PL } from '@/composables/useNovels'
import { useManuscripts } from '@/composables/useManuscripts'
import { parseKey, splitChapters, chapterLabel, isChapterHeading } from '@/utils/chapters'

const props = defineProps({ vol: { type: String, required: true }, ch: { type: String, default: '' } })
const router = useRouter()
const { novels, outlineOf } = useNovels()
const { enabled, docs, loadDocList, loadDoc } = useManuscripts()

const info = computed(() => parseKey(props.vol))
const novel = computed(() => info.value && novels.value.find(n => n.id.toUpperCase() === info.value.novel))
const outlineSeason = computed(() => novel.value && info.value?.season
  ? outlineOf(novel.value.id).find(x => Number(x.key.match(/\d+/)?.[0]) === Number(info.value.season.slice(2))) || null
  : null)
const outlineVol = computed(() => info.value?.volume
  ? outlineSeason.value?.volumes.find(v => Number(v.key) === Number(info.value.volume)) || null
  : null)
const volLabel = computed(() => {
  const i = info.value
  if (!i) return ''
  if (!i.season) return 'ต้นฉบับทั้งเรื่อง'
  if (!i.volume) {
    const t = outlineSeason.value?.intro[0]?.cells[PL.title]
    return `${i.season}${t ? ': ' + t : ''}`
  }
  const t = outlineVol.value?.info?.cells[PL.title]
  return `${i.season} · เล่ม ${i.volume}${t ? ': ' + t : ''}`
})
const expectedName = computed(() => {
  const i = info.value
  if (!i) return ''
  return !i.season ? `${i.novel} - ชื่อเรื่อง` : !i.volume ? `${i.novel} - ${i.season}` : `${i.novel} - ${i.season} เล่ม ${i.volume}`
})
const outlineChTitle = n => outlineVol.value?.chapters.find(c => Number((c.cells[PL.chapter] || '').match(/\d+/)?.[0]) === n)?.cells[PL.title]

// รายการบท: จากไฟล์ทั้งเล่ม (แบ่งตามหัวข้อ) + ไฟล์รายตอน (ทับบทที่เลขเดียวกัน)
const entries = ref([])
const loading = ref(false)
const error = ref(null)

async function build (force = false) {
  if (!enabled || !info.value) return
  // ลิงก์แบบรายตอน (NV01-S1V1C03) → เปิดในหน้าเล่ม บทที่ 3
  if (info.value.chapter != null) {
    router.replace({ name: 'read', params: { vol: info.value.volKey, ch: String(info.value.chapter) } })
    return
  }
  loading.value = true
  error.value = null
  try {
    await loadDocList({ force })
    const vk = info.value.volKey
    const list = []
    if (docs[vk]) {
      const d = await loadDoc(docs[vk].id, { force })
      splitChapters(d.blocks || [], volLabel.value).forEach(c => list.push({ ...c, docId: d.id }))
    }
    for (const [k, meta] of Object.entries(docs)) {
      const p = parseKey(k)
      if (!p || p.volKey !== vk || p.chapter == null) continue
      const t = outlineChTitle(p.chapter)
      const e = { n: p.chapter, title: chapterLabel(p.chapter) + (t ? ': ' + t : ''), docId: meta.id, blocks: null, force }
      const i = list.findIndex(x => x.n === p.chapter)
      if (i >= 0) list[i] = e; else list.push(e)
    }
    entries.value = list.sort((a, b) => a.n - b.n)
  } catch (e) {
    error.value = e.message || String(e)
  } finally {
    loading.value = false
  }
}

const current = computed(() => {
  const n = props.ch === '' ? null : Number(props.ch)
  return entries.value.find(e => e.n === n) || entries.value[0] || null
})
const idx = computed(() => entries.value.indexOf(current.value))
const prev = computed(() => entries.value[idx.value - 1] || null)
const next = computed(() => entries.value[idx.value + 1] || null)
const chapterOptions = computed(() => entries.value.map(e => ({ label: e.title || chapterLabel(e.n), value: e.n })))

// ไฟล์รายตอน → โหลดเมื่อเปิดอ่าน
watch(current, async e => {
  if (!e || e.blocks) return
  try {
    const d = await loadDoc(e.docId, { force: e.force })
    let bl = (d.blocks || []).filter(b => !(b.t === 'h' && b.l === 0) && b.t !== 'tab')
    if (bl[0] && isChapterHeading(bl[0])) bl = bl.slice(1)
    e.blocks = bl
    entries.value = [...entries.value]
  } catch (err) {
    error.value = err.message || String(err)
  }
}, { immediate: true })

// ใส่เลข/สัญลักษณ์หน้ารายการ
const blocks = computed(() => {
  const bl = current.value?.blocks
  if (!bl) return null
  const counters = []
  return bl.map(b => {
    if (b.t !== 'li') { counters.length = 0; return b }
    counters.length = b.n + 1
    counters[b.n] = (counters[b.n] || 0) + 1
    return { ...b, mark: b.o ? `${counters[b.n]}.` : '•' }
  })
})

const hTag = l => (l <= 1 ? 'h2' : l === 2 ? 'h3' : 'h4')
const alignCls = b => (b.a === 'c' ? 'text-center' : b.a === 'r' ? 'text-right' : '')
const go = n => router.push({ name: 'read', params: { vol: info.value.volKey, ch: String(n) } })

const FONT_KEY = 'novel-master:reader-font'
const fontSize = ref((() => { try { return Number(localStorage.getItem(FONT_KEY)) || 18 } catch { return 18 } })())
const setFont = d => {
  fontSize.value = Math.min(26, Math.max(14, fontSize.value + d))
  try { localStorage.setItem(FONT_KEY, String(fontSize.value)) } catch { /* ignore */ }
}

const onKey = e => {
  if (e.target.closest?.('input, textarea, .q-select')) return
  if (e.key === 'ArrowLeft' && prev.value) go(prev.value.n)
  if (e.key === 'ArrowRight' && next.value) go(next.value.n)
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

watch(() => props.vol, () => { entries.value = []; build() }, { immediate: true })
</script>

<style scoped lang="scss">
.reader-bar {
  position: sticky; top: 50px; z-index: 5; padding: 8px 16px;
  background: var(--bg); border-bottom: 1px solid var(--line);
}
.reader {
  max-width: 760px; margin: 0 auto; padding: 32px 20px 64px;
  font-size: var(--fs); line-height: 1.95; color: var(--text);
}
.notice { text-align: center; color: var(--text-2); padding: 48px 0; font-size: 15px; line-height: 1.8; }
.ch-title { font-size: 1.6em; line-height: 1.4; font-weight: 600; margin: 0 0 1.4em; letter-spacing: 0; }
article :deep(p) { margin: 0 0 1em; }
article :deep(a) { color: var(--link); }
.r-h { font-weight: 600; line-height: 1.5; margin: 1.6em 0 .7em; letter-spacing: 0; }
h2.r-h { font-size: 1.3em; }
h3.r-h { font-size: 1.15em; }
h4.r-h { font-size: 1.05em; }
.r-sub { color: var(--text-2); margin: 0 0 1em; }
.r-li { position: relative; margin: 0 0 .4em; }
.r-mark { position: absolute; margin-left: -1.4em; color: var(--text-2); }
hr { border: 0; border-top: 1px solid var(--line); margin: 2em 20%; }
.r-table-wrap { overflow-x: auto; margin: 0 0 1em; }
.r-table { border-collapse: collapse; font-size: .9em; td { border: 1px solid var(--line); padding: 6px 10px; vertical-align: top; } }
.nav-btn { padding: 8px 12px; :deep(.q-btn__content) { flex-wrap: nowrap; } }
</style>
